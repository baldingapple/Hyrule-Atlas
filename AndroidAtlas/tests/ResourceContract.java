package local.atlas;
import java.io.*;
import java.lang.reflect.Field;
import org.json.JSONObject;

class ResourceContract {
    public static void main(String[] args) throws Exception {
        Process fixture = new ProcessBuilder("ResourceFixture.exe").redirectError(ProcessBuilder.Redirect.INHERIT).start();
        try {
            JSONObject qr = new JSONObject(new BufferedReader(new InputStreamReader(fixture.getInputStream())).readLine());
            String host = qr.getString("host");
            if (!host.equals("127.0.0.1")) throw new AssertionError();
            try { new PcClient(qr); throw new AssertionError(); } catch(IOException expected) { }
            // Only the test fixture may use loopback. Keep the production QR validator unchanged.
            PcClient pc = new PcClient(qr.put("host","192.168.1.1"));
            Field address = PcClient.class.getDeclaredField("host");
            address.setAccessible(true);
            address.set(pc,host);
            String code = qr.getString("code");
            String token = pc.pair(code).getString("token");
            try { pc.pair(code); throw new AssertionError(); } catch(IOException expected) { }
            var c=pc.resource("manifest.json",token);
            String raw=ResourceStore.read(c.getInputStream(),262144);
            c.disconnect();
            File root=java.nio.file.Files.createTempDirectory(new File(".").toPath(),"receiver").toFile();
            var store=new ResourceStore(root,java.nio.file.Files.readString(java.nio.file.Path.of("../../docs/update-key.json")),raw);
            for(String id:new String[]{"objects","guides","map"}){
                JSONObject spec=store.catalog.getJSONObject(id);
                File f=store.part(id,spec);
                String name=spec.getString("file");
                if(id.equals("map")){
                    try(InputStream first=new FileInputStream("../../raw/release-0.3.0/map.zip");OutputStream out=new FileOutputStream(f)){
                        out.write(first.readNBytes(65536));
                    }
                }
                var connection=pc.resource(name,token);
                new Transfer().download(()->connection,f,spec.getLong("size"),(done,total)->{});
                store.install(id,spec,f);
                System.out.println("PASS: "+id+" "+store.active(id).length());
                store.remove(id);
            }
            c=pc.resource("objects.json","1".repeat(64));
            if(c.getResponseCode()!=401)throw new AssertionError();
            c.disconnect();
            JSONObject data = pc.profile(token);
            if (!"Хайрул".equals(data.getJSONObject("profile").getString("name")) ||
                data.toString().contains("secret")) throw new AssertionError();
            PcClient other = new PcClient(qr.put("sha256","0".repeat(64)));
            address.set(other,host);
            try { other.profile(token); throw new AssertionError(); } catch(javax.net.ssl.SSLException expected) { }
            System.out.println("PASS: TLS pin, pairing, replay rejection, single profile");
        } finally { fixture.getOutputStream().close(); fixture.destroy(); }
    }
}

