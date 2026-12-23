package local.atlas;

import java.io.*;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.net.ssl.HttpsURLConnection;
import java.net.URL;
import org.json.JSONObject;

final class Transfer {
    interface Source { HttpsURLConnection connect() throws Exception; }
    interface Progress { void report(long bytes,long total); }
    final AtomicBoolean paused=new AtomicBoolean();

    static HttpsURLConnection github(String url) throws Exception {
        URL next=new URL(url);
        for(int hops=0;hops<6;hops++) {
            String host=next.getHost();
            ResourceStore.require("https".equals(next.getProtocol()) &&
                (host.equals("github.com") || host.endsWith(".githubusercontent.com")),"Неожиданный адрес загрузки");
            HttpsURLConnection c=(HttpsURLConnection)next.openConnection();
            c.setConnectTimeout(10000);c.setReadTimeout(25000);
            c.setInstanceFollowRedirects(false);
            c.setRequestMethod("HEAD");
            try {
                int status=c.getResponseCode();
                if(status<300 || status>=400){
                    HttpsURLConnection download=(HttpsURLConnection)next.openConnection();
                    download.setConnectTimeout(10000);download.setReadTimeout(25000);
                    download.setInstanceFollowRedirects(false);
                    return download;
                }
                next=new URL(next,c.getHeaderField("Location"));
            } finally { c.disconnect(); }
        }
        throw new IOException("Слишком много перенаправлений");
    }
    void download(Source source,File temp,long size,Progress progress) throws Exception {
        if(temp.length()==size)return;
        long offset=temp.length();
        if(offset>size)offset=0;
        HttpsURLConnection c=source.connect();
        try {
            c.setRequestProperty("Accept-Encoding","identity");
            if(offset>0)c.setRequestProperty("Range","bytes="+offset+"-");
            int status=c.getResponseCode();
            if(status==416 && offset>0){
                java.nio.file.Files.deleteIfExists(temp.toPath());
                throw new IOException("Сервер отклонил диапазон. Повторите загрузку.");
            }
            if(status==206){
                String expected="bytes "+offset+"-"+(size-1)+"/"+size;
                ResourceStore.require(expected.equals(c.getHeaderField("Content-Range")),"Несовпадение диапазона");
            } else {
                ResourceStore.require(status==200,"Сервер вернул "+status);
                offset=0;
            }
            try(InputStream in=c.getInputStream()){copy(in,temp,size,offset,progress);}
        }finally{c.disconnect();}
    }
    void copy(InputStream in,File temp,long size,long offset,Progress progress) throws Exception {
        ResourceStore.require(temp.getParentFile().getUsableSpace()>=size-offset+1048576,"Недостаточно места");
        try(FileOutputStream out=new FileOutputStream(temp,offset>0)) {
            long last=0;
            byte[] buf=new byte[131072];
            for(int n;(n=in.read(buf))!=-1;){
                if(paused.get()||Thread.currentThread().isInterrupted())throw new IOException("Приостановлено");
                ResourceStore.require(offset+n<=size,"Файл больше указанного в манифесте");
                out.write(buf,0,n);offset+=n;
                long now=System.nanoTime();
                if(now-last>180000000L){progress.report(offset,size);last=now;}
            }
            out.getFD().sync();
            ResourceStore.require(offset==size,"Загрузка прервалась. Нажмите «Продолжить».");
            progress.report(size,size);
        }
    }
}
