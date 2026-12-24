window.switchWifi=(()=>{
  let address=localStorage.getItem('switchWifi')||'', user='', serial=0, active=null, waiting=null
  const button=(key,title,style='fill')=>'<button type="button" class="'+style+'" data-wifi="'+key+'">'+title+'</button>'
  const bindClick=(key,fn)=>dlg.querySelector('[data-wifi="'+key+'"]').onclick=fn
  function page(html,back=sync){
    waiting=null
    show('<section id="wifiPane"><h2>Switch · Wi-Fi</h2>'+html+'<hr>'+button('back',tr('Назад|Back'),'flat')+'</section>')
    bindClick('back',back)
    dlg.scrollTop=0
    return $('#wifiPane')
  }
  const live=p=>dlg.open&&p.isConnected
  function controls(disabled){
    return button('start',tr('Со Switch по Wi-Fi|From Switch over Wi-Fi'),'primary fill').replace('<button',disabled?'<button disabled':'<button')+
      (P.switchData?.trail?button('trail',tr(P.switchData.show?'Скрыть путь героя|Hide Hero Path':'Показать путь героя|Show Hero Path')):'')
  }
  function bind(){
    bindClick('start',()=>form())
    if(P.switchData?.trail)bindClick('trail',()=>{
      hero.toggle();dlg.close()
    })
  }
  const errors={
    network:'Проверьте адрес, сеть и FTP-сервер DBI.|Check the address, network and DBI FTP server.',
    folder:'В DBI выберите раздел «Сохранения» и проверьте профиль игры.|Choose Saves in DBI and check the game profile.',
    address:'Проверьте IP-адрес и порт Switch.|Check the Switch IP address and port.',
    invalid:'Не удалось прочитать сохранение. Проверьте слот.|Could not read the save. Check the slot.',
    busy:'Switch занят. Повторите попытку.|Switch is busy. Try again.'
  }
  function form(error){
    if(!records.length)return page('<p>'+tr('Сначала установите объекты и задания в центре обновлений.|Install Objects and quests in the update center first.')+'</p>')
    page('<p>'+tr('Сохраните игру и закройте её. В DBI запустите FTP-сервер и выберите «Сохранения». Подключите телефон и Switch к одной доверенной сети Wi-Fi. FTP передаёт данные без шифрования.|Save and close the game. Start the DBI FTP server and select Saves. Connect your phone and Switch to the same trusted Wi-Fi network. FTP is unencrypted.')+'</p>'+
      (error?'<p role="alert">'+tr(errors[error]||errors.network)+'</p>':'')+
      button('scan',tr('Сканировать QR-код Switch|Scan Switch QR code'))+
      '<p id="scanStatus" role="status"></p>'+
      '<label for="wifiAddress">'+tr('Адрес Switch · порт по умолчанию 5000|Switch address · default port 5000')+'</label>'+
      '<input class="fill" id="wifiAddress" maxlength="64" autocomplete="off" spellcheck="false" placeholder="192.168.1.10:5000">'+
      button('connect',tr('Найти сохранения|Find saves'),'primary fill'))
    const input=$('#wifiAddress')
    input.value=address
    const connect=()=>{
      address=input.value.trim().replace(/^ftp:\/\//i,'').replace(/\/$/,'')
      if(!address)return form('address')
      loadUsers()
    }
    bindClick('scan',()=>window.AtlasPc.request(db.en?'switchScanEn':'switchScan'))
    window.switchScanResult=(text,failed)=>{
      if(!dlg.open||!input.isConnected)return
      const status=$('#scanStatus')
      if(failed){status.textContent=tr('Проверьте разрешение камеры или введите адрес вручную.|Check camera permission or enter the address manually.');return}
      if(text==null)return
      const match=/^(?:ftp:\/\/)?(\d{1,3}(?:\.\d{1,3}){3})(?::(\d{1,5}))?(?:\/[^\r\n]*)?$/i.exec(text.trim())
      const ip=match?.[1].split('.').map(Number),port=Number(match?.[2]||5000)
      if(!ip||ip.join('.')!==match[1]||ip.some(n=>n>255)||port<1||port>65535||
        !(ip[0]===10||ip[0]===192&&ip[1]===168||ip[0]===172&&ip[1]>=16&&ip[1]<=31)){
        status.textContent=tr('Нужен QR-код с локальным FTP-адресом DBI.|Scan a DBI QR code with a local FTP address.')
        return
      }
      input.value=address=match[1]+':'+port
      status.textContent=tr('Адрес получен. Нажмите «Найти сохранения».|Address scanned. Tap Find saves.')
    }
    bindClick('connect',connect)
    input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();connect()}}
  }
  // Serialize reads. A selection made during a summary supersedes the rest of the scan.
  function request(pane,user,slot,summary,reply){
    if(!live(pane))return
    if(active){waiting=()=>request(pane,user,slot,summary,reply);return}
    const id=++serial
    active={id,pane,reply,timer:setTimeout(()=>window.onAtlasWifi({id,error:'network'}),60000)}
    try{window.AtlasWifi.request(JSON.stringify({id,address,user,slot,summary}))}
    catch{window.onAtlasWifi({id,error:'network'})}
  }
  window.onAtlasWifi=data=>{
    if(!active||data?.id!==active.id)return
    const {timer,pane,reply}=active,next=waiting
    clearTimeout(timer);active=waiting=null
    if(next)return next()
    if(live(pane))reply(data)
  }
  const loadUsers=()=>load('')
  const loadSlots=()=>load(user)
  function load(who,slot=''){
    const pane=page('<progress></progress><p role="status">'+tr(slot?'Читаю прогресс и путь героя…|Reading progress and Hero Path…':'Ищу сохранения…|Finding saves…')+'</p>',slot?loadSlots:who?loadUsers:()=>form())
    request(pane,who,slot,false,data=>{
      if(data.error)return form(data.error)
      if(slot){
        try{preview(slot,data)}catch{form('invalid')}
        return
      }
      const names=who?data.slots:data.users
      if(!Array.isArray(names)||!names.length||names.some(n=>typeof n!=='string'||!n))return form('folder')
      try{localStorage.setItem('switchWifi',address)}catch{}
      choices(who,names)
    })
  }
  function decode(raw){
    const text=atob(raw),bytes=new Uint8Array(text.length)
    for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i)
    return bytes
  }
  function choices(who,names){
    const pane=page('<p>'+(who?esc(who)+' · '+tr('Выберите слот для предпросмотра|Choose a slot to preview'):tr('Выберите пользователя Switch|Choose Switch user'))+'</p><div id="wifiList">'+
      names.map((name,i)=>button(i,esc(name)+(who?'<small>'+tr('В очереди|Queued')+'</small>':''),'row')).join('')+'</div>',who?loadUsers:()=>form())
    const list=$('#wifiList')
    const rows=Array.from(list.children,(node,i)=>{
      const name=names[i]
      node.onclick=()=>{if(who)load(who,name);else{user=name;loadSlots()}}
      return {node,name,info:node.querySelector('small'),time:-1}
    })
    if(!who)return
    function sort(){
      if(!live(pane))return
      if(list.querySelector(':active'))return setTimeout(sort,120)
      rows.slice().sort((a,b)=>b.time-a.time).forEach(({node},i)=>{
        if(list.children[i]!==node)list.insertBefore(node,list.children[i])
      })
    }
    function scan(i){
      if(i>=rows.length||!live(pane))return
      const row=rows[i]
      row.info.textContent=tr('Читаю сохранение…|Reading save…')
      request(pane,who,row.name,true,data=>{
        try{
          const {time,found}=parseSave(decode(data.progress).buffer)
          const done=found.filter(id=>id.startsWith('q')).length
          row.time=time
          row.info.textContent=duration(time)+' · '+tr('Отметки|Markers')+' '+(found.length-done)+' · '+tr('Задания|Quests')+' '+done+' / '+quests.length
        }catch{row.info.textContent=tr('Сводка недоступна · нажмите для чтения|Summary unavailable · tap to read')}
        sort();scan(i+1)
      })
    }
    scan(0)
  }
  function merge(profile,data){
    for(const id of data.found)profile.done[id]=true
    profile.opened=[...new Set([...(profile.opened||[]),...data.opened])]
    profile.time=Math.max(data.time,profile.time||0)
  }
  function preview(slot,data){
    const s=parseSave(decode(data.progress).buffer)
    if(P.time&&s.time&&s.time<P.time)return page('<p role="alert">'+tr('Сохранение старше прогресса профиля. Выберите более новый слот.|This save is older than your profile. Choose a newer slot.')+'</p>',loadSlots)
    const delta=s.found.filter(id=>!P.done[id]),groups=new Map()
    for(const id of delta){
      const label=id.startsWith('q')?tr('Задания|Quests'):cat(byId.get(id)[1])
      groups.set(label,(groups.get(label)||0)+1)
    }
    let points=0
    if(data.trail)try{points=readTrail(decode(data.trail)).length}catch{}
    const pane=page('<p>'+esc(user)+' · '+esc(slot)+'</p><p>'+esc(P.name)+' · '+duration(s.time)+'</p><h3>'+tr('Новые отметки|New markers')+' · '+delta.length+'</h3>'+
      [...groups].map(([label,n])=>line(esc(label),'+'+n)).join('')+
      line(tr('Открытые святилища|Discovered shrines'),s.opened.length)+
      line(tr('Путь героя|Hero Path'),points?points+tr(' точек| points'):tr('Нет записи|No recording'))+
      (s.pos?line(tr('Позиция|Position'),s.pos.slice(0,2).join(', ')):'')+
      '<p>'+tr('Проверьте числа. Отметки добавятся только на телефоне. Ручные отметки и заметки сохранятся.|Review the counts. Marks will be added only on this phone. Manual marks and notes will be kept.')+'</p><p role="alert"></p>'+
      button('apply',tr('Применить|Apply'),'primary fill'),loadSlots)
    const original=P
    bindClick('apply',()=>{
      if(!live(pane)||P!==original)return
      const previous=P.switchData
      const patch={
        found:[...new Set([...(previous?.found||[]),...s.found])],
        opened:[...new Set([...(previous?.opened||[]),...s.opened])],
        pos:points?s.pos:previous?.pos,time:s.time||previous?.time||0,trail:points?data.trail:previous?.trail,show:points?true:!!previous?.show
      }
      const profile={...P,done:{...P.done},show:[...enabled],switchData:patch,
        log:[new Date().toLocaleString()+' · Switch +'+delta.length,...(P.log||[])].slice(0,80)}
      merge(profile,patch)
      if(s.pos){
        const [x,y,h]=s.pos
        Object.assign(profile,{x,y,l:h< -200?2:h>800?1:0})
      }
      const profiles=db.profiles.slice()
      profiles[db.index]=profile
      const next={...db,profiles}
      try{localStorage.setItem('atlas',JSON.stringify(next))}
      catch{pane.querySelector('[role=alert]').textContent=tr('Не удалось сохранить. Освободите место и повторите.|Could not save. Free up space and retry.');return}
      dlg.close();init(next)
      if(s.pos)focusPoint=s.pos
      draw();toast('Switch +'+delta.length)
    })
  }
  return {controls,bind,merge,decode}
})()
