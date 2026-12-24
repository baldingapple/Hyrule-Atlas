using System;
using System.IO;
using System.Net;
using System.Linq;
using System.Text;
using System.Diagnostics;
using System.Collections.Generic;
using System.Text.RegularExpressions;

// DBI Saves FTP. Only directory listings and reads of the two known files.
internal sealed class SwitchWifi {
 const string Game="Installed%20games/The%20Legend%20of%20Zelda%20Tears%20of%20the%20Kingdom/";
 readonly string root;
 internal SwitchWifi(string address){
  if(!Regex.IsMatch(address,@"\A(?:ftp://)?[0-9]{1,3}(?:\.[0-9]{1,3}){3}(?::[0-9]{1,5})?/?\z"))throw new IOException("address");
  string[] parts=address.Replace("ftp://","").TrimEnd('/').Split(':');
  IPAddress ip;
  int port=parts.Length==2?int.Parse(parts[1]):5000;
  if(!IPAddress.TryParse(parts[0],out ip)||ip.ToString()!=parts[0]||port<1||port>65535)throw new IOException("address");
  var a=ip.GetAddressBytes();
  if(!(a[0]==10||a[0]==192&&a[1]==168||a[0]==172&&a[1]>=16&&a[1]<=31))throw new IOException("address");
  root="ftp://"+ip+":"+port+"/"+Game;
 }
 static bool User(string name){
  return name.Length>0&&name.Length<=128&&name!="."&&name!=".."&&!name.Any(char.IsControl)
   &&name.IndexOfAny(new[]{'/','\\'})<0&&!name.StartsWith("SD_Cache.",StringComparison.OrdinalIgnoreCase);
 }
 static bool Slot(string s){return Regex.IsMatch(s,@"\Aslot_[0-9]{2}\z");}
 // Use the Windows system curl, without user config, shell, proxies or PASV host redirects.
 byte[] Fetch(string path,int limit,out bool incomplete){
  var info=new ProcessStartInfo(Path.Combine(Environment.SystemDirectory,"curl.exe"),
   "-q --proto =ftp --noproxy * --connect-timeout 5 --max-time 25 --ftp-method singlecwd --ftp-skip-pasv-ip -sS --max-filesize "+limit+" "+root+path){
    UseShellExecute=false,CreateNoWindow=true,RedirectStandardOutput=true,RedirectStandardError=true
   };
  using(var p=Process.Start(info))
  using(var output=new MemoryStream()){
   var error=p.StandardError.ReadToEndAsync();
   var stream=p.StandardOutput.BaseStream;
   byte[] block=new byte[65536];int n;
   while((n=stream.Read(block,0,block.Length))>0){
    if(output.Length+n>limit){p.Kill();throw new IOException("invalid");}
    output.Write(block,0,n);
   }
   p.WaitForExit();
   incomplete=p.ExitCode==18&&error.Result.Contains("got 426");
   if(p.ExitCode!=0&&!incomplete)throw new IOException(p.ExitCode==9||p.ExitCode==78?"folder":"network");
   return output.ToArray();
  }
 }
 Dictionary<string,int> List(string path,bool dirs){
  bool incomplete;
  var bytes=Fetch(path,131072,out incomplete);
  if(incomplete)throw new IOException("network");
  var result=new Dictionary<string,int>();
  foreach(string line in new UTF8Encoding(false,true).GetString(bytes).Split('\n')){
   var m=Regex.Match(line.TrimEnd('\r'),@"^([d-])\S+\s+\d+\s+\S+\s+\S+\s+(\d+)\s+\S+\s+\S+\s+\S+\s(.+)$");
   int size;
   if(m.Success&&(m.Groups[1].Value=="d")==dirs&&int.TryParse(m.Groups[2].Value,out size))
    result[m.Groups[3].Value]=size;
  }
  return result;
 }
 internal string[] Users(){return List("",true).Keys.Where(User).OrderBy(x=>x).ToArray();}
 internal string[] Slots(string user){
  if(!User(user))throw new IOException("folder");
  return List(Uri.EscapeDataString(user)+"/",true).Keys.Where(Slot).OrderBy(x=>x).ToArray();
 }
 internal static byte[] Verify(int size,byte[] first,bool incomplete,Func<byte[]> repeat){
  if(first.Length!=size||size<4||BitConverter.ToUInt32(first,0)!=0x01020304)throw new IOException("invalid");
  // Some DBI versions report 426 even after sending exactly the listed size.
  if(incomplete&&!first.SequenceEqual(repeat()))throw new IOException("invalid");
  return first;
 }
 byte[] Read(string path,int size,int limit){
  if(size<56||size>limit)throw new IOException("invalid");
  bool incomplete;
  byte[] first=Fetch(path,size,out incomplete);
  return Verify(size,first,incomplete,delegate{bool ignored;return Fetch(path,size,out ignored);});
 }
 internal string Run(string[] args,bool summaryOnly=false){
  if(summaryOnly&&args.Length!=3)throw new IOException("folder");
  if(args.Length==1)return "wifiUsers"+String.Join("\n",Users());
  if(args.Length==2)return "wifiSlots"+String.Join("\n",Slots(args[1]));
  if(args.Length!=3||!User(args[1])||!Slot(args[2]))throw new IOException("folder");
  var path=Uri.EscapeDataString(args[1])+"/"+args[2]+"/";
  var files=List(path,false);
  int size;
  if(!files.TryGetValue("progress.sav",out size))throw new IOException("folder");
  var progress=Read(path+"progress.sav",size,32000000);
  if(summaryOnly)return Convert.ToBase64String(progress);
  var trail=files.TryGetValue("footprint.sav",out size)?Convert.ToBase64String(Read(path+"footprint.sav",size,1000000)):"";
  return "wifiSave0|"+Convert.ToBase64String(progress)+"|"+trail;
 }
}
