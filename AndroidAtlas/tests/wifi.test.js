try{
  const check=(x,m)=>{if(!x)throw Error(m)}
  const click=k=>dlg.querySelector('[data-wifi="'+k+'"]').click()
  const requests=[]
  window.AtlasWifi={request:s=>requests.push(JSON.parse(s))}
  const current=()=>requests.at(-1)
  const send=data=>onAtlasWifi({id:current().id,...data})
  const tower=records.find(o=>o[1]==='tower')
  const encode=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
  function saveData(time){
    const bytes=new Uint8Array(96),v=new DataView(bytes.buffer),u=(n,x)=>v.setUint32(n,x,true)
    u(0,0x01020304);u(40,field('IsOpenCannon.'+tower[8]));u(44,1)
    u(48,0xe573f564);u(52,time);u(56,field('Step_'+quests[0][0]));u(60,field('Complete'))
    u(64,0xa3db7114);u(68,80)
    return encode(bytes)
  }
  const bytes=new Uint8Array(260+153600*4),v=new DataView(bytes.buffer)
  for(const [n,x] of [[0,0x01020304],[72,0x08e8c243],[244,256],[256,153600],[76,1],[260,72],[264,136]])v.setUint32(n,x,true)
  const trail=encode(bytes)
  P.notes.test='test';P.done.manual=true;P.time=10
  action('sync');click('start')
  let cmd
  window.AtlasPc={request:c=>cmd=c}
  const originalLanguage=db.en
  db.en=false;click('scan');check(cmd==='switchScan','RU scanner')
  db.en=true;click('scan');check(cmd==='switchScanEn','EN scanner')
  db.en=originalLanguage
  switchScanResult('ftp://192.168.1.2:5000/')
  check($('#wifiAddress').value==='192.168.1.2:5000','QR')
  for(const invalid of ['ftp://8.8.8.8','https://192.168.1.3','ftp://192.168.1.2:65536','abc',null])switchScanResult(invalid)
  check($('#wifiAddress').value==='192.168.1.2:5000'&&!requests.length,'invalid QR')
  click('connect')
  check(current().address==='192.168.1.2:5000'&&!current().user,'address')
  send({users:['<test>']});click(0)
  check(current().user==='<test>','user')
  send({slots:['a','b','c','d']})
  check(current().summary&&current().slot==='a','first')
  send({progress:saveData(12)});send({progress:saveData(42)})
  check($('#wifiList').firstChild.dataset.wifi==='1','sort')
  click(1);check(current().slot==='c','serial')
  send({error:'folder'});check(current().slot==='b'&&!current().summary,'priority')
  onAtlasWifi({id:1,error:'network'})
  send({progress:saveData(1)});check(!dlg.querySelector('[data-wifi=apply]'),'old')
  click('back');send({slots:['b']});send({error:'network'});click(0)
  send({progress:saveData(42),trail});check(!P.done[tower[0]],'preview')
  click('back');check(!P.done[tower[0]],'cancel')
  send({slots:['b']});send({progress:saveData(42)});click(0);send({progress:saveData(42),trail})
  click('apply')
  check(P.done[tower[0]]&&P.done['q'+quests[0][0]]&&P.notes.test==='test'&&P.done.manual&&P.time===42,'merged')
  check(new Set(requests.map(r=>r.id)).size===requests.length,'ids')
  check(JSON.parse(localStorage.atlas).profiles[db.index].switchData.trail===trail,'trail')
  paint();action('sync');click('trail');check(!P.switchData.show,'toggle')
  const before=P
  pcResult('profile',JSON.stringify({v:1,id:db.remote.id,source:db.remote.source,profile:fresh('PC')}))
  check(P!==before&&P.done[tower[0]]&&P.time===42,'resync')
  action('sync');click('start');click('connect');dlg.close();send({users:['late']});check(!dlg.open,'late reply')
  document.body.dataset.result+=' WIFI_OK'
}catch(e){document.body.dataset.result='FAIL WIFI '+e.message+' '+e.stack.split('\n')[1]}
