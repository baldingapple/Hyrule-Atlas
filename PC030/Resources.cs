using System;
using System.IO;
using System.Threading;
using System.Linq;
using System.Net;
using System.Text;
using System.IO.Compression;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Reflection;

class Package {
 public string version{get;set;} public string file{get;set;} public string sha256{get;set;} public string url{get;set;}
 public long size{get;set;}
}
class Catalog {
 public int v{get;set;}
 public Dictionary<string,Package> components{get;set;}
 public byte[] Raw;
 public const string Repo="https://github.com/baldingapple/Hyrule-Atlas/releases/";
 public static string[] Names={"map","objects","guides","windows"};
 public static string[] Files={"map.zip","objects.json","guides.json","Hyrule-Atlas-Windows.zip"};
 public static Catalog Read(byte[] raw){
  if(raw.Length>262144)throw new InvalidDataException("manifest.json");
  var js=new JavaScriptSerializer();
  var env=js.Deserialize<Dictionary<string,object>>(Encoding.UTF8.GetString(raw));
  var bytes=Convert.FromBase64String((string)env["payload"]);
  using(var reader=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("key.json")))
  using(var rsa=new RSACryptoServiceProvider()){
   var key=js.Deserialize<Dictionary<string,string>>(reader.ReadToEnd());
   rsa.PersistKeyInCsp=false;
   rsa.ImportParameters(new RSAParameters{Modulus=Convert.FromBase64String(key["modulus"]),Exponent=Convert.FromBase64String(key["exponent"])});
   if(!object.Equals(env["v"],1)||!rsa.VerifyData(bytes,"SHA256",Convert.FromBase64String((string)env["signature"])))throw new InvalidDataException("RSA");
  }
  var c=js.Deserialize<Catalog>(Encoding.UTF8.GetString(bytes));
  if(c.v!=1)throw new InvalidDataException("v");
  for(int i=0;i<4;i++){
   if(i==3&&!c.components.ContainsKey("windows"))continue;
   var p=c.components[Names[i]];
   if(p.file!=Files[i]||!Regex.IsMatch(p.sha256,@"\A[a-f0-9]{64}\z")||!Regex.IsMatch(p.version,@"\A\d+\.\d+\.\d+\z")||
    new Version(p.version).Build<0||p.size<1||p.size>1500000000||!p.url.StartsWith(Repo+"download/",StringComparison.Ordinal)||!p.url.EndsWith("/"+p.file,StringComparison.Ordinal))throw new InvalidDataException("manifest.json");
  }
  c.Raw=raw;return c;
 }
}
sealed class Resources : IDisposable {
 public const string VersionName="0.3.1";
 readonly string dir;
 public readonly string Home;
 public volatile Catalog remote;
 readonly object gate=new object();
 readonly Dictionary<string,Catalog> active=new Dictionary<string,Catalog>();
 ZipArchive tiles;
 public Action<string,long,long> progress=delegate{};
 public Resources(string home){
  Home=home;dir=Directory.CreateDirectory(Path.Combine(home,"Resources")).FullName+@"\";
  try{remote=Catalog.Read(File.ReadAllBytes(dir+"manifest.json"));}catch{
   using(var reader=new BinaryReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("seed.json")))remote=Catalog.Read(reader.ReadBytes(262145));
  }
 }
 public static string Json(object o){return new JavaScriptSerializer().Serialize(o);}
 static void Atomic(string dest,byte[] content){
  File.WriteAllBytes(dest+".new",content);
  if(File.Exists(dest))File.Replace(dest+".new",dest,null);else File.Move(dest+".new",dest);
 }
 public static void Check(Stream s,Package p){
  using(var sha=SHA256.Create()){
   if(s.Length!=p.size||BitConverter.ToString(sha.ComputeHash(s)).Replace("-","").ToLowerInvariant()!=p.sha256)throw new InvalidDataException("SHA-256");
  }
  s.Position=0;
 }
 static void ValidateMap(ZipArchive z){
  var names=new HashSet<string>();
  if(z.Entries.Count!=16383)throw new InvalidDataException("tiles");
  foreach(var e in z.Entries){
   var m=Regex.Match(e.FullName,@"\Atiles/(sky|surface|depths)/([0-6])/(0|[1-9]\d?)_(0|[1-9]\d?)\.jpg\z");
   if(!m.Success||!names.Add(e.FullName)||e.Length<1||e.Length>4000000||((e.ExternalAttributes>>16)&0xf000)==0xa000||
    int.Parse(m.Groups[3].Value)>=(1<<int.Parse(m.Groups[2].Value))||int.Parse(m.Groups[4].Value)>=(1<<int.Parse(m.Groups[2].Value)))throw new InvalidDataException("tile");
  }
 }
 public Stream Tile(string path){
  lock(gate){
   if(tiles==null)return null;
   var e=tiles.GetEntry(path);if(e==null)return null;
   var data=new MemoryStream();using(var src=e.Open())src.CopyTo(data);data.Position=0;return data;
  }
 }
 public void Dispose(){lock(gate){if(tiles!=null)tiles.Dispose();tiles=null;}}
 string PathOf(Package p){return dir+p.sha256+"-"+p.file;}
 string Pointer(string key,bool old){return dir+key+(old?".previous":".current");}
 public Package Installed(string key){lock(gate)return active.ContainsKey(key)?active[key].components[key]:null;}
 public string Text(string key){
  var p=Installed(key);if(p==null)return "{}";
  using(var s=File.OpenRead(PathOf(p))){Check(s,p);using(var r=new StreamReader(s))return r.ReadToEnd();}
 }
 public void Load(){
  foreach(var k in Catalog.Names.Take(3)){
   foreach(bool old in new[]{false,true}){
    var file=Pointer(k,old);if(!File.Exists(file))continue;
    try{Activate(k,Catalog.Read(File.ReadAllBytes(file)),false);if(old)File.Delete(Pointer(k,true));break;}catch{}
   }
  }
 }
 void Activate(string key,Catalog c,bool remember){
  var p=c.components[key];var path=PathOf(p);
  ZipArchive z=null;
  try{
   using(var stream=File.OpenRead(path)){
    Check(stream,p);
    if(key=="map"){z=ZipFile.OpenRead(path);ValidateMap(z);}
    else{
     if(p.size>64000000)throw new InvalidDataException();
     var o=new JavaScriptSerializer{MaxJsonLength=64000000}.DeserializeObject(File.ReadAllText(path)) as Dictionary<string,object>;
     if(o==null||o.Count==0||key=="objects"&&new[]{"tracks","records","zones","quests"}.Any(k=>!(o[k] is object[])))throw new InvalidDataException();
    }
   }
   lock(gate){
    if(remember&&active.ContainsKey(key)&&Installed(key).sha256!=p.sha256)Atomic(Pointer(key,true),active[key].Raw);
    Atomic(Pointer(key,false),c.Raw);
    active[key]=c;
    if(key=="map"){if(tiles!=null)tiles.Dispose();tiles=z;z=null;}
   }
  }finally{if(z!=null)z.Dispose();}
 }
 public void Remove(string k){
  if(!Catalog.Names.Take(3).Contains(k))throw new InvalidOperationException();
  lock(gate){
   if(k=="map")Dispose();
   active.Remove(k);
   File.Delete(Pointer(k,true));File.Delete(Pointer(k,false));
   var name=Catalog.Files[Array.IndexOf(Catalog.Names,k)];
   foreach(var f in Directory.GetFiles(dir,"*-"+name+"*"))
    if(Regex.IsMatch(Path.GetFileName(f),"^[a-f0-9]{64}-"+Regex.Escape(name)+@"(\.part)?$"))File.Delete(f);
  }
 }
 public void Undo(string k){
  if(!Catalog.Names.Take(3).Contains(k))throw new InvalidOperationException();
  Activate(k,Catalog.Read(File.ReadAllBytes(Pointer(k,true))),true);
 }
 static HttpWebResponse Fetch(string url,long offset,CancellationToken cancel=default(CancellationToken),int hops=0){
  cancel.ThrowIfCancellationRequested();
  ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
  var req=(HttpWebRequest)WebRequest.Create(url);req.UserAgent="HyruleAtlas/"+VersionName;
  req.Timeout=30000;req.ReadWriteTimeout=60000;req.AllowAutoRedirect=false;
  if(offset>0)req.AddRange(offset);
  HttpWebResponse res;
  using(cancel.Register(req.Abort))res=(HttpWebResponse)req.GetResponse();
  if((int)res.StatusCode>=300&&(int)res.StatusCode<400){
   var next=new Uri(req.RequestUri,res.Headers["Location"]);res.Dispose();
   bool release=next.AbsoluteUri.StartsWith(Catalog.Repo+"download/",StringComparison.Ordinal);
   bool asset=next.Host.EndsWith(".githubusercontent.com",StringComparison.OrdinalIgnoreCase);
   if(hops>=4||next.Scheme!="https"||!next.IsDefaultPort||next.UserInfo.Length!=0||!(release||asset))throw new InvalidDataException();
   return Fetch(next.AbsoluteUri,offset,cancel,hops+1);
  }
  return res;
 }
 public void Refresh(){
  using(var r=Fetch(Catalog.Repo+"latest/download/manifest.json",0))
  using(var input=r.GetResponseStream()){
   var bytes=new BinaryReader(input).ReadBytes(262145);var c=Catalog.Read(bytes);
   lock(gate){Atomic(dir+"manifest.json",bytes);remote=c;}
  }
 }
 public string Status(){
  var list=new List<object>();
  foreach(var k in Catalog.Names){
   var p=Installed(k);Package next=null;
   if(remote!=null)remote.components.TryGetValue(k,out next);
   var version=k=="windows"?VersionName:p==null?null:p.version;
   list.Add(new{key=k,version=version,size=p!=null?p.size:k=="windows"?new FileInfo(Assembly.GetExecutingAssembly().Location).Length:0,available=next==null?null:next.version,bytes=next==null?0:next.size,
    newer=next!=null&&(version==null||new Version(next.version)>new Version(version)),undo=File.Exists(Pointer(k,true))});
  }
  return Json(list);
 }
#if LOCAL_TEST
 public Func<Package,long,Stream> fixture;
#endif
 public void DownloadAll(CancellationToken cancel,Action<string,int,int> begin){
  var catalog=remote;
  var queue=Catalog.Names.Take(3).Where(k=>{
   var p=Installed(k);
   return p==null||new Version(catalog.components[k].version)>new Version(p.version);
  }).ToArray();
  for(int i=0;i<queue.Length;i++){
   cancel.ThrowIfCancellationRequested();
   begin(queue[i],i+1,queue.Length);
   Install(queue[i],null,cancel,catalog);
  }
 }
 public string Install(string k,string source,CancellationToken cancel=default(CancellationToken),Catalog snapshot=null){
  if(!Catalog.Names.Contains(k))throw new InvalidOperationException();
  var c=snapshot??remote;
  if(source!=null){
   string manifest=Path.Combine(Path.GetDirectoryName(source),"manifest.json");
   if(File.Exists(manifest))c=Catalog.Read(File.ReadAllBytes(manifest));
  }
  if(c==null||!c.components.ContainsKey(k))throw new InvalidDataException("manifest.json");
  var p=c.components[k];var current=Installed(k);
  if(k=="windows"?new Version(p.version)<=new Version(VersionName):current!=null&&new Version(p.version)<new Version(current.version))throw new InvalidDataException("version");
  string final=PathOf(p),temp=final+".part";
  if(source!=null){
   if(!Path.GetFileName(source).Equals(p.file,StringComparison.OrdinalIgnoreCase))throw new InvalidDataException(p.file);
   using(var s=File.OpenRead(source)){if(s.Length!=p.size)throw new InvalidDataException("size");Copy(s,temp,0,p.size,cancel);}
  }else{
   long offset=File.Exists(temp)?new FileInfo(temp).Length:0;
   if(offset>=p.size)offset=0;
   progress("transfer",offset,p.size);
#if LOCAL_TEST
   if(fixture!=null){
    using(var s=fixture(p,offset))Copy(s,temp,offset,p.size,cancel);
   }else
#endif
   using(var r=Fetch(p.url,offset,cancel))
   using(cancel.Register(r.Close)){
    if(r.StatusCode==HttpStatusCode.OK)offset=0;
    else if(r.StatusCode!=HttpStatusCode.PartialContent||r.Headers["Content-Range"]!="bytes "+offset+"-"+(p.size-1)+"/"+p.size)throw new InvalidDataException("Range");
    using(var s=r.GetResponseStream())Copy(s,temp,offset,p.size,cancel);
   }
  }
  cancel.ThrowIfCancellationRequested();
  progress("verify",p.size,p.size);
  using(var s=File.OpenRead(temp))Check(s,p);
  cancel.ThrowIfCancellationRequested();
  if(!File.Exists(final))File.Move(temp,final);
  else{
   bool good=true;try{using(var s=File.OpenRead(final))Check(s,p);}catch(InvalidDataException){good=false;}
   if(good)File.Delete(temp);else File.Replace(temp,final,null);
  }
  if(k!="windows")Activate(k,c,true);
  lock(gate){if(source!=null&&!Catalog.Names.Any(n=>remote.components.ContainsKey(n)&&(!c.components.ContainsKey(n)||new Version(remote.components[n].version)>new Version(c.components[n].version)))){Atomic(dir+"manifest.json",c.Raw);remote=c;}}
  return final;
 }
 void Copy(Stream input,string temp,long offset,long total,CancellationToken cancel){
  using(var s=new FileStream(temp,offset==0?FileMode.Create:FileMode.Append,FileAccess.Write)){
   var buffer=new byte[131072];int n;long last=0;
   while((n=input.Read(buffer,0,buffer.Length))>0){
    cancel.ThrowIfCancellationRequested();offset+=n;if(offset>total)throw new InvalidDataException("size");
    s.Write(buffer,0,n);if(offset-last>=1048576||offset==total){progress("transfer",offset,total);last=offset;}
   }
   if(offset!=total)throw new EndOfStreamException();
  }
 }
 public Stream Open(string name){
  lock(gate){
   var c=active.Values.OrderByDescending(a=>active.Keys.Count(k=>a.components[k].sha256==Installed(k).sha256)).FirstOrDefault();
   if(c==null)return null;
   if(name=="manifest.json")return new MemoryStream(c.Raw,false);
   int i=Array.IndexOf(Catalog.Files,name);
   if(i<0||i>2)return null;
   string key=Catalog.Names[i];var p=Installed(key);
   if(p==null||p.sha256!=c.components[key].sha256)return null;
   var s=File.OpenRead(PathOf(p));
   try{Check(s,p);return s;}catch{s.Dispose();return null;}
  }
 }
}
