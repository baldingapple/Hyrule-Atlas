using System;
using System.IO;
using System.Linq;
class LocalImport {
 static void Main(string[] args){
  string src=Path.GetFullPath(args[0]),dest=Path.GetFullPath(args[1]);
  using(var r=new Resources(dest)){
   r.Load();
   for(int i=0;i<3;i++){
    var key=Catalog.Names[i];
    if(r.Installed(key)==null)r.Install(key,Path.Combine(src,Catalog.Files[i]));
   }
  }
  using(var r=new Resources(dest)){
   r.Load();
   foreach(var layer in new[]{"surface","sky","depths"})using(var s=r.Tile("tiles/"+layer+"/0/0_0.jpg"))if(s==null||s.ReadByte()!=255||s.ReadByte()!=216)throw new Exception(layer);
   foreach(var k in new[]{"objects","guides"})if(r.Text(k).Length<1000)throw new Exception(k);
   Console.WriteLine(r.Status());
  }
 }
}
