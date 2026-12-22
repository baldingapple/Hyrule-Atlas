using System;
using System.IO;
using System.Text;
using System.Web.Script.Serialization;
using System.Net;
using System.Net.Sockets;
using System.Security.Authentication;
using System.Net.Security;
using System.Security.Cryptography;
using System.Collections.Generic;
sealed partial class ProfileServer {
 static string ask(ProfileServer s,string method,string path,string credential,int expected){
  var c=new TcpClient("127.0.0.1",((IPEndPoint)s.listener.LocalEndpoint).Port);
  using(var tls=new SslStream(c.GetStream(),false,(sender,crt,chain,errors)=>Hex(SHA256.Create().ComputeHash(crt.GetRawCertData()))==s.fingerprint)){
   tls.AuthenticateAsClient("127.0.0.1",null,SslProtocols.Tls12,false);
   var data=method=="POST"?Json(new{code=credential}):"";
   string msg=method+" /v1/"+path+" HTTP/1.1\r\nHost: localhost\r\nContent-Type: application/json\r\nContent-Length: "+data.Length+"\r\nAuthorization: Bearer "+credential+"\r\n\r\n"+data;
   byte[] b=Encoding.UTF8.GetBytes(msg);tls.Write(b,0,b.Length);
   string line=ReadLine(tls);Console.WriteLine(method+" "+path+" "+line);
   if(!line.Contains(" "+expected+" "))throw new Exception(line);
   int length=0;while((line=ReadLine(tls))!="")if(line.StartsWith("Content-Length:"))length=int.Parse(line.Substring(15));
   return Encoding.UTF8.GetString(new BinaryReader(tls).ReadBytes(length));
  }
 }
 static void Main(){
  string dir=Directory.CreateDirectory("raw/net-"+Guid.NewGuid().ToString("N")).FullName+@"\";
  string id=Guid.NewGuid().ToString(),key,fp;
  File.WriteAllText(dir+"atlas.json",Json(new{profiles=new[]{new{syncId=id,name="Хайрул",test=new int[]{2,3}},new{syncId="another",name="secret",test=new int[]{6,7}}}}));
  using(var a=new ProfileServer(dir,null)){
   a.Begin(IPAddress.Loopback,0,id);fp=a.fingerprint;
   ask(a,"GET","profile","",401);
   ask(a,"POST","pair","bad",401);
   a.expires=DateTime.UtcNow.AddSeconds(-1);
   ask(a,"POST","pair",a.code,401);a.Issue();
   string code=a.code;
   key=new JavaScriptSerializer().Deserialize<Dictionary<string,string>>(ask(a,"POST","pair",code,200))["token"];
   ask(a,"POST","pair",code,401);
   string got=ask(a,"GET","profile",key,200);
   if(!got.Contains("Хайрул")||got.Contains("secret")||!got.Contains(id)||key.Length!=64)throw new Exception("profile");
   ask(a,"POST","profile",key,403);a.Command("stop");
  }
  using(var a=new ProfileServer(dir,null)){
   a.Begin(IPAddress.Loopback,0,id);if(fp!=a.fingerprint)throw new Exception("pin");
   ask(a,"GET","profile",key,200);a.Command("revoke");ask(a,"GET","profile",key,401);
  }
  Console.WriteLine("OK");
 }
}
