using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Web.Script.Serialization;
using System.Net;
using System.Net.Sockets;
using System.Security.Authentication;
using System.Net.Security;
using System.Security.Cryptography;
using System.Collections.Generic;
sealed partial class ProfileServer {
 static string ask(ProfileServer s,string method,string path,string credential,int expected,string extra=""){
  var c=new TcpClient("127.0.0.1",((IPEndPoint)s.listener.LocalEndpoint).Port);
  using(var tls=new SslStream(c.GetStream(),false,(sender,crt,chain,errors)=>Hex(SHA256.Create().ComputeHash(crt.GetRawCertData()))==s.fingerprint)){
   tls.AuthenticateAsClient("127.0.0.1",null,SslProtocols.Tls12,false);
   var data=method=="POST"?Json(new{code=credential}):"";
   string msg=method+" /v1/"+path+" HTTP/1.1\r\nHost: localhost\r\n"+extra+"Content-Type: application/json\r\nContent-Length: "+data.Length+"\r\nAuthorization: Bearer "+credential+"\r\n\r\n"+data;
   byte[] b=Encoding.UTF8.GetBytes(msg);tls.Write(b,0,b.Length);
   string line=ReadLine(tls);Console.WriteLine(method+" "+path+" "+line);
   if(!line.Contains(" "+expected+" "))throw new Exception(line);
   int length=0;while((line=ReadLine(tls))!="")if(line.StartsWith("Content-Length:"))length=int.Parse(line.Substring(15));
   return Encoding.UTF8.GetString(new BinaryReader(tls).ReadBytes(length));
  }
 }
 static void WifiRejected(Action operation){
  try{operation();}catch(IOException){return;}
  throw new Exception("Invalid Wi-Fi input accepted");
 }
 static void WifiTests(){
  var wifi=new SwitchWifi("ftp://192.168.1.10:5000/");
  new SwitchWifi("10.0.0.1");
  foreach(var address in new[]{"127.0.0.1","192.168.1.1:0","10.0.0.1:65536","example.org","172.32.0.1","ftp://10.0.0.1/folder"})
   WifiRejected(()=>new SwitchWifi(address));
  foreach(var user in new[]{"..","a/b","a\\b","a\nb","SD_Cache.0000"})
   WifiRejected(()=>wifi.Slots(user));
  WifiRejected(()=>wifi.Run(new[]{"","user","../slot_00"}));
  byte[] sample={4,3,2,1,7};
  SwitchWifi.Verify(5,sample,false,delegate{throw new Exception("unexpected retry");});
  SwitchWifi.Verify(5,sample,true,()=>sample.ToArray());
  WifiRejected(()=>SwitchWifi.Verify(6,sample,true,()=>sample));
  WifiRejected(()=>SwitchWifi.Verify(5,sample,true,()=>new byte[]{4,3,2,1,8}));
  WifiRejected(()=>SwitchWifi.Verify(5,new byte[5],false,null));
  Console.WriteLine("Wi-Fi validation and 426 retry OK");
 }
 static void Main(){
  WifiTests();
  string dir=Directory.CreateDirectory("PC030/net-"+Guid.NewGuid().ToString("N")).FullName+@"\";
  string id=Guid.NewGuid().ToString(),key,fp;
  File.WriteAllText(dir+"atlas.json",Json(new{profiles=new[]{new{syncId=id,name="Хайрул",test=new int[]{2,3}},new{syncId="another",name="secret",test=new int[]{6,7}}}}));
  var res=new Resources(dir);
  string samples=Path.GetFullPath("raw/release-0.3.0/");
  var stop=new System.Threading.CancellationTokenSource();
  var order=new List<string>();
  bool fail=true;long resumed=0;
  res.remote.components["windows"]=new Package{version="9.0.0"};
  res.fixture=(p,offset)=>{
   if(p.file=="objects.json"&&fail)throw new IOException("test interruption");
   if(p.file=="map.zip")resumed=offset;
   var f=File.OpenRead(Path.Combine(samples,p.file));f.Position=offset;return f;
  };
  Action<string,int,int> begin=(k,i,n)=>order.Add(k);
  res.progress=(phase,pos,total)=>{if(pos>=1048576)stop.Cancel();};
  try{res.DownloadAll(stop.Token,begin);throw new Exception("cancel");}catch(OperationCanceledException){}
  if(res.Installed("map")!=null)throw new Exception("partial activation");
  res.progress=delegate{};order.Clear();
  try{res.DownloadAll(System.Threading.CancellationToken.None,begin);throw new Exception("error");}catch(IOException){}
  if(resumed<=0||res.Installed("map")==null||string.Join(",",order)!="map,objects")throw new Exception("resume");
  fail=false;order.Clear();
  res.DownloadAll(System.Threading.CancellationToken.None,begin);
  if(string.Join(",",order)!="objects,guides")throw new Exception("retry");
  order.Clear();res.DownloadAll(System.Threading.CancellationToken.None,begin);
  if(order.Count!=0)throw new Exception("duplicate");
  res.Installed("guides").version="0.9.9";
  res.remote=Catalog.Read(File.ReadAllBytes(Path.Combine(samples,"manifest.json")));
  res.DownloadAll(System.Threading.CancellationToken.None,begin);
  if(string.Join(",",order)!="guides")throw new Exception("outdated");
  Console.WriteLine("Queue OK, resumed at "+resumed);
  if(res.Tile("tiles/sky/0/0_0.jpg")==null)throw new Exception("tile");
  var tampered=File.ReadAllText(Path.Combine(samples,"manifest.json")).Replace("\"payload\":\"","\"payload\":\"AAAA");
  try{Catalog.Read(Encoding.UTF8.GetBytes(tampered));throw new Exception("signature");}catch(InvalidDataException){}
  res.Remove("guides");if(res.Installed("guides")!=null)throw new Exception();
  res.Install("guides",Path.Combine(samples,"guides.json"));res.Dispose();
  res=new Resources(dir);res.Load();
  using(var a=new ProfileServer(dir,null)){
   a.resources=res;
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
   ask(a,"GET","resources/map.zip","bad",401);
   ask(a,"GET","resources/../atlas.json",key,403);
   foreach(var f in new[]{"manifest.json","objects.json","guides.json"}){
    string body=ask(a,"GET","resources/"+f,key,200);
    if(body!=File.ReadAllText(Path.Combine(samples,f)))throw new Exception(f);
   }
   long size=res.Installed("map").size;
   if(ask(a,"GET","resources/map.zip",key,206,"Range: bytes="+(size-16)+"-\r\n").Length!=16)throw new Exception("Range");
   ask(a,"GET","resources/map.zip",key,416,"Range: bytes="+size+"-\r\n");
   ask(a,"POST","profile",key,403);a.Command("stop");
  }
  using(var a=new ProfileServer(dir,null)){
   a.Begin(IPAddress.Loopback,0,id);if(fp!=a.fingerprint)throw new Exception("pin");
   ask(a,"GET","profile",key,200);a.Command("revoke");ask(a,"GET","profile",key,401);
  }
  string zip=Path.GetFullPath("Versions/Hyrule-Atlas-Windows.zip");
  if(File.Exists(zip)){
   var p=new Package{size=new FileInfo(zip).Length,sha256=Hex(SHA256.Create().ComputeHash(File.ReadAllBytes(zip)))};
   Update.Stage(zip,p,dir+"stage");
   File.WriteAllText(dir+"Atlas.exe","old");
   Update.ReplaceFiles(dir,dir+"stage",dir+"backup");
   if(new FileInfo(dir+"Atlas.exe").Length<10000)throw new Exception("replace");
   Update.ReplaceFiles(dir,dir+"backup",dir+"failed");
   if(File.ReadAllText(dir+"Atlas.exe")!="old"||!File.Exists(dir+"atlas.json"))throw new Exception("rollback");
   Console.WriteLine("Staging and rollback OK");
  }
  Console.WriteLine("OK");
 }
}
