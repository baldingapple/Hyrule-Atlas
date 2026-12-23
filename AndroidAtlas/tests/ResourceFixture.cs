using System;
using System.IO;
using System.Net;
sealed partial class ProfileServer {
 static void Main(){
  var dir=Directory.CreateDirectory("fixture-"+Guid.NewGuid().ToString("N")).FullName+@"\";
  string id=Guid.NewGuid().ToString();
  File.WriteAllText(dir+"atlas.json",Json(new { profiles=new[]{ new {syncId=id,name="Хайрул"}, new {syncId="other",name="secret"} }}));
  using(var r=new Resources(dir))
  using(var s=new ProfileServer(dir,null)){
   for(int i=0;i<3;i++)r.Install(Catalog.Names[i],Path.GetFullPath("../../raw/release-0.3.0/"+Catalog.Files[i]));
   s.resources=r;
   s.Begin(IPAddress.Loopback,0,id);
   Console.WriteLine(s.qr);
   Console.ReadLine();
  }
 }
}

