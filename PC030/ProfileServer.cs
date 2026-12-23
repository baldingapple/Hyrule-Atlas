using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Text;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Net.Security;
using System.Security.Authentication;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

sealed partial class ProfileServer : IDisposable {
 readonly object gate=new object();
 readonly string folder;
 readonly Action<string> notify;
 readonly SemaphoreSlim capacity=new SemaphoreSlim(5);
 TcpListener listener;
 X509Certificate2 cert;
 string profile,token,allowed,code,fingerprint,qr;
 DateTime expires;
 volatile int generation;
 public Resources resources;
 public ProfileServer(string dir,Action<string> callback){
  folder=dir;notify=callback;
  if(File.Exists(folder+"access.dat")){
   string[] saved=Encoding.UTF8.GetString(Unseal("access.dat")).Split('|');
   if(saved.Length==2){allowed=saved[0];token=saved[1];}
  }
 }
 static bool Local(IPAddress ip){
  byte[] a=ip.GetAddressBytes();
  return a.Length==4&&(a[0]==10||a[0]==192&&a[1]==168||a[0]==172&&a[1]>=16&&a[1]<=31);
 }
 static string[] Addresses(){
  return NetworkInterface.GetAllNetworkInterfaces().Where(n=>n.OperationalStatus==OperationalStatus.Up)
    .SelectMany(n=>n.GetIPProperties().UnicastAddresses).Select(a=>a.Address).Where(Local).Select(a=>a.ToString()).Distinct().ToArray();
 }
 static string Hex(byte[] b){return BitConverter.ToString(b).Replace("-","").ToLowerInvariant();}
 static string RandomCode(){var bytes=new byte[32];using(var rng=RandomNumberGenerator.Create())rng.GetBytes(bytes);return Hex(bytes);}
 static bool Same(string a,string b){
  if(a==null||b==null||a.Length!=64||b.Length!=64)return false;
  int diff=0;for(int i=0;i<64;i++)diff|=a[i]^b[i];return diff==0;
 }
 static string Json(object o){return new JavaScriptSerializer().Serialize(o);}
 void Seal(string file,byte[] content){
  string path=folder+file;
  File.WriteAllBytes(path+".tmp",ProtectedData.Protect(content,null,DataProtectionScope.CurrentUser));
  if(File.Exists(path))File.Replace(path+".tmp",path,null);else File.Move(path+".tmp",path);
 }
 byte[] Unseal(string file){return ProtectedData.Unprotect(File.ReadAllBytes(folder+file),null,DataProtectionScope.CurrentUser);}
 void Certificate(){
  if(cert!=null)return;
  if(!File.Exists(folder+"identity.dat")){
   using(var rsa=new RSACng(2048)){
    var req=new CertificateRequest("CN=Hyrule Atlas",rsa,HashAlgorithmName.SHA256,RSASignaturePadding.Pkcs1);
    req.CertificateExtensions.Add(new X509BasicConstraintsExtension(false,false,0,true));
    req.CertificateExtensions.Add(new X509EnhancedKeyUsageExtension(new OidCollection{new Oid("1.3.6.1.5.5.7.3.1")},false));
    using(var made=req.CreateSelfSigned(DateTimeOffset.UtcNow.AddDays(-1),DateTimeOffset.UtcNow.AddYears(10)))
     Seal("identity.dat",made.Export(X509ContentType.Pfx));
   }
  }
  cert=new X509Certificate2(Unseal("identity.dat"),(string)null,X509KeyStorageFlags.UserKeySet);
  using(var sha=SHA256.Create())fingerprint=Hex(sha.ComputeHash(cert.RawData));
 }
 public string Status(){
  lock(gate){
   if(DateTime.UtcNow>=expires){code=null;qr=null;}
   return "lanState"+Json(new{addresses=Addresses(),running=listener!=null,id=profile,paired=allowed,qr=qr,until=code==null?0:new DateTimeOffset(expires).ToUnixTimeMilliseconds(),address=listener==null?"":listener.LocalEndpoint.ToString()});
  }
 }
 public void Command(string command){
  lock(gate){
   var f=command.Split('|');
   if(f[0]=="start"){
    if(!Addresses().Contains(f[1]))throw new InvalidOperationException("LAN IPv4");
    Begin(IPAddress.Parse(f[1]),47473,f[2]);
   }else if(command=="stop")Stop();
   else if(command=="revoke"){
    File.Delete(folder+"access.dat");allowed=token=qr=code=null;
   }else if(command=="qr")Issue();
  }
 }
 void Issue(){
  if(listener==null||token!=null)throw new InvalidOperationException("Pairing unavailable");
  var ep=(IPEndPoint)listener.LocalEndpoint;
  code=RandomCode();expires=DateTime.UtcNow.AddMinutes(2);
  qr=Json(new{v=1,host=ep.Address.ToString(),port=ep.Port,sha256=fingerprint,code=code});
 }
 void Begin(IPAddress ip,int port,string id){
  Guid parsed;if(listener!=null||!Guid.TryParse(id,out parsed)||allowed!=null&&allowed!=id)throw new InvalidOperationException("Profile");
  Certificate();var l=new TcpListener(ip,port);l.Server.ExclusiveAddressUse=true;l.Start(6);
  listener=l;profile=id;generation++;
  if(token==null)Issue();
  Accept(l,generation);
 }
 void Stop(){
  generation++;if(listener!=null)listener.Stop();listener=null;profile=code=qr=null;
 }
 public void Dispose(){lock(gate){Stop();if(cert!=null)cert.Dispose();}}
 async void Accept(TcpListener server,int session){
  while(true){
   TcpClient c;
   try{c=await server.AcceptTcpClientAsync().ConfigureAwait(false);}catch{return;}
   var ip=((IPEndPoint)c.Client.RemoteEndPoint).Address;
   if(!(Local(ip)||IPAddress.IsLoopback(ip))||!capacity.Wait(0)){c.Close();continue;}
   Dispatch(c,session);
  }
 }
 async void Dispatch(TcpClient c,int session){
  try{await Task.Run(()=>Serve(c,session)).ConfigureAwait(false);}
  catch(Exception){}finally{c.Close();capacity.Release();}
 }
 static void Reply(Stream stream,int status,string body){
  byte[] payload=Encoding.UTF8.GetBytes(body);
  string msg=status==200?"OK":status==401?"Unauthorized":"Forbidden";
  byte[] head=Encoding.ASCII.GetBytes("HTTP/1.1 "+status+" "+msg+"\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: "+payload.Length+"\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n");
  stream.Write(head,0,head.Length);stream.Write(payload,0,payload.Length);stream.Flush();
 }
 static string ReadLine(Stream s){
  var line=new StringBuilder();
  while(line.Length<2048){
   int b=s.ReadByte();if(b==-1)throw new EndOfStreamException();
   if(b==10)return line.ToString().TrimEnd('\r');line.Append((char)b);
  }
  throw new InvalidDataException();
 }
 string Snapshot(){
  var serializer=new JavaScriptSerializer{MaxJsonLength=32000000};
  var db=(Dictionary<string,object>)serializer.DeserializeObject(File.ReadAllText(folder+"atlas.json"));
  var item=((object[])db["profiles"]).Cast<Dictionary<string,object>>().Single(p=>p.ContainsKey("syncId")&&(string)p["syncId"]==profile);
  return serializer.Serialize(new{v=1,id=profile,profile=item});
 }
 void Resource(Stream tls,Timer timer,int session,string name,Dictionary<string,string> headers){
  using(var s=resources==null?null:resources.Open(name)){
   if(s==null){Reply(tls,403,"{}");return;}
   string range;long pos=0;bool partial=headers.TryGetValue("Range",out range);
   if(partial&&(!System.Text.RegularExpressions.Regex.IsMatch(range,@"^bytes=[0-9]+-$")||!long.TryParse(range.Substring(6,range.Length-7),out pos)||pos>=s.Length)){
    var bad=Encoding.ASCII.GetBytes("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */"+s.Length+"\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
    tls.Write(bad,0,bad.Length);return;
   }
   var head=Encoding.ASCII.GetBytes("HTTP/1.1 "+(partial?"206 Partial Content":"200 OK")+"\r\nContent-Type: "+(name=="map.zip"?"application/zip":"application/json")+"\r\nAccept-Ranges: bytes\r\nContent-Length: "+(s.Length-pos)+(partial?"\r\nContent-Range: bytes "+pos+"-"+(s.Length-1)+"/"+s.Length:"")+"\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n");
   tls.Write(head,0,head.Length);s.Position=pos;byte[] b=new byte[65536];int n;
   while(session==generation&&(n=s.Read(b,0,b.Length))>0){timer.Change(30000,Timeout.Infinite);tls.Write(b,0,n);}
  }
 }
 void Serve(TcpClient client,int session){
  using(var timer=new Timer(o=>client.Close(),null,15000,Timeout.Infinite))
  using(var tls=new SslStream(client.GetStream(),false)){
   tls.AuthenticateAsServer(cert,false,SslProtocols.Tls12,false);
   var request=ReadLine(tls).Split(' ');
   var headers=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
   for(int i=0;i<=48;i++){
    string line=ReadLine(tls);if(line=="")break;
    int pos=line.IndexOf(':');if(pos<1||i==48){Reply(tls,403,"{}");return;}
    headers.Add(line.Substring(0,pos),line.Substring(pos+1).Trim());
   }
   if(request.Length!=3||headers.ContainsKey("Transfer-Encoding")){Reply(tls,403,"{}");return;}
   int result=403;string body="{}";bool paired=false;
   if(request[0]=="POST"&&request[1]=="/v1/pair"){
    string content,length;int size;
    if(!headers.TryGetValue("Content-Type",out content)||!content.Split(';')[0].Trim().Equals("application/json",StringComparison.OrdinalIgnoreCase)||
       !headers.TryGetValue("Content-Length",out length)||!int.TryParse(length,out size)||size<1||size>1024){Reply(tls,403,"{}");return;}
    string input=null;
    try{var data=new BinaryReader(tls).ReadBytes(size);if(data.Length==size)input=new JavaScriptSerializer().Deserialize<Dictionary<string,string>>(Encoding.UTF8.GetString(data))["code"];}catch{}
    lock(gate){
     if(session==generation&&DateTime.UtcNow<expires&&Same(input,code)){
      string issued=RandomCode();Seal("access.dat",Encoding.UTF8.GetBytes(profile+"|"+issued));
      token=issued;allowed=profile;qr=code=null;body=Json(new{token=token});result=200;paired=true;
     }else result=401;
    }
   }else if(request[0]=="GET"&&(request[1]=="/v1/profile"||request[1].StartsWith("/v1/resources/",StringComparison.Ordinal))){
    string auth;
    lock(gate){
     if(session==generation&&profile==allowed&&headers.TryGetValue("Authorization",out auth)&&auth.StartsWith("Bearer ",StringComparison.Ordinal)&&Same(auth.Substring(7),token)){
      if(request[1]!="/v1/profile")result=206;
      else try{body=Snapshot();result=200;}catch{result=403;}
     }else result=401;
    }
   }
   if(result==206){Resource(tls,timer,session,request[1].Substring("/v1/resources/".Length),headers);return;}
   if(paired&&notify!=null)notify("lanPaired");
   Reply(tls,result,body);
  }
 }
}


