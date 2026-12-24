using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Linq;
using System.Collections.Generic;
using System.Net;
using System.Text;
using System.Drawing;
using System.Windows.Forms;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

[assembly:System.Reflection.AssemblyVersion("0.3.2.0")]
partial class Atlas : Form {
 ProfileServer server;
 readonly WebView2 view = new WebView2();
 readonly string root = AppDomain.CurrentDomain.BaseDirectory;
 string data, state;
 bool test;
 bool mtpTest=Environment.GetCommandLineArgs().Contains("--test-mtp");
 FormWindowState previous;
 Rectangle beforeFull;
 bool full,ready;
 string lastFrame;
 [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr context);
 [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr window);
 // Keep WS_THICKFRAME and the standard window commands for Windows snapping.
 protected override void WndProc(ref Message m){
  if(m.Msg==0x83 && !full){ // WM_NCCALCSIZE
   if(IsZoomed(m.HWnd)){
    Rectangle work=Screen.FromHandle(m.HWnd).WorkingArea;
    Marshal.WriteInt32(m.LParam,0,work.Left);Marshal.WriteInt32(m.LParam,4,work.Top);
    Marshal.WriteInt32(m.LParam,8,work.Right);Marshal.WriteInt32(m.LParam,12,work.Bottom);
   }
   m.Result=IntPtr.Zero;return;
  }
  if(m.Msg==0x84 && !full && WindowState==FormWindowState.Normal){
   Point p=PointToClient(new Point(m.LParam.ToInt32()));
   int n=Padding.Left;
   int x=p.X<n?-1:p.X>=ClientSize.Width-n?1:0;
   int y=p.Y<n?-1:p.Y>=ClientSize.Height-n?1:0;
   if(x!=0||y!=0){m.Result=(IntPtr)(y<0?(x<0?13:x>0?14:12):y>0?(x<0?16:x>0?17:15):x<0?10:11);return;}
  }
  base.WndProc(ref m);
 }
 void Frame(){
  Padding=new Padding(full||WindowState!=FormWindowState.Normal?0:Math.Max(5,DeviceDpi/18));
  string stateName=full?"winFull":WindowState==FormWindowState.Maximized?"winMax":"winNormal";
  if(ready&&!view.IsDisposed&&stateName!=lastFrame){lastFrame=stateName;Send(stateName);}
 }
 void ToggleFull(){
  if(full){
   full=false;FormBorderStyle=FormBorderStyle.Sizable;Bounds=beforeFull;WindowState=previous;
  }else{
   var screen=Screen.FromControl(this);
   previous=WindowState;WindowState=FormWindowState.Normal;beforeFull=Bounds;
   full=true;FormBorderStyle=FormBorderStyle.None;Bounds=screen.Bounds;
  }
  Frame();
 }
 FileSystemWatcher watch;
 DateTime last;
 [STAThread] static void Main(string[] args){
  if(args.Length==2&&args[0]=="--apply"){global::Update.Apply(int.Parse(args[1]));return;}
  SetProcessDpiAwarenessContext(new IntPtr(-4));
  Application.EnableVisualStyles();
  using(var m=new System.Threading.Mutex(false,"Local\\HyruleOfflineAtlas_030"+(args.Contains("--test-mtp")||args.Contains("--test")?"_check":""))){
   if(!m.WaitOne(0)){MessageBox.Show("Атлас уже открыт.");return;}
   Application.Run(new Atlas(args.Contains("--test")||args.Contains("--test-mtp")));
  }
 }
 Atlas(bool testing){
  test=testing; Text="Атлас Хайрула"; BackColor=Color.FromArgb(14,29,34);
  FormClosed+=(a,b)=>{if(server!=null)server.Dispose();if(store!=null)store.Dispose();};
  Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  ClientSize=new Size(1360,840); MinimumSize=new Size(920,620);
  if(test){Opacity=0; ShowInTaskbar=false;}else WindowState=FormWindowState.Maximized;
  Resize+=(a,b)=>Frame();DpiChanged+=(a,b)=>Frame();Frame();
  view.Dock=DockStyle.Fill; Controls.Add(view);Shown+=Start;
 }
 void Error(string s){
  if(test){File.WriteAllText(root+"test-error.txt",s);Environment.Exit(1);}
  else MessageBox.Show(this,s,Text);
 }
 async void Start(object sender,EventArgs e){
  try{
   data=Directory.CreateDirectory(root+(test?"Test":"Data")).FullName+@"\";
   store=new Resources(data);
   store.progress=(phase,n,total)=>{var key=currentKey;int step=currentStep,count=currentCount;if(!IsDisposed&&IsHandleCreated)BeginInvoke(new Action(()=>Send("upProgress"+Resources.Json(new{phase,n,total,key,step,count}))));};
   await Task.Run(()=>store.Load());
   state=data+"atlas.json";
   if(!test&&!File.Exists(state)&&File.Exists(root+"Profiles/atlas.json")){
    foreach(string f in new[]{"identity.dat","access.dat","atlas.json"})if(File.Exists(root+"Profiles/"+f)&&!File.Exists(data+f))File.Copy(root+"Profiles/"+f,data+f);
   }
   var env=await CoreWebView2Environment.CreateAsync(null,data+"WebView");
   await view.EnsureCoreWebView2Async(env);
   var web=view.CoreWebView2;
   web.Settings.IsNonClientRegionSupportEnabled=true;
   web.Settings.AreDefaultContextMenusEnabled=false;
   web.Settings.IsZoomControlEnabled=false;
   web.Settings.AreDevToolsEnabled=false;
   web.Settings.AreBrowserAcceleratorKeysEnabled=false;
   web.NewWindowRequested+=(a,b)=>{
    b.Handled=true;
    Uri link;
    if(b.IsUserInitiated&&Uri.TryCreate(b.Uri,UriKind.Absolute,out link)&&link.Scheme==Uri.UriSchemeHttps){
     try{System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(link.AbsoluteUri){UseShellExecute=true});}
     catch(Exception ex){Error(ex.Message);}
    }
   };
   string url=new Uri(root+"index.html").AbsoluteUri;
   web.NavigationStarting+=(a,b)=>b.Cancel=b.Uri!=url;
   web.WebMessageReceived+=Message;
   web.AddWebResourceRequestedFilter("https://atlas.invalid/*",CoreWebView2WebResourceContext.Image);
   web.WebResourceRequested+=(a,b)=>{
    var u=new Uri(b.Request.Uri);
    if(u.Host!="atlas.invalid")return;
    var stream=store.Tile(u.AbsolutePath.TrimStart('/'));
    b.Response=env.CreateWebResourceResponse(stream,stream==null?404:200,stream==null?"Missing":"OK","Content-Type: image/jpeg\r\nCache-Control: no-store");
   };
   web.Navigate(url);
  }catch(Exception ex){Error(ex.ToString());}
 }
 void Send(string msg){view.CoreWebView2.PostWebMessageAsString(msg);}
 async Task LoadSave(string path,bool usb=false){
  var f=new FileInfo(path);
  if(f.Length>32000000||f.Name.EndsWith(".sav")==false)throw new IOException("Ожидается progress.sav");
  var bytes=await Task.Run(()=>File.ReadAllBytes(path));
  string fp=Path.Combine(f.DirectoryName,"footprint.sav"),trail="";
  if(File.Exists(fp)&&new FileInfo(fp).Length<=1000000)trail=Convert.ToBase64String(File.ReadAllBytes(fp));
  Send((usb?"usbSave":"sav")+new DateTimeOffset(f.LastWriteTimeUtc).ToUnixTimeMilliseconds()+"|"+Convert.ToBase64String(bytes)+"|"+trail);
 }
 readonly List<object> trailFiles=new List<object>();
 readonly List<object> slots=new List<object>();
 readonly List<string> localSlots=new List<string>();
 bool scanning;
 Task<string> wifiSummary;
 int stage;
 void FindSlots(dynamic folder,int depth,string name,List<string> names,bool inGame=false){
  if(depth>7||names.Count>=80)return;
  stage=Math.Max(stage,depth==0?1:2);
  var children=folder.Items();
  if(inGame)stage=Math.Max(stage,children.Count==0?4:5);
  foreach(dynamic child in children){
   string n=child.Name;
   if(child.IsFolder){
    if(depth==0&&!n.StartsWith("7")&&!n.Contains("Saves"))continue;
    string lower=n.ToLowerInvariant();
    if(depth==1&&!lower.Contains("account")&&!n.Contains("Аккаунт")&&lower!="installed games")continue;
    bool game=lower.Contains("tears of the kingdom")||lower.Contains("0100f2c0115b6000");
    if(!inGame&&depth>=2){
     stage=Math.Max(stage,3);
     if(!game&&(name.EndsWith(" / Installed games",StringComparison.OrdinalIgnoreCase)||depth>=3))continue;
    }
    FindSlots(child.GetFolder,depth+1,name+" / "+n,names,inGame||game);
   }else if(inGame&&n=="progress.sav"){
    names.Add(name);slots.Add(child);
    object trail=null;
    foreach(dynamic entry in folder.Items())if(entry.Name=="footprint.sav"){trail=entry;break;}
    trailFiles.Add(trail);
   }
  }
 }
 async Task ReadMtp(int slot){
  dynamic sh=Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application"));
  if(slot==-1){
   slots.Clear();trailFiles.Clear();localSlots.Clear();var names=new List<string>();
   for(int attempt=0;attempt<3;attempt++){
    Send("usbScan"+(attempt+1));
    if(attempt>0)await Task.Delay(900*attempt);
    stage=0;
    try{
     foreach(dynamic item in sh.NameSpace(17).Items()){
      string label=item.Name.ToLowerInvariant();
      if(item.IsFolder&&(label.Contains("switch")||label.Contains("dbi")))FindSlots(item.GetFolder,0,item.Name,names,false);
     }
    }catch(System.Runtime.InteropServices.COMException){
     stage=6;names.Clear();slots.Clear();trailFiles.Clear();
    }
    if(names.Count!=0)break;
   }
   if(names.Count==0){
    if(mtpTest)Error("DBI stage "+stage);
    else Send("usbError"+stage);
    return;
   }
   for(int i=0;i<names.Count;i++){
    Send("usbProgress"+(i+1)+"/"+names.Count);
    try{
     var path=await CopySlot(i);localSlots.Add(path);
     uint time=0;
     using(var br=new BinaryReader(File.OpenRead(path))){
      br.BaseStream.Position=40;
      while(br.BaseStream.Position+8<=br.BaseStream.Length){
       uint key=br.ReadUInt32(),v=br.ReadUInt32();
       if(key==0xa3db7114)break;
       if(key==0xe573f564){time=v;break;}
      }
     }
     names[i]=time.ToString()+"|"+names[i];
    }catch(Exception){if(localSlots.Count<=i)localSlots.Add(null);names[i]="0|"+names[i];}
   }
   if(localSlots.All(x=>x==null)){Send("usbError7");return;}
   Send("mtp"+String.Join("\n",names));return;
  }
  if(slot<0||slot>=slots.Count){Send("usbError5");return;}
  var chosen=localSlots[slot]??await CopySlot(slot);
  string target=Path.GetDirectoryName(chosen);
  if(trailFiles[slot]!=null&&!File.Exists(Path.Combine(target,"footprint.sav"))){
   try{await CopyMtpFile(target,trailFiles[slot],"footprint.sav");}catch(IOException){Send("noTrail");}
  }
  await LoadSave(chosen,true);
 }
 async Task<string> CopySlot(int slot){
  dynamic sh=Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application"));
  string dest=Directory.CreateDirectory(data+"USB-"+Guid.NewGuid().ToString("N")).FullName;
  return await CopyMtpFile(dest,slots[slot],"progress.sav");
 }
 async Task<string> CopyMtpFile(string dest,object item,string filename){
  dynamic sh=Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application"));
  string path=Path.Combine(dest,filename);
  dynamic file=item;long expected=Convert.ToInt64(file.Size);
  if(expected>32000000)throw new IOException("progress.sav");
  sh.NameSpace(dest).CopyHere(file,4|16|1024);
  for(int n=0;n<100;n++){
   await Task.Delay(300);
   if(!File.Exists(path))continue;
   long size=new FileInfo(path).Length;
   if(size<56||expected>0&&size!=expected)continue;
   try{using(var h=File.Open(path,FileMode.Open,FileAccess.Read,FileShare.None)){}}
   catch(IOException){continue;}
   await Task.Delay(350);
   if(new FileInfo(path).Length==size)return path;
  }
  throw new IOException("DBI MTP timeout");
 }
 async void Message(object sender,CoreWebView2WebMessageReceivedEventArgs e){
  try{
   string s=e.TryGetWebMessageAsString();
   if(s.StartsWith("lan:")){
    try{
     if(server==null)server=new ProfileServer(data,msg=>{
      if(!IsDisposed&&IsHandleCreated)BeginInvoke(new Action(()=>Send(msg)));
     });
     server.resources=store;server.Command(s.Substring(4));
     Send(server.Status());
    }catch(Exception err){Send("lanFail"+err.Message);}
    return;
   }
   if(s.StartsWith("up:")){await Updates(s);return;}
   if(s=="ready"){DataFiles();Send("upStatus"+store.Status());}
   if(s=="ready"&&mtpTest){Send("cfgMTPTEST");return;}
   if(s=="ready")Send("cfg"+(File.Exists(state)?File.ReadAllText(state):""));
   if(s.StartsWith("put")){
    File.WriteAllText(state+".tmp",s.Substring(3),new UTF8Encoding(false));
    if(File.Exists(state)) File.Replace(state+".tmp",state,state+".bak");else File.Move(state+".tmp",state);
   }
   if(s=="backup"&&File.Exists(state)) File.Copy(state,data+DateTime.Now.ToString("yyyyMMdd-HHmmss-fff")+".json");
   if(s=="pin")TopMost=!TopMost;
   if(s=="ready"){ready=true;Frame();}
   if(s=="full")ToggleFull();
   if(s=="winMin")WindowState=FormWindowState.Minimized;
   if(s=="winToggle"){
    if(full)ToggleFull();
    else WindowState=WindowState==FormWindowState.Maximized?FormWindowState.Normal:FormWindowState.Maximized;
   }
   if(s=="winClose"){Close();return;}
   if(test&&s=="frameTest"){
    int[,] checks={{1,1,13},{Width-2,1,14},{1,Height-2,16},{Width-2,Height-2,17},{1,90,10},{Width-2,90,11},{90,1,12},{90,Height-2,15}};
    for(int i=0;i<8;i++){
     var p=PointToScreen(new Point(checks[i,0],checks[i,1]));
     var hit=System.Windows.Forms.Message.Create(Handle,0x84,IntPtr.Zero,new IntPtr((p.Y<<16)|(p.X&65535)));
     WndProc(ref hit);if(hit.Result.ToInt32()!=checks[i,2])throw new Exception("Resize border "+i);
    }
    WindowState=FormWindowState.Minimized;
    if(WindowState!=FormWindowState.Minimized)throw new Exception("Minimize");
    WindowState=FormWindowState.Normal;Send("shotDone");
   }
   if(test&&s=="narrow"){Size=MinimumSize;view.ZoomFactor=1.25;}
   if(test&&s=="regular"){view.ZoomFactor=1;Size=new Size(1520,930);}
   if(test&&s=="portrait"){view.ZoomFactor=1;Size=new Size(930,Math.Min(1060,Screen.FromControl(this).WorkingArea.Height));}
   if(test&&(s=="shotSmall"||s=="shotAll"||s=="shotNormal"||s=="shotHover"||s=="shotMax"||s=="shotClose"||s=="shotEdge"||s=="shotVertical"||s=="shotMiddle")){
    await Task.Delay(350);
    using(var f=File.Create(root+"test-"+s+".png"))await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
    Send("shotDone");
   }
   if(s.StartsWith("wifiInfo:")){
    var fields=s.Substring(9).Split('\n');
    int id;
    if(fields.Length!=4||!int.TryParse(fields[0],out id))return;
    string prefix="wifiInfo:"+id+"\n"+fields[3]+"\n";
    if(scanning||wifiSummary!=null){Send(prefix);return;}
    string result="";
    try{
     wifiSummary=Task.Run(()=>new SwitchWifi(fields[1]).Run(fields.Skip(1).ToArray(),true));
     result=await wifiSummary;
    }catch(Exception){ /* An unreadable slot must not block other previews. */ }
    finally{wifiSummary=null;}
    if(!IsDisposed)Send(prefix+result);
    return;
   }
   if(s.StartsWith("wifi:")){
    var fields=s.Substring(5).Split('\n');
    int id;
    if(fields.Length<2||!int.TryParse(fields[0],out id))return;
    string prefix="wifi:"+id+"\n";
    if(scanning){Send(prefix+"wifiErrorbusy");return;}
    scanning=true;
    string result;
    try{
     // DBI serves one transfer at a time. A click takes priority over the next summary.
     if(wifiSummary!=null)try{await wifiSummary;}catch(Exception){}
     result=await Task.Run(()=>new SwitchWifi(fields[1]).Run(fields.Skip(1).ToArray()));
    }
    catch(IOException err){result="wifiError"+err.Message;}
    catch(Exception){result="wifiErrornetwork";}
    finally{scanning=false;}
    if(!IsDisposed)Send(prefix+result);
    return;
   }
   if(s.StartsWith("usb:")){
    if(scanning){Send("usbError8");return;}
    scanning=true;
    try{await Task.Delay(100);await ReadMtp(Int32.Parse(s.Substring(4)));}
    catch(Exception ex){if(test)Error(ex.Message);else Send("usbError6");}
    finally{scanning=false;}
   }
   if(s=="sav"||s=="import"){
    using(var d=new OpenFileDialog{Filter=s=="sav"?"Switch|*.sav":"Atlas|*.json;*.bak"}){
     if(d.ShowDialog(this)!=DialogResult.OK)return;
     if(s=="sav")await LoadSave(d.FileName);
     else Send("imp"+File.ReadAllText(d.FileName));
    }
   }
   if(s=="export")using(var d=new SaveFileDialog{Filter="Atlas|*.json",FileName="Hyrule.json"}){
    if(d.ShowDialog(this)==DialogResult.OK&&Path.GetFullPath(d.FileName)!=state)File.Copy(state,d.FileName,true);
   }
   if(s=="stop"||s=="folder"){
    if(watch!=null){watch.Dispose();watch=null;Send("off");}
    if(s=="folder")using(var d=new FolderBrowserDialog()){
     if(d.ShowDialog(this)!=DialogResult.OK)return;
     watch=new FileSystemWatcher(d.SelectedPath,"progress.sav"){IncludeSubdirectories=true,SynchronizingObject=this};
     FileSystemEventHandler changed=async(a,b)=>{
      last=DateTime.UtcNow;var stamp=last;await Task.Delay(1700);
      if(stamp==last&&watch==a)try{await LoadSave(b.FullPath);}catch(Exception ex){Error(ex.Message);}
     };
     watch.Changed+=changed;watch.Created+=changed;watch.Renamed+=(a,b)=>changed(a,b);
     watch.EnableRaisingEvents=true;Send("dir"+d.SelectedPath);
     var files=Directory.EnumerateFiles(d.SelectedPath,"progress.sav",SearchOption.AllDirectories).OrderByDescending(File.GetLastWriteTimeUtc).ToArray();
     if(files.Length>0)await LoadSave(files[0]);
    }
   }
   if(s.StartsWith("ftp:")){
    Uri u=new Uri(s);IPAddress ip;
    if(!IPAddress.TryParse(u.Host,out ip)||!u.AbsolutePath.EndsWith("/progress.sav")||u.UserInfo!="")throw new Exception("ftp://192.168.1.10:5000/…/progress.sav");
    var a=ip.GetAddressBytes();
    if(a.Length!=4||!(a[0]==10||a[0]==192&&a[1]==168||a[0]==172&&a[1]>=16&&a[1]<=31))throw new Exception("LAN only");
    var req=(FtpWebRequest)WebRequest.Create(u);req.KeepAlive=false;req.Timeout=15000;
    using(var res=await req.GetResponseAsync())using(var stream=res.GetResponseStream())using(var buf=new MemoryStream()){
     byte[] block=new byte[65536];int n;
     while((n=await stream.ReadAsync(block,0,block.Length))>0){buf.Write(block,0,n);if(buf.Length>32000000)throw new InvalidDataException();}
     Send("sav0|"+Convert.ToBase64String(buf.ToArray()));
    }
   }
   if(test&&s.StartsWith("error"))Error(s);
   if(mtpTest&&s.StartsWith("report")){File.WriteAllText(root+"Test/mtp-result.json",s.Substring(6));Close();}
   if(test&&s=="passed"){
    await Task.Delay(500);
    using(var f=File.Create(data+"test.png"))await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
    Close();
   }
  }catch(Exception ex){Error(ex.Message);}
 }
}

