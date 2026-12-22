package local.atlas;
import java.io.*;
import java.lang.reflect.Field;
import org.json.JSONObject;

class ContractTest {
    public static void main(String[] args) throws Exception {
        Process fixture = new ProcessBuilder("Fixture.exe").redirectError(ProcessBuilder.Redirect.INHERIT).start();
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
