package local.atlas;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import java.io.InputStream;
import org.json.JSONObject;
import android.os.Bundle;
import android.webkit.*;

public class MainActivity extends ComponentActivity {
    private final OnBackPressedCallback exitMap = new OnBackPressedCallback(false) {
        @Override public void handleOnBackPressed() {
            setFullMap(false);
            map.evaluateJavascript("window.exitFullMap()",null);
        }
    };
    boolean isFullMap() { return exitMap.isEnabled(); }
    private void setFullMap(boolean on) {
        exitMap.setEnabled(on);
        WindowInsetsControllerCompat bars=WindowCompat.getInsetsController(getWindow(),map);
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        if(on) bars.hide(WindowInsetsCompat.Type.systemBars());
        else bars.show(WindowInsetsCompat.Type.systemBars());
        ((android.view.View)map.getParent()).requestApplyInsets();
    }
    private WebView map;
    private WifiBridge switchWifi;
    private Updates updates;
    private final OnBackPressedCallback leaveCenter = new OnBackPressedCallback(false) {
        @Override public void handleOnBackPressed() {
            if(updates.hasMap()) page(false); else finish();
        }
    };
    void webEdit() {
        leaveCenter.setEnabled(true);
        map.loadUrl("file:///android_asset/updates.html#edit");
    }
    void page(boolean center) {
        leaveCenter.setEnabled(center);
        map.loadUrl("file:///android_asset/"+(center?"updates":"index")+".html");
    }
    void script(String js) {
        runOnUiThread(()->{
            if(!isDestroyed() && !isFinishing())map.evaluateJavascript(js,null);
        });
    }
    private void beforeResources() {
        leaveCenter.setEnabled(true);
        map.loadUrl("file:///android_asset/updates.html#start");
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        map = new WebView(this);
        SafeArea.install(this, map);
        getOnBackPressedDispatcher().addCallback(this,exitMap);
        WebSettings settings = map.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        map.setWebChromeClient(new WebChromeClient());
        map.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if ("https".equals(request.getUrl().getScheme())) return updates.tile(request.getUrl());
                return null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                android.net.Uri uri=request.getUrl();
                if (request.hasGesture() && request.isForMainFrame() && "https".equals(uri.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW,uri)); }
                    catch (android.content.ActivityNotFoundException ignored) {}
                }
                return true;
            }
        });
        map.addJavascriptInterface(new Bridge(),"AtlasPc");
        switchWifi=new WifiBridge(map);
        map.addJavascriptInterface(switchWifi,"AtlasWifi");
        try {
            updates=new Updates(this);
            getOnBackPressedDispatcher().addCallback(this,leaveCenter);
            map.addJavascriptInterface(updates,"AtlasUpdates");
            beforeResources();
            updates.startup();
        } catch(Exception e){
            android.util.Log.e("Atlas","Local update configuration",e);
            map.loadData("Update configuration unavailable","text/plain","UTF-8");
        }
    }

    private final java.util.concurrent.ExecutorService worker =
        java.util.concurrent.Executors.newSingleThreadExecutor();
    private boolean busy;

    private android.content.SharedPreferences store() {
        return getSharedPreferences("pc",MODE_PRIVATE);
    }

    private void result(String kind, String data) {
        runOnUiThread(() -> {
            busy = false;
            if (!isDestroyed() && !isFinishing())
                map.evaluateJavascript("window.pcResult("+JSONObject.quote(kind)+","+JSONObject.quote(data)+")",null);
        });
    }

    private void exchange(String qr) {
        worker.execute(() -> {
            try {
                JSONObject info = new JSONObject(qr == null ? store().getString("connection","") : qr);
                PcClient pc = new PcClient(info);
                if (qr != null) {
                    JSONObject link = pc.pair(info.getString("code"));
                    if (!store().edit().putString("connection",link.toString()).commit())
                        throw new java.io.IOException("Не удалось сохранить подключение");
                    result("paired","");
                } else {
                    JSONObject snapshot = pc.profile(info.getString("token"));
                    snapshot.put("source",info.getString("sha256"));
                    result("profile",snapshot.toString());
                }
            } catch (javax.net.ssl.SSLException e) {
                result("error","Не удалось проверить сертификат ПК. Проверьте дату и повторите привязку.");
            } catch (java.net.SocketException | java.net.SocketTimeoutException e) {
                result("error","ПК недоступен. Проверьте Wi-Fi и включите обмен на ПК.");
            } catch (Exception e) {
                result("error", e.getClass()==java.io.IOException.class ? e.getMessage() :
                    "Неверный QR-код или ответ ПК. Проверьте версию атласа.");
            }
        });
    }

    public final class Bridge {
        @JavascriptInterface public void fullscreen(boolean on) {
            runOnUiThread(() -> setFullMap(on));
        }
        @JavascriptInterface public boolean paired() { return store().contains("connection"); }
        @JavascriptInterface public void request(String command) {
            runOnUiThread(() -> {
                if (busy || isDestroyed()) return;
                busy = true;
                switch (command) {
                    case "switchScanEn":
                    case "switchScan":
                        try {
                            startActivityForResult(new Intent(MainActivity.this,ScanActivity.class)
                                .putExtra("switch",true).putExtra("english","switchScanEn".equals(command)),104);
                        } catch(RuntimeException ex) {
                            busy=false;
                            script("window.switchScanResult?.(null,true)");
                        }
                        break;
                    case "scan":
                    case "image":
                        try {
                            if ("scan".equals(command))
                                startActivityForResult(new Intent(MainActivity.this,ScanActivity.class),101);
                            else startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                                .addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),102);
                        } catch (RuntimeException e) {
                            result("error","Не удалось открыть сканер или выбор изображения.");
                        }
                        break;
                    case "fetch": exchange(null); break;
                    case "forget":
                        store().edit().remove("connection").apply();
                        result("forgot","");
                        break;
                    default: busy = false;
                }
            });
        }
    }

    @Override protected void onActivityResult(int requestCode,int resultCode,android.content.Intent data) {
        super.onActivityResult(requestCode,resultCode,data);
        if (requestCode==104) {
            busy=false;
            String qr=resultCode==RESULT_OK && data!=null ? data.getStringExtra("qr") : null;
            boolean error=data!=null && data.getStringExtra("error")!=null;
            script("window.switchScanResult?.("+(qr==null?"null":JSONObject.quote(qr))+","+error+")");
            return;
        }
        if (requestCode==103) {
            if(resultCode==RESULT_OK && data!=null)updates.picked(data.getData());
            return;
        }
        if (requestCode!=101 && requestCode!=102) return;
        if (resultCode!=RESULT_OK || data==null) {
            String error = data==null ? null : data.getStringExtra("error");
            result("error",error==null ? "Сканирование отменено." : error);
        } else if (requestCode==101) {
            String qr = data.getStringExtra("qr");
            if (qr==null) result("error","QR-код не распознан.");
            else exchange(qr);
        } else worker.execute(() -> readImage(data.getData()));
    }

    private void readImage(android.net.Uri uri) {
        try {
            if (uri==null || !"content".equals(uri.getScheme())) throw new java.io.IOException();
            BitmapFactory.Options options = new BitmapFactory.Options();
            options.inJustDecodeBounds = true;
            try (InputStream stream = getContentResolver().openInputStream(uri)) {
                BitmapFactory.decodeStream(stream,null,options);
            }
            if (options.outWidth<=0 || options.outHeight<=0) throw new java.io.IOException();
            options.inSampleSize = 1;
            while (Math.max(options.outWidth,options.outHeight)/options.inSampleSize>1600)
                options.inSampleSize *= 2;
            options.inJustDecodeBounds = false;
            Bitmap bitmap;
            try (InputStream stream = getContentResolver().openInputStream(uri)) {
                bitmap = BitmapFactory.decodeStream(stream,null,options);
            }
            if (bitmap==null) throw new java.io.IOException();
            int w=bitmap.getWidth(),h=bitmap.getHeight();
            int[] pixels = new int[w*h];
            bitmap.getPixels(pixels,0,w,0,0,w,h);
            bitmap.recycle();
            String qr=Qr.image(pixels,w,h);
            if (qr==null) result("error","QR-код не найден. Выберите более чёткое изображение.");
            else exchange(qr);
        } catch (Exception e) { result("error","Не удалось прочитать изображение."); }
    }
    @Override protected void onDestroy() {
        if(switchWifi!=null)switchWifi.close();
        if(updates!=null)updates.close();
        worker.shutdownNow();
        map.destroy();
        super.onDestroy();
    }
}








