package local.atlas;

import android.app.*;
import android.content.Intent;
import android.os.*;
import android.view.*;
import android.webkit.WebView;
import java.util.concurrent.*;

public class BoundsTest extends Instrumentation {
    WebView web;
    long down;
    public void onCreate(Bundle b) {super.onCreate(b); start();}
    WebView find(View v){
        if(v instanceof WebView)return (WebView)v;
        if(v instanceof ViewGroup){
            ViewGroup g=(ViewGroup)v;
            for(int i=0;i<g.getChildCount();i++){
                WebView w=find(g.getChildAt(i)); if(w!=null)return w;
            }
        }
        return null;
    }
    String js(String cmd) throws Exception {
        ArrayBlockingQueue<String> result=new ArrayBlockingQueue<>(1);
        runOnMainSync(()->web.evaluateJavascript(cmd,result::offer));
        return result.poll(4,TimeUnit.SECONDS);
    }
    void event(int action,int count,int radius) {
        MotionEvent.PointerProperties[] props=new MotionEvent.PointerProperties[count];
        MotionEvent.PointerCoords[] coords=new MotionEvent.PointerCoords[count];
        for(int i=0;i<count;i++){
            props[i]=new MotionEvent.PointerProperties();
            props[i].id=i;
            props[i].toolType=MotionEvent.TOOL_TYPE_FINGER;
            coords[i]=new MotionEvent.PointerCoords();
            coords[i].pressure=1;
            coords[i].x=web.getWidth()/2+(i==0?-radius:radius);
            coords[i].y=web.getHeight()/2;
        }
        MotionEvent e=MotionEvent.obtain(down,SystemClock.uptimeMillis(),action,count,props,coords,0,0,1,1,0,0,InputDevice.SOURCE_TOUCHSCREEN,0);
        runOnMainSync(()->web.dispatchTouchEvent(e));e.recycle();SystemClock.sleep(35);
    }
    void pinch(int start,int end){
        down=SystemClock.uptimeMillis();
        event(0,1,start);event(5+256,2,start);
        for(int i=1;i<=12;i++)event(2,2,start+(end-start)*i/12);
        event(6+256,2,end);event(1,1,end);SystemClock.sleep(400);
    }
    public void onStart(){
        Bundle out=new Bundle();
        try {
            Activity activity=startActivitySync(new Intent().setClassName("local.atlas.viewer","local.atlas.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            runOnMainSync(()->web=find(activity.getWindow().getDecorView()));
            for(int i=0;i<50 && !"true".equals(js("typeof mapBounds==='object' && typeof P==='object'"));i++)SystemClock.sleep(150);
            js("action('fit')");
            SystemClock.sleep(350);
            double min=Double.parseDouble(js("mapBounds.fit()"));
            pinch(88,328);
            double large=Double.parseDouble(js("P.z"));
            pinch(400,42);
            String state=js("P.z===mapBounds.fit() && P.x===0 && P.y===0 && !dlg.open && document.querySelector('#panel').hidden");
            out.putString("result","fit="+min+" pinch="+large+" restored="+state);
            finish(large>min*2 && "true".equals(state)?-1:0,out);
        } catch(Exception e) {out.putString("failure",e.toString());finish(0,out);}
    }
}
