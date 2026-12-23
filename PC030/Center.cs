using System;
using System.IO;
using System.Net;
using System.Linq;
using System.Threading.Tasks;
using System.Windows.Forms;
partial class Atlas {
 Resources store;
 bool busy;
 System.Threading.CancellationTokenSource transfer;
 string currentKey;
 int currentStep,currentCount;
 async Task Probe(string code,string shot){
  var web=view.CoreWebView2;
  string result=await web.ExecuteScriptAsync("(()=>{"+code+"})()");
  if(result!="true")throw new Exception("Test "+shot+" failed "+result);
  await Task.Delay(350);
  if(shot!="")using(var file=File.Create(data+shot+".png"))await web.CapturePreviewAsync(Microsoft.Web.WebView2.Core.CoreWebView2CapturePreviewImageFormat.Png,file);
 }
 void DataFiles(){
  Send("upMap"+(store.Installed("map")==null?"0":"1"));
  Send("upObjects"+store.Text("objects"));
  Send("guides"+store.Text("guides"));
 }
 async Task Updates(string command){
  var args=command.Split(':');string op=args[1],k=args.Length>2?args[2]:"";
  if(op=="boot"){
   var cli=Environment.GetCommandLineArgs();
   if(cli.Length==3&&cli[1]=="--updated"&&System.Text.RegularExpressions.Regex.IsMatch(cli[2],@"^Update-[a-f0-9]{32}$"))File.WriteAllText(Path.Combine(data,cli[2],"ok"),"ok");
   if(test){
    await Task.Delay(500);
    if(!File.Exists(state)){
     await Probe("return !!$('#intro')&&db.en===!/^ru(-|$)/i.test(navigator.language)","first");
     await Probe("$('[data-lang=en]').click();return $('#proceed').innerText==='Continue'","english");
     await Probe("$('[data-lang=ru]').click();return $('#proceed').innerText==='Продолжить'","welcome");
     await Probe("$('#proceed').click();$('#who').value='Линк';$('[data-icon=shield]').click();return $('#who').value==='Линк'&&dlg.querySelectorAll('[data-icon]').length===6","profile");
     await Probe("$('#skipIntro').click();return db.intro030&&P.name==='01'&&P.avatar==='compass'&&!$('#valley')","skip");
    }else{
     await Probe("return db.intro030&&!$('#valley')","restart");
    }
    await Probe("if(dlg.open)dlg.close();center();return !!$('#updateCenter')","center");
    await Probe("window.savedComponents=components;db.en=true;center();return $('#downloadAll').innerText==='Download all'&&!$('#downloadAll').disabled","englishAll");
    await Probe("db.en=false;pendingUpdate='all';center();resourceMessage('upProgress'+JSON.stringify({key:'map',step:1,count:3,n:50,total:100,phase:'transfer'}));return $('#upBar').value===50&&$('#downloadAll').disabled&&!!$('[data-resource=cancel]')&&!document.querySelector('#updateCenter section button:enabled')","progress");
    await Probe("pendingUpdate='';components=components.map(c=>({...c,version:c.available||c.version,newer:c.key==='windows'}));center();return $('#downloadAll').disabled&&$('#updateCenter').innerText.includes('Всё установлено')","installed");
    await Probe("components=window.savedComponents;center();return !$('#downloadAll').disabled","available");
    await Probe("dlg.close();if(records.length){action('fit');return !!guides['0xadb1f1e4ece6556f']&&quests.length===253}return true","");
    await Task.Delay(1100);
    await Probe("return true","offline");
    await Probe("const d=defaults();d.profiles.push(fresh('Игрок'));d.index=1;d.en=false;init(d);stableIds();P.avatar='leaf';P.done.abc=true;window.prev=JSON.stringify(db.profiles);startResourcesForTest();return $('#intro').innerText.includes('Игрок')".Replace("startResourcesForTest()","welcome('offer')"),"upgrade");
    await Probe("$('#skipIntro').click();return db.intro030&&JSON.stringify(db.profiles)===window.prev&&db.index===1&&!db.en",""); 
    await Probe("dlg.close();action('decorate');$('#who').value='Test';$('[data-icon=bow]').click();$('#proceed').click();return P.name==='Test'&&P.avatar==='bow'&&P.done.abc&&avatarKey('unknown')==='compass'","");
    Send("upTest");return;
   }
   string startup="checked";
   try{await Task.Run(()=>store.Refresh());}catch{startup="offline";}
   if(!busy&&!IsDisposed){Send("upStatus"+store.Status());Send("upDone"+startup);}
   return;
  }
  if(op=="cancel"){if(transfer!=null)transfer.Cancel();return;}
  if(busy)return;
  bool all=op=="all";
  bool check=op=="check"||op=="startup";
  if(!all&&!check&&!Catalog.Names.Contains(k))return;
  busy=true;
  transfer=new System.Threading.CancellationTokenSource();
  currentKey=k;currentStep=currentCount=1;
  string status="ok";
  try{
   if(check){await Task.Run(()=>store.Refresh());status="checked";}
   else{
    string source=null;
    if(op=="import"){
     using(var dialog=new OpenFileDialog{Filter="Atlas|"+Catalog.Files[Array.IndexOf(Catalog.Names,k)]}){
      if(dialog.ShowDialog(this)!=DialogResult.OK){status="cancel";return;}
      source=dialog.FileName;
     }
    }
    await Task.Run(()=>{
     if(all)store.DownloadAll(transfer.Token,(key,step,count)=>{currentKey=key;currentStep=step;currentCount=count;});
     else if(op=="delete")store.Remove(k);
     else if(op=="undo")store.Undo(k);
     else if(op=="download"||op=="import"){
      string zip=store.Install(k,source,transfer.Token);
      if(k=="windows")global::Update.Start(zip,store.remote.components[k],root);
     }else throw new InvalidOperationException();
    });
    if(k=="windows"){Close();return;}
    if(!all)DataFiles();
   }
  }catch(Exception ex){var webError=ex as WebException;
   var response=webError==null?null:webError.Response as HttpWebResponse;
   status=transfer.IsCancellationRequested?"cancelled":check?"offline":response!=null&&response.StatusCode==HttpStatusCode.NotFound?"missing":webError!=null&&webError.Status==WebExceptionStatus.ProtocolError?"server":webError!=null||ex is System.IO.EndOfStreamException?"network":"invalid";
   if(response!=null)response.Dispose();}
  finally{
   transfer.Dispose();transfer=null;
   busy=false;
   if(all&&!IsDisposed)DataFiles();
   if(!IsDisposed){Send("upStatus"+store.Status());Send("upDone"+status);}
  }
 }
}
