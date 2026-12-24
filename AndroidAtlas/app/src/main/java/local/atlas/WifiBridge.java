package local.atlas;

import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.util.concurrent.*;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Serialise transfers because DBI handles only one data connection at a time. */
final class WifiBridge {
    private final WebView map;
    private final ThreadPoolExecutor queue=new ThreadPoolExecutor(1,1,0,TimeUnit.SECONDS,
        new ArrayBlockingQueue<>(1));

    WifiBridge(WebView map){this.map=map;}

    @JavascriptInterface public void request(String json){
        if(json==null||json.length()>2048)return;
        try{
            JSONObject req=new JSONObject(json);
            long id=req.getLong("id");
            try{queue.execute(()->run(req,id));}
            catch(RejectedExecutionException e){error(id,"busy");}
        }catch(JSONException ignored){}
    }
    private void run(JSONObject req,long id){
        try{
            SwitchDbi ftp=new SwitchDbi(req.getString("address").trim());
            String user=req.optString("user",""),slot=req.optString("slot","");
            JSONObject reply=new JSONObject().put("id",id);
            if(user.isEmpty())reply.put("users",new JSONArray(ftp.users()));
            else if(slot.isEmpty())reply.put("slots",new JSONArray(ftp.slots(user)));
            else{
                byte[][] save=ftp.save(user,slot,req.optBoolean("summary",false));
                reply.put("progress",Base64.encodeToString(save[0],Base64.NO_WRAP));
                reply.put("trail",Base64.encodeToString(save[1],Base64.NO_WRAP));
            }
            send(reply);
        }catch(Exception e){
            String message=e.getMessage();
            error(id,"folder".equals(message)||"address".equals(message)||"invalid".equals(message)?message:"network");
        }
    }
    private void error(long id,String key){
        try{send(new JSONObject().put("id",id).put("error",key));}
        catch(JSONException ignored){}
    }
    private void send(JSONObject reply){
        String script="window.onAtlasWifi && window.onAtlasWifi("+reply+")";
        map.post(()->{if(!queue.isShutdown())map.evaluateJavascript(script,null);});
    }
    void close(){queue.shutdownNow();}
}
