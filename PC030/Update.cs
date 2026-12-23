using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Diagnostics;
using System.Collections.Generic;
using System.Threading;

static class Update {
 static readonly string[] files="Atlas.exe Microsoft.Web.WebView2.Core.dll Microsoft.Web.WebView2.WinForms.dll WebView2Loader.dll app.js save.js tiles.js hero.js footprint.js qrcode.js phone.js updates.js style.css index.html LICENSE.txt NOTICE.txt QR-LICENSE.txt README.txt".Split(' ');
 public static void Stage(string path,Package package,string dir){
  Directory.CreateDirectory(dir);
  using(var s=File.OpenRead(path)){
   Resources.Check(s,package);
   using(var zip=new ZipArchive(s,ZipArchiveMode.Read)){
    var names=new HashSet<string>();
    foreach(var e in zip.Entries){
     if(!files.Contains(e.FullName)||!names.Add(e.FullName)||e.Length>32000000||e.Length==0||((e.ExternalAttributes>>16)&0xf000)==0xa000)throw new InvalidDataException("Windows ZIP");
     e.ExtractToFile(Path.Combine(dir,e.FullName));
    }
    if(!files.Take(14).All(names.Contains))throw new InvalidDataException("Windows ZIP");
   }
  }
 }
 public static void Start(string zip,Package p,string root){
  string job=Path.Combine(root,"Data","Update-"+Guid.NewGuid().ToString("N"));
  Stage(zip,p,Path.Combine(job,"new"));
  string helper=Path.Combine(job,"Apply.exe");
  File.Copy(Path.Combine(root,"Atlas.exe"),helper);
  Process.Start(new ProcessStartInfo(helper,"--apply "+Process.GetCurrentProcess().Id){UseShellExecute=false,WorkingDirectory=job});
 }
 public static void ReplaceFiles(string root,string source,string backup){
  Directory.CreateDirectory(backup);
  foreach(string name in files){
   var src=Path.Combine(source,name);if(!File.Exists(src))continue;
   var dest=Path.Combine(root,name);
   if(File.Exists(dest))File.Replace(src,dest,Path.Combine(backup,name));else File.Move(src,dest);
  }
 }
 public static void Apply(int pid){
  var job=new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
  if(!job.Name.StartsWith("Update-")||job.Parent.Name!="Data")return;
  var root=job.Parent.Parent.FullName;
  try{if(!Process.GetProcessById(pid).WaitForExit(30000))return;}catch(ArgumentException){}
  string old=Path.Combine(job.FullName,"old"),exe=Path.Combine(root,"Atlas.exe");
  Process child=null;
  try{
   ReplaceFiles(root,Path.Combine(job.FullName,"new"),old);
   child=Process.Start(new ProcessStartInfo(exe,"--updated "+job.Name){UseShellExecute=false,WorkingDirectory=root});
   for(int i=0;i<600;i++){
    if(File.Exists(Path.Combine(job.FullName,"ok")))return;
    if(child.HasExited)break;Thread.Sleep(100);
   }
   if(!child.HasExited){child.CloseMainWindow();if(!child.WaitForExit(10000))return;}
  }catch(Exception e){File.WriteAllText(Path.Combine(job.FullName,"error.txt"),e.Message);}
  ReplaceFiles(root,old,Path.Combine(job.FullName,"failed"));
  Process.Start(exe);
 }
}
