package local.atlas;

import android.content.*;
import android.content.pm.*;
import android.net.*;
import android.webkit.*;
import androidx.core.content.FileProvider;
import org.json.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.zip.*;
import java.io.*;
import java.nio.file.Files;
import javax.net.ssl.HttpsURLConnection;
import static local.atlas.ResourceStore.*;

final class Updates {
    private final MainActivity owner;
    private final ResourceStore store;
    private final ExecutorService queue=Executors.newSingleThreadExecutor();
    private volatile Transfer transfer;
    private volatile boolean running;
    private volatile String message="";
    private volatile String notice="";
    private ZipFile zip;
    private String zipName;
    private volatile long received,total;
    private volatile String importing;
    private volatile String component="";
    private volatile int step,count;
    private static final String VERSION="0.3.1";

    Updates(MainActivity activity) throws Exception {
        owner=activity;
        store=new ResourceStore(new File(owner.getFilesDir(),"updates"),
            read(owner.getAssets().open("update-key.json"),8192),
            read(owner.getAssets().open("manifest.json"),262144));
    }
    boolean hasMap() {return store.state.has("map")||store.state.has("objects");}
    @JavascriptInterface public String data(String id) {
        try {
            if("map".equals(id))return store.active(id)==null?"":store.state.getJSONObject(id).getString("sha256");
            if("objects".equals(id)||"guides".equals(id)){
                File f=store.active(id);
                if(f!=null)return read(new FileInputStream(f),33554432);
            }
        } catch(Exception ignored){}
        return "{}";
    }
    synchronized WebResourceResponse tile(Uri uri){
        try {
            if("https".equals(uri.getScheme())&&"tiles.atlas.invalid".equals(uri.getHost())){
                String path=uri.getPath();
                if(path!=null&&path.matches("/[0-9a-f]{64}/tiles/(sky|depths|surface)/[0-6]/[0-9]{1,2}_[0-9]{1,2}[.]jpg")){
                    File f=store.active("map");
                    if(f!=null&&f.getName().startsWith(path.substring(1,65))){
                        if(!f.getName().equals(zipName)){
                            closeZip();zip=new ZipFile(f);zipName=f.getName();
                        }
                        ZipEntry e=zip.getEntry(path.substring(66));
                        if(e!=null)return new WebResourceResponse("image/jpeg",null,zip.getInputStream(e));
                    }
                }
            }
        } catch(Exception ignored){}
        return new WebResourceResponse("image/jpeg",null,null);
    }
    private synchronized void closeZip(){
        if(zip!=null)try{zip.close();}catch(IOException ignored){}
        zip=null;zipName=null;
    }
    void close(){queue.shutdownNow();closeZip();}
    @JavascriptInterface public boolean metered(){
        ConnectivityManager manager=owner.getSystemService(ConnectivityManager.class);
        NetworkCapabilities caps=manager.getNetworkCapabilities(manager.getActiveNetwork());
        return manager.isActiveNetworkMetered() || caps==null || caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR);
    }
    private void refresh(){
        owner.script("window.refreshUpdates?.()");
    }
    @JavascriptInterface public String info() {
        try {
            JSONObject result=new JSONObject().put("installed",store.state).put("catalog",store.catalog)
                .put("version",VERSION).put("message",message).put("notice",notice).put("busy",running)
                .put("pending",new JSONArray(store.pendingResources()))
                .put("component",component).put("step",step).put("count",count)
                .put("received",received).put("total",total).put("ready",hasMap());
            JSONObject partial=new JSONObject();
            for(String id:IDS)if(store.catalog.has(id))partial.put(id,store.part(id,store.catalog.getJSONObject(id)).length());
            return result.put("partial",partial).toString();
        } catch(Exception e){return "{}";}
    }
    @JavascriptInterface public void edit(){
        owner.runOnUiThread(()->{
            owner.webEdit();
        });
    }
    @JavascriptInterface public void screen(boolean center){
        owner.runOnUiThread(()->owner.page(center));
    }
    @JavascriptInterface public void pause(){
        Transfer active=transfer;
        if(active!=null)active.paused.set(true);
    }
    private HttpsURLConnection connect(boolean pc,String file,String address) throws Exception {
        if(!pc)return Transfer.github(address);
        JSONObject link=new JSONObject(owner.getSharedPreferences("pc",0).getString("connection","{}"));
        return new PcClient(link).resource(file,link.getString("token"));
    }
    void startup(){
        if(metered()){notice="Сеть с ограниченным трафиком. Проверьте обновления вручную.";return;}
        run("check","","github",null,true);
    }
    private void checkUpdates(boolean pc) throws Exception {
        HttpsURLConnection c=connect(pc,"manifest.json",REPO+"latest/download/manifest.json");
        try {
            require(c.getResponseCode()==200,"Манифест недоступен. Можно использовать локальные файлы.");
            store.update(read(c.getInputStream(),262144));
        } finally {c.disconnect();}
        notice="";
        for(String id:IDS){
            if(!store.catalog.has(id))continue;
            JSONObject current=store.state.optJSONObject(id);
            if(current==null&&!id.equals("android"))continue;
            String version=id.equals("android")?VERSION:current.getString("version");
            if(compare(store.catalog.getJSONObject(id).getString("version"),version)>0){
                notice="Есть обновления. Откройте центр обновлений.";break;
            }
        }
        message=notice.isEmpty()?"Обновлений для установленных компонентов нет.":notice;
    }
    @JavascriptInterface public void command(String action,String id,String source) {
        if(!Arrays.asList(IDS).contains(id)&&!"manifest".equals(id))return;
        if("import".equals(action)){
            if(running)return;
            importing=id;
            owner.runOnUiThread(()->owner.startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),103));
        }else run(action,id,source,null,false);
    }
    void picked(Uri uri){
        if(uri!=null&&importing!=null)run("download",importing,"local",uri,false);
    }
    private void downloadAll(String source) throws Exception {
        require("github".equals(source)||"pc".equals(source),"Выберите источник");
        checkUpdates("pc".equals(source));
        List<String> pending=store.pendingResources();
        count=pending.size();
        for(String next:pending){
            require(!transfer.paused.get()&&!Thread.currentThread().isInterrupted(),"Приостановлено");
            received=total=0;
            step++;
            component=next;
            message="Подключение…";
            refresh();
            acquire(next,source,null);
        }
        message="Всё установлено";
    }
    private synchronized void run(String action,String id,String source,Uri uri,boolean silent){
        if(running)return;
        running=true;received=total=0;message="";transfer=new Transfer();
        refresh();
        queue.execute(()->{
            try{
                if("all".equals(action))downloadAll(source);
                else if("check".equals(action))checkUpdates("pc".equals(source));
                else if("manifest".equals(id)){
                    require(uri!=null,"Выберите manifest.json");
                    store.update(read(owner.getContentResolver().openInputStream(uri),262144));
                    message="Подпись манифеста проверена.";
                } else if("remove".equals(action)){
                    if(id.equals("map"))closeZip();
                    store.remove(id);message="Компонент удалён.";
                } else if("rollback".equals(action)){
                    store.rollback(id);message="Восстановлена предыдущая версия.";
                } else if("install".equals(action)) {
                    File apk=store.active("android");
                    check(apk,store.state.getJSONObject("android"));verifyApk(apk);
                    owner.runOnUiThread(()->{
                        try{
                            Uri target=FileProvider.getUriForFile(owner,"local.atlas.viewer.packages",apk);
                            owner.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(target,"application/vnd.android.package-archive")
                                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                        }catch(Exception e){message="Системный установщик недоступен.";refresh();}
                    });
                } else if("download".equals(action))acquire(id,source,uri);
            } catch(Exception ex){
                message=silent?"Автопроверка недоступна. Локальные данные сохранены.":
                    (ex.getClass()==IOException.class?ex.getMessage():"Не удалось проверить или получить файл. Проверьте источник и подключение.");
            } finally {
                transfer=null;component="";step=count=0;running=false;
                refresh();
                if(silent&&!notice.isEmpty())owner.script("window.updateNotice?.("+JSONObject.quote(notice)+")");
            }
        });
    }
    @SuppressWarnings("deprecation")
    private void verifyApk(File file) throws Exception {
        PackageManager pm=owner.getPackageManager();
        PackageInfo installed=pm.getPackageInfo(owner.getPackageName(),PackageManager.GET_SIGNATURES);
        PackageInfo apk=pm.getPackageArchiveInfo(file.getPath(),PackageManager.GET_SIGNATURES);
        require(apk!=null&&installed.packageName.equals(apk.packageName)&&apk.versionCode>installed.versionCode&&
            installed.signatures!=null&&Arrays.equals(installed.signatures,apk.signatures),"Пакет, версия или подпись APK не подходят");
    }
    private void acquire(String id,String source,Uri uri) throws Exception {
        JSONObject spec=store.catalog.getJSONObject(id);
        boolean pc="pc".equals(source);
        require(!pc||!"android".equals(id),"APK доступен через GitHub или импорт");
        File temp=uri==null?store.part(id,spec):new File(store.root,"import-"+id+(id.equals("android")?".apk":".tmp"));
        long size=spec.getLong("size");
        Transfer.Progress progress=(done,all)->{received=done;total=all;refresh();};
        if(uri!=null){
            try(InputStream in=owner.getContentResolver().openInputStream(uri)){
                require(in!=null,"Не удалось открыть файл");
                transfer.copy(in,temp,size,0,progress);
            } catch(Exception error){temp.delete();throw error;}
        }else{
            transfer.download(()->connect(pc,spec.getString("file"),spec.getString("url")),temp,size,progress);
        }
        message="Проверка файла…";refresh();
        try {
            if("android".equals(id)){check(temp,spec);verifyApk(temp);
                PackageInfo meta=owner.getPackageManager().getPackageArchiveInfo(temp.getPath(),0);
                require(meta!=null && spec.getString("version").equals(meta.versionName),"Версия пакета не совпадает с манифестом");
            }
            store.install(id,spec,temp);
            if(uri!=null)store.part(id,spec).delete();
        } catch(Exception e){Files.deleteIfExists(temp.toPath());throw e;}
        message=id.equals("android")?"APK проверен. Нажмите «Установить».":"Данные проверены и установлены.";
    }
}


