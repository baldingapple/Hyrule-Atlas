package local.atlas;

import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.cert.*;
import javax.net.ssl.*;

final class PcClient {
    private final String host, pin;
    private final int port;

    PcClient(JSONObject info) throws Exception {
        host = info.getString("host");
        port = info.getInt("port");
        pin = info.getString("sha256");
        String[] parts = host.split("[.]", -1);
        if (info.getInt("v") != 1 || parts.length != 4 || port < 1024 || port > 65535 ||
            !pin.matches("[a-fA-F0-9]{64}")) throw new IOException("Неверный QR-код атласа");
        for (String part : parts)
            if (!part.matches("0|[1-9][0-9]{0,2}") || Integer.parseInt(part)>255)
                throw new IOException("Неверный адрес ПК");
        if (!InetAddress.getByName(host).isSiteLocalAddress())
            throw new IOException("Нужен адрес ПК в домашней сети");
    }

    private static String hexKey(String key) throws IOException {
        if (!key.matches("[a-fA-F0-9]{64}")) throw new IOException("Некорректный ключ подключения");
        return key;
    }

    private boolean matches(X509Certificate certificate) throws GeneralSecurityException {
        certificate.checkValidity();
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(certificate.getEncoded());
        StringBuilder text = new StringBuilder();
        for (byte b : digest) text.append(String.format("%02x", b & 255));
        return pin.equalsIgnoreCase(text.toString());
    }

    private SSLSocketFactory factory() throws Exception {
        X509TrustManager trust = new X509TrustManager() {
            public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
            public void checkClientTrusted(X509Certificate[] chain,String type) throws CertificateException {
                throw new CertificateException();
            }
            public void checkServerTrusted(X509Certificate[] chain,String type) throws CertificateException {
                try {
                    if (chain.length>0 && matches(chain[0])) return;
                } catch (GeneralSecurityException ex) { throw new CertificateException(ex); }
                throw new CertificateException("Certificate mismatch");
            }
        };
        SSLContext context = SSLContext.getInstance("TLS");
        context.init(null, new TrustManager[]{trust}, null);
        return context.getSocketFactory();
    }

    JSONObject pair(String code) throws Exception {
        String token = request(true,hexKey(code)).getString("token");
        return new JSONObject().put("v",1).put("host",host).put("port",port)
            .put("sha256",pin).put("token",hexKey(token));
    }

    JSONObject profile(String token) throws Exception { return request(false,hexKey(token)); }

    HttpsURLConnection resource(String name, String token) throws Exception {
        HttpsURLConnection c = connection("/v1/resources/"+name);
        c.setRequestProperty("Authorization","Bearer "+hexKey(token));
        return c;
    }

    private HttpsURLConnection connection(String path) throws Exception {
        URL url = new URL("https", host, port, path);
        HttpsURLConnection c = (HttpsURLConnection)url.openConnection(Proxy.NO_PROXY);
        try {
            c.setSSLSocketFactory(factory());
            c.setHostnameVerifier((name,session) -> {
                try { return host.equals(name) && matches((X509Certificate)session.getPeerCertificates()[0]); }
                catch (Exception ex) { return false; }
            });
            c.setInstanceFollowRedirects(false);
            c.setUseCaches(false);
            c.setConnectTimeout(6000);
            c.setReadTimeout(12000);
            c.setRequestProperty("Connection","close");
            return c;
        } catch(Exception ex) { c.disconnect(); throw ex; }
    }

    private JSONObject request(boolean pairing, String key) throws Exception {
        HttpsURLConnection c = connection(pairing ? "/v1/pair" : "/v1/profile");
        try {
            if (pairing) {
                c.setRequestMethod("POST");
                c.setDoOutput(true);
                c.setRequestProperty("Content-Type","application/json");
                byte[] body = new JSONObject().put("code",key).toString().getBytes(StandardCharsets.UTF_8);
                c.setFixedLengthStreamingMode(body.length);
                try(OutputStream out = c.getOutputStream()) { out.write(body); }
            } else c.setRequestProperty("Authorization","Bearer "+key);
            int status = c.getResponseCode();
            if (status==401 || status==403) throw new IOException("Нет доступа. Отсканируйте новый QR-код.");
            if (status!=200) throw new IOException("ПК вернул ошибку "+status);
            try(InputStream input = c.getInputStream()) {
                ByteArrayOutputStream data = new ByteArrayOutputStream();
                byte[] block = new byte[16384];
                for(int n; (n=input.read(block))!=-1;) {
                    if (data.size()+n > (pairing ? 4096 : 4194304)) throw new IOException("Слишком большой ответ");
                    data.write(block,0,n);
                }
                return new JSONObject(data.toString("UTF-8"));
            }
        } finally { c.disconnect(); }
    }
}

