using System;
using System.Net;
using System.IO;
class DownloadTest {
 static void Main(string[] args){
  Console.WriteLine(ServicePointManager.SecurityProtocol);
  string dir=Path.GetFullPath("DownloadCheck");
  using(var r=new Resources(dir)){
   try{r.Refresh();Console.WriteLine("manifest OK");}catch(Exception e){Console.WriteLine(e.GetType()+" "+e.Message);}
   foreach(string k in args)try{
    var f=r.Install(k,null);Console.WriteLine(k+" verified "+new FileInfo(f).Length);
   }catch(Exception e){for(;e!=null;e=e.InnerException)Console.WriteLine(e.GetType()+" "+e.Message);Environment.ExitCode=1;}
  }
 }
}
