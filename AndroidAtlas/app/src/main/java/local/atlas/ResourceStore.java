package local.atlas;

import org.json.*;
import java.util.*;
import java.math.BigInteger;
import java.security.*;
import java.security.spec.RSAPublicKeySpec;
import java.io.*;
import java.nio.file.*;
import java.util.zip.*;
import static java.nio.charset.StandardCharsets.UTF_8;

final class ResourceStore {
    static final String[] IDS={"map","objects","guides","android"};
    static final String[] FILES={"map.zip","objects.json","guides.json","Hyrule-Atlas-Android.apk"};
    static final String REPO="https://github.com/baldingapple/Hyrule-Atlas/releases/";
    final File root;
    final PublicKey key;
    volatile JSONObject catalog, state;
    private static BigInteger number(JSONObject j,String field) throws Exception {
        return new BigInteger(1,Base64.getDecoder().decode(j.getString(field)));
    }
    static void require(boolean valid,String message) throws IOException {
        if(!valid) throw new IOException(message);
    }
    static String read(InputStream stream,int max) throws IOException {
        try(InputStream in=stream; ByteArrayOutputStream data=new ByteArrayOutputStream()) {
            byte[] buf=new byte[32768];
            for(int n;(n=in.read(buf))!=-1;) {
                require(data.size()+n<=max,"Слишком большой файл");
                data.write(buf,0,n);
            }
            return data.toString("UTF-8");
        }
    }
    ResourceStore(File dir,String publicKey,String bundled) throws Exception {
        root=dir;
        Files.createDirectories(dir.toPath());
        JSONObject j=new JSONObject(publicKey);
        key=KeyFactory.getInstance("RSA").generatePublic(new RSAPublicKeySpec(number(j,"modulus"),number(j,"exponent")));
        catalog=verify(bundled);
        state=new JSONObject();
        File disk=new File(root,"state.json"),remote=new File(root,"manifest.json");
        if(disk.exists())state=new JSONObject(read(new FileInputStream(disk),262144));
        if(remote.exists())try {catalog=verify(read(new FileInputStream(remote),262144));} catch(Exception ignored){}
    }
    JSONObject verify(String text) throws Exception {
        JSONObject outer=new JSONObject(text);
        require(outer.getInt("v")==1,"Версия манифеста не поддерживается");
        byte[] raw=Base64.getDecoder().decode(outer.getString("payload"));
        Signature sig=Signature.getInstance("SHA256withRSA");
        sig.initVerify(key);sig.update(raw);
        require(sig.verify(Base64.getDecoder().decode(outer.getString("signature"))),"Подпись не подтверждена");
        JSONObject data=new JSONObject(new String(raw,UTF_8));
        require(data.getInt("v")==1,"Неизвестный формат обновлений");
        JSONObject result=new JSONObject(),parts=data.getJSONObject("components");
        for(int i=0;i<IDS.length;i++) {
            if(i==3&&!parts.has(IDS[i])) continue;
            JSONObject spec=parts.getJSONObject(IDS[i]);
            require(spec.getString("file").equals(FILES[i]) && spec.getString("sha256").matches("[a-f0-9]{64}") &&
                spec.getString("version").matches("[0-9]{1,9}([.][0-9]{1,9}){2}") &&
                spec.getLong("size")>0 && spec.getLong("size")<=(i==0?1073741824L:i==3?536870912L:33554432L) &&
                spec.getString("url").startsWith(REPO+"download/"),"Неверные параметры компонента");
            result.put(IDS[i],spec);
        }
        return result;
    }
    static int compare(String a,String b) {
        String[] x=a.split("[.]"),y=b.split("[.]");
        for(int i=0;i<3;i++){int d=Integer.compare(Integer.parseInt(x[i]),Integer.parseInt(y[i]));if(d!=0)return d;}
        return 0;
    }
    void update(String raw) throws Exception {
        JSONObject next=verify(raw);
        for(String id:IDS)if(next.has(id)&&catalog.has(id)) {
            JSONObject a=next.getJSONObject(id),b=catalog.getJSONObject(id);
            int order=compare(a.getString("version"),b.getString("version"));
            require(order>0 || order==0 && a.getString("sha256").equals(b.getString("sha256")),"Устаревший или конфликтующий манифест");
        }
        atomic("manifest.json",raw);catalog=next;
    }
    private void atomic(String name,String contents) throws Exception {
        File temp=new File(root,name+".new");
        try(FileOutputStream f=new FileOutputStream(temp)){f.write(contents.getBytes(UTF_8));f.getFD().sync();}
        Files.move(temp.toPath(),new File(root,name).toPath(),StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);
    }
    File file(String id,JSONObject item) throws Exception {
        require(Arrays.asList(IDS).contains(id),"Неизвестный компонент");
        String hash=item.getString("sha256");
        require(hash.matches("[a-f0-9]{64}"),"Ошибка индекса");
        return new File(root,(id.equals("android")?"apk/":"")+hash+(id.equals("android")?".apk":".data"));
    }
    List<String> pendingResources() throws Exception {
        List<String> pending=new ArrayList<>();
        for(String id:new String[]{"map","objects","guides"}) {
            JSONObject target=catalog.getJSONObject(id);
            if(active(id)==null || !target.getString("sha256").equals(state.getJSONObject(id).getString("sha256")))
                pending.add(id);
        }
        return pending;
    }
    File active(String id) throws Exception {
        JSONObject spec=state.optJSONObject(id);
        if(spec==null)return null;
        File f=file(id,spec);
        return f.isFile()&&f.length()==spec.getLong("size")?f:null;
    }
    File part(String id,JSONObject item) throws Exception {
        return new File(root,file(id,item).getName()+("android".equals(id)?".part.apk":".part"));
    }
    static void check(File f,JSONObject spec) throws Exception {
        require(f.length()==spec.getLong("size"),"Неполный файл");
        MessageDigest md=MessageDigest.getInstance("SHA-256");
        try(InputStream in=new FileInputStream(f)){
            byte[] buf=new byte[131072];
            for(int n;(n=in.read(buf))!=-1;)md.update(buf,0,n);
        }
        StringBuilder text=new StringBuilder();
        for(byte b:md.digest())text.append(String.format(Locale.ROOT,"%02x",b&255));
        require(text.toString().equals(spec.getString("sha256")),"Контрольная сумма не совпала");
    }
    // Reject links and special files even though map tiles never leave the archive.
    private static void regularEntries(File archive) throws Exception {
        try(RandomAccessFile raf=new RandomAccessFile(archive,"r")){
            int length=(int)Math.min(65557L,raf.length());
            byte[] tail=new byte[length];
            raf.seek(raf.length()-length);raf.readFully(tail);
            java.nio.ByteBuffer b=java.nio.ByteBuffer.wrap(tail).order(java.nio.ByteOrder.LITTLE_ENDIAN);
            int i=length-22;
            while(i>=0 && !(b.getInt(i)==0x06054b50 && i+22+(b.getShort(i+20)&65535)==length))i--;
            require(i>=0 && b.getInt(i+4)==0 && (b.getShort(i+10)&65535)==16383,"Ошибка каталога ZIP");
            int size=b.getInt(i+12),offset=b.getInt(i+16);
            require(size>0 && size<=8388608 && offset>=0 && (long)offset+size==raf.length()-length+i,"Ошибка размера каталога");
            byte[] directory=new byte[size];
            raf.seek(offset);raf.readFully(directory);
            b=java.nio.ByteBuffer.wrap(directory).order(java.nio.ByteOrder.LITTLE_ENDIAN);
            int pos=0;
            for(int n=0;n<16383;n++){
                require(pos+46<=size && b.getInt(pos)==0x02014b50,"Ошибка записи ZIP");
                int attributes=b.getInt(pos+38),type=attributes>>>28;
                require((type==0||type==8) && (attributes&0x410)==0 && (b.getShort(pos+8)&1)==0,"Недопустимый тип файла ZIP");
                pos+=46+(b.getShort(pos+28)&65535)+(b.getShort(pos+30)&65535)+(b.getShort(pos+32)&65535);
            }
            require(pos==size,"Неожиданная запись в ZIP");
        }
    }
    static void validate(String id,File f) throws Exception {
        if(id.equals("map")) {
            // No extraction. Only bounded JPEG entries are accessible.
            regularEntries(f);
            try(ZipFile zip=new ZipFile(f)) {
                require(zip.size()==16383,"Неверное количество фрагментов");
                for(String layer:new String[]{"surface","sky","depths"}) for(int l=0;l<=6;l++)
                    for(int x=0;x<(1<<l);x++)for(int y=0;y<(1<<l);y++){
                        ZipEntry e=zip.getEntry("tiles/"+layer+"/"+l+"/"+x+"_"+y+".jpg");
                        require(e!=null&&!e.isDirectory()&&e.getSize()>2&&e.getSize()<4000000,"Повреждена карта");
                        try(InputStream in=zip.getInputStream(e)){require(in.read()==255&&in.read()==216,"Ожидался JPEG");}
                    }
            }
        } else if(!id.equals("android")){
            JSONObject data=new JSONObject(read(new FileInputStream(f),33554432));
            if(id.equals("objects")){
                for(String field:new String[]{"tracks","quests","zones","records"})
                    require(data.getJSONArray(field).length()>0,"Неполная база");
            } else {
                Iterator<String> keys=data.keys();
                while(keys.hasNext()){
                    JSONObject g=data.getJSONObject(keys.next());
                    require(!g.getString("text").isEmpty()&&g.getString("url").startsWith("https://"),"Некорректный гайд");
                }
            }
        }
    }
    void install(String id,JSONObject spec,File temp) throws Exception {
        check(temp,spec);validate(id,temp);
        File dest=file(id,spec);
        Files.createDirectories(dest.getParentFile().toPath());
        Files.move(temp.toPath(),dest.toPath(),StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);
        JSONObject old=state.optJSONObject(id),prior=state.optJSONObject(id+".prev");
        if(old!=null&&dest.equals(file(id,old)))return;
        commit(id,spec,old);
        if(prior!=null&&!dest.equals(file(id,prior)))file(id,prior).delete();
    }
    void commit(String id,JSONObject current,JSONObject prev) throws Exception {
        JSONObject copy=new JSONObject(state.toString());
        copy.put(id,current);copy.put(id+".prev",prev);
        atomic("state.json",copy.toString());state=copy;
    }
    void rollback(String id) throws Exception {
        JSONObject prior=state.getJSONObject(id+".prev");
        check(file(id,prior),prior);
        commit(id,prior,state.optJSONObject(id));
    }
    void remove(String id) throws Exception {
        JSONObject old=state;
        commit(id,null,null);
        for(String k:new String[]{id,id+".prev"})if(old.has(k))Files.deleteIfExists(file(id,old.getJSONObject(k)).toPath());
        if(catalog.has(id))Files.deleteIfExists(part(id,catalog.getJSONObject(id)).toPath());
    }
}


