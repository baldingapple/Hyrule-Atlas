package local.atlas;
import java.io.IOException;
import java.util.*;
public class SwitchDbiTest {
    public static void main(String[] args)throws Exception{
        for(String a:new String[]{"127.0.0.1","192.168.1.1:0","10.0.0.1:65536","example.org","172.32.0.1","ftp://10.0.0.1/path","192.168.1.256"}){
            try{new SwitchDbi(a);throw new AssertionError(a);}catch(IOException expected){}
        }
        SwitchDbi test=new SwitchDbi("ftp://192.168.1.1:5000/");
        for(String name:new String[]{"..","a/b","a\\b","a\nb","SD_Cache.0000"}){
            try{test.slots(name);throw new AssertionError(name);}catch(IOException expected){
                if(!"folder".equals(expected.getMessage()))throw expected;
            }
        }
        System.out.println("Validation OK");
        if(args.length==0)return;
        SwitchDbi dbi=new SwitchDbi(args[0]);
        String user=dbi.users().get(0);
        List<String> slots=dbi.slots(user);
        System.out.println("Slots "+slots.size());
        for(String slot:slots){
            byte[][] data=dbi.save(user,slot,!slot.equals("slot_01"));
            System.out.println(slot+" "+data[0].length+" "+data[1].length);
        }
    }
}