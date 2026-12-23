package local.atlas;
import java.io.*;
import java.util.*;
import java.net.*;
import java.nio.file.*;
import javax.net.ssl.*;
import org.json.*;
import java.security.cert.Certificate;
class UpdateTest {
  static class Response extends HttpsURLConnection {
    int code;
    byte[] data;
    Response(int code,String content)throws Exception {super(new URL("https://example.test/"));this.code=code;data=content.getBytes();}
    public int getResponseCode(){return code;}
    public String getHeaderField(String s){return "bytes 3-5/6";}
    public InputStream getInputStream(){return new ByteArrayInputStream(data);}
    public void connect(){}
    public void disconnect(){}
    public boolean usingProxy(){return false;}
    public Certificate[] getLocalCertificates(){return null;}
    public Certificate[] getServerCertificates(){return null;}
    public String getCipherSuite(){return "";}
  }
  static String read(File f)throws Exception{return Files.readString(f.toPath());}
  static void check(boolean b){if(!b)throw new AssertionError();}
  public static void main(String[] args)throws Exception{
    File source=new File("../raw/release-0.3.0"),root=Files.createTempDirectory(Path.of("build"),"update-fixture").toFile();
    String key=read(new File("../docs/update-key.json")),manifest=read(new File(source,"manifest.json"));
    ResourceStore s=new ResourceStore(root,key,manifest);
    JSONObject bad=new JSONObject(manifest).put("payload","e30=");
    try{s.update(bad.toString());throw new AssertionError();}catch(IOException ok){}
    s.update(manifest);
    check(s.pendingResources().equals(java.util.List.of("map","objects","guides")));
    Transfer transfer=new Transfer();
    Transfer.Progress progress=(done,total)->{};
    File temp=new File(root,"resume");
    Files.writeString(temp.toPath(),"abc");
    Response response=new Response(206,"def");
    transfer.download(()->response,temp,6,progress);
    check("bytes=3-".equals(response.getRequestProperty("Range"))&&"abcdef".equals(read(temp)));
    Files.writeString(temp.toPath(),"abc");
    transfer.download(()->new Response(200,"abcdef"),temp,6,progress);
    check("abcdef".equals(read(temp)));
    for(String id:new String[]{"map","objects","guides"}) {
      JSONObject spec=s.catalog.getJSONObject(id);
      File f=new File(source,spec.getString("file"));
      File staging=s.part(id,spec);
      try(FileInputStream in=new FileInputStream(f)){transfer.copy(in,staging,f.length(),0,progress);}
      check(s.pendingResources().get(0).equals(id));
      s.install(id,spec,staging);
      check(!s.pendingResources().contains(id));
      check(s.active(id).length()==f.length());
      System.out.println(id+" verified "+f.length());
    }
    check(s.pendingResources().isEmpty());
    JSONObject g=s.catalog.getJSONObject("guides");
    File part=s.part("guides",g);
    Files.write(part.toPath(),new byte[(int)g.getLong("size")]);
    try{s.install("guides",g,part);throw new AssertionError();}catch(IOException ok){}
    ResourceStore.check(s.active("guides"),g);
    s=new ResourceStore(root,key,manifest);
    for(String id:new String[]{"map","objects","guides"}) check(s.active(id)!=null);
    s.commit("guides",null,g);s.rollback("guides");
    check(s.active("guides")!=null);
    s.remove("guides");check(s.active("guides")==null && s.active("objects")!=null);
    check(s.pendingResources().equals(java.util.List.of("guides")));
    s.remove("objects");s.remove("map");
    System.out.println("PASS: signed manifest, bad signature, hashes, damaged file, resume 206, restart 200, offline reopen, rollback, delete");
  }
}
