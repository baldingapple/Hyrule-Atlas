package local.atlas;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.*;

/** Read-only client for DBI's FTP server in Saves mode. */
final class SwitchDbi {
    private static final String GAME="/Installed games/The Legend of Zelda Tears of the Kingdom";
    private static final Pattern ENTRY=Pattern.compile("^([d-])\\S+\\s+\\d+\\s+\\S+\\s+\\S+\\s+(\\d+)\\s+\\S+\\s+\\S+\\s+\\S+\\s(.+)$");
    private static final Pattern PASSIVE=Pattern.compile("\\((?:\\d{1,3},){4}(\\d{1,3}),(\\d{1,3})\\)");
    private final InetAddress host;
    private final int port;
    private final long deadline=System.nanoTime()+45000000000L;

    SwitchDbi(String address) throws IOException {
        Matcher m=Pattern.compile("^(?:ftp://)?([0-9]{1,3}(?:\\.[0-9]{1,3}){3})(?::([0-9]{1,5}))?/?$").matcher(address);
        if(!m.matches())throw new IOException("address");
        String[] parts=m.group(1).split("\\.");
        byte[] raw=new byte[4];
        for(int i=0;i<4;i++){
            int n=Integer.parseInt(parts[i]);
            if(n>255||!parts[i].equals(Integer.toString(n)))throw new IOException("address");
            raw[i]=(byte)n;
        }
        host=InetAddress.getByAddress(raw);
        port=m.group(2)==null?5000:Integer.parseInt(m.group(2));
        if(!host.isSiteLocalAddress()||port<1||port>65535)throw new IOException("address");
    }
    private int timeout() throws IOException {
        long left=(deadline-System.nanoTime())/1000000;
        if(left<=0||Thread.currentThread().isInterrupted())throw new InterruptedIOException();
        return (int)Math.min(left,9000);
    }
    private void connect(Socket s,int target) throws IOException {
        s.connect(new InetSocketAddress(host,target),Math.min(5000,timeout()));
        s.setSoTimeout(timeout());
    }
    private String response(Socket s,String command) throws IOException {
        if(command!=null)s.getOutputStream().write((command+"\r\n").getBytes(StandardCharsets.UTF_8));
        InputStream in=s.getInputStream();
        StringBuilder line=new StringBuilder();
        for(int i=0;i<4096;i++){
            if(i%128==0)s.setSoTimeout(timeout());
            int ch=in.read();
            if(ch<0)throw new EOFException();
            if(ch=='\n'){
                if(line.length()<3)throw new IOException("network");
                if(line.length()>3&&line.charAt(3)=='-'){line.setLength(0);continue;}
                if(line.indexOf("550")==0)throw new IOException("folder");
                return line.toString();
            }
            if(ch!='\r')line.append((char)ch);
        }
        throw new IOException("network");
    }
    private String expect(Socket s,String command,String... codes) throws IOException {
        String reply=response(s,command);
        for(String code:codes)if(reply.startsWith(code))return reply;
        throw new IOException("network");
    }
    private int transfer(String path,String file,byte[] buffer) throws IOException {
        try(Socket ctrl=new Socket()){
            connect(ctrl,port);
            expect(ctrl,null,"220");
            if(expect(ctrl,"USER anonymous","230","331").startsWith("331"))
                expect(ctrl,"PASS atlas@localhost","230");
            expect(ctrl,"CWD "+path,"250");
            expect(ctrl,"TYPE "+(file==null?"A":"I"),"200");
            Matcher m=PASSIVE.matcher(expect(ctrl,"PASV","227"));
            if(!m.find())throw new IOException("network");
            int hi=Integer.parseInt(m.group(1)),lo=Integer.parseInt(m.group(2));
            if(hi>255||lo>255||hi*256+lo==0)throw new IOException("network");
            int count=0;
            try(Socket data=new Socket()){
                // Ignore the host advertised by PASV. Only contact the selected console.
                connect(data,hi*256+lo);
                expect(ctrl,file==null?"LIST":"RETR "+file,"125","150");
                InputStream stream=data.getInputStream();
                while(count<buffer.length){
                    data.setSoTimeout(timeout());
                    int n=stream.read(buffer,count,buffer.length-count);
                    if(n<0)break;
                    count+=n;
                }
            }
            if(file==null){
                if(count==buffer.length)throw new IOException("invalid");
                expect(ctrl,null,"226","250");
                return count;
            }
            if(count!=buffer.length)throw new IOException("invalid");
            return expect(ctrl,null,"226","250","426").startsWith("426")?426:226;
        }
    }
    private static boolean userOk(String name){
        return name!=null&&!name.isEmpty()&&name.length()<=128&&!name.equals(".")&&!name.equals("..")
            &&!name.regionMatches(true,0,"SD_Cache.",0,9)&&!name.matches("(?s).*[\\p{Cntrl}/\\\\].*");
    }
    private static String folder(String user) throws IOException {
        if(!userOk(user))throw new IOException("folder");
        return GAME+"/"+user;
    }
    private Map<String,Integer> list(String path,boolean directories) throws IOException {
        byte[] buf=new byte[131072];
        int n=transfer(path,null,buf);
        Map<String,Integer> entries=new TreeMap<>();
        for(String line:new String(buf,0,n,StandardCharsets.UTF_8).split("\\r?\\n")){
            Matcher m=ENTRY.matcher(line);
            if(m.matches()&&"d".equals(m.group(1))==directories&&m.group(2).length()<=9)
                entries.put(m.group(3),Integer.parseInt(m.group(2)));
        }
        return entries;
    }
    List<String> users() throws IOException {
        List<String> result=new ArrayList<>();
        for(String name:list(GAME,true).keySet())if(userOk(name))result.add(name);
        return result;
    }
    List<String> slots(String user) throws IOException {
        List<String> result=new ArrayList<>();
        for(String name:list(folder(user),true).keySet())if(name.matches("slot_[0-9]{2}"))result.add(name);
        return result;
    }
    private byte[] read(String path,String file,Integer size,int limit) throws IOException {
        if(size==null||size<56||size>limit)throw new IOException("invalid");
        byte[] bytes=new byte[size];
        int code=transfer(path,file,bytes);
        if(bytes[0]!=4||bytes[1]!=3||bytes[2]!=2||bytes[3]!=1)throw new IOException("invalid");
        // DBI can send 426 after the listed size. Accept only identical full reads.
        if(code==426){
            byte[] repeat=new byte[size];
            transfer(path,file,repeat);
            if(!Arrays.equals(bytes,repeat))throw new IOException("invalid");
        }
        return bytes;
    }
    byte[][] save(String user,String slot,boolean summary) throws IOException {
        if(!slot.matches("slot_[0-9]{2}"))throw new IOException("folder");
        String path=folder(user)+"/"+slot;
        Map<String,Integer> files=list(path,false);
        byte[] progress=read(path,"progress.sav",files.get("progress.sav"),8000000);
        byte[] trail=summary||!files.containsKey("footprint.sav")?new byte[0]:
            read(path,"footprint.sav",files.get("footprint.sav"),1000000);
        return new byte[][]{progress,trail};
    }
}
