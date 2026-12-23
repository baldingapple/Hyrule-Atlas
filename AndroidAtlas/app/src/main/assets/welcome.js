const profileStore=(()=>{
  const pane=document.getElementById('welcome'), center=document.getElementById('center')
  const existing=JSON.parse(localStorage.getItem('atlas')||'null')
  const current=existing?.profiles[existing.index]
  const edit=location.hash==='#edit'
  let stage=edit?'style':current?'offer':'language'
  let en=existing ? !!existing.en : !/^ru(-|$)/i.test(navigator.language)
  let name=current?.name||'',icon=avatarKey(current?.avatar)
  const tr=(ru,eng)=>en?eng:ru
  const labels={compass:['Компас','Compass'],sword:['Меч','Sword'],shield:['Щит','Shield'],bow:['Лук','Bow'],leaf:['Лист','Leaf'],crystal:['Кристалл','Crystal']}
  function fresh(){
    return {v:1,en,t:0,font:14,size:15,alpha:100,labels:true,cluster:true,borders:false,index:0,
      profiles:[{name:'01',avatar:'compass',done:{},fav:{},notes:{},pins:[],custom:[],show:['shrine','tower','root','town','stable','pin'],mode:0,log:[],presets:[],x:-250,y:200,z:.165,l:0,route:[]}]}
  }
  function finish(style,fromPc=false){
    const db=existing||fresh()
    if(style){
      const p=db.profiles[db.index]
      p.name=name.trim()||current?.name||'01'
      p.avatar=icon
      p.localStyle=true
    }
    if(style||!existing)localStorage.setItem('atlas',JSON.stringify(db))
    localStorage.setItem('intro-v3','1')
    if(edit&&JSON.parse(AtlasUpdates.info()).ready){AtlasUpdates.screen(false);return}
    pane.hidden=true
    document.body.classList.remove('intro')
    if(current&&!edit&&JSON.parse(AtlasUpdates.info()).ready){AtlasUpdates.screen(false);return}
    center.hidden=false
    if(fromPc)localStorage.setItem('pc-import-requested','1')
    if(fromPc)document.querySelector('[data-source=pc]').click()
  }
  function draw(){
    const language=stage==='language',offer=stage==='offer'
    pane.hidden=false
    document.body.classList.add('intro')
    document.documentElement.lang=en?'en':'ru'
    const title=language?tr('Атлас Хайрула','Hyrule Atlas'):offer?tr('Хотите оформить профиль?','Personalize your profile?'):tr('Ваш профиль','Your profile')
    const button=(cmd,label,primary=false)=>'<button data-cmd="'+cmd+'" class="'+(primary?'primary':'quiet')+'">'+label+'</button>'
    pane.innerHTML='<div class="welcomeCard"><div class="seal">'+avatarSvg(icon)+'</div><h1>'+title+'</h1>'+
      (language?'<p>'+tr('Выберите язык','Choose your language')+'</p><div class="languages"><button data-cmd="ru" aria-pressed="'+!en+'">Русский</button><button data-cmd="en" aria-pressed="'+en+'">English</button></div>'+
      button('style',tr('Далее','Continue'),true)+button('import',tr('Импорт с ПК без ввода имени','Import from PC without entering a name')):
      offer?'<strong id="existingName"></strong><p>'+tr('Имя и значок видны только на этом устройстве. Прогресс и привязка сохранятся.','Your name and icon stay on this device. Progress and pairing are preserved.')+'</p>'+
      button('style',tr('Оформить профиль','Customize profile'),true)+button('skip',tr('Пропустить','Skip')):
      '<label>'+tr('Имя · необязательно','Name · optional')+'<input autocomplete="off" placeholder="01" id="name" maxlength="40"></label><div class="icons">'+Object.keys(labels).map(k=>
        '<button aria-label="'+tr(...labels[k])+'" aria-pressed="'+(k===icon)+'" data-icon="'+k+'">'+avatarSvg(k)+'</button>').join('')+
      '</div><p>'+tr(...labels[icon])+'</p>'+button('save',tr('Сохранить','Save'),true)+button('skip',edit?tr('Отмена','Cancel'):tr('Пропустить','Skip')))+'</div>'
    if(offer)document.getElementById('existingName').textContent=name
    if(stage==='style'){
      const input=document.getElementById('name')
      input.value=name
      input.oninput=()=>name=input.value
    }
  }
  pane.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    const cmd=b.dataset.cmd
    if(cmd==='save'||cmd==='skip'||cmd==='import')return finish(cmd==='save',cmd==='import')
    if(cmd==='ru'||cmd==='en')en=cmd==='en'
    if(cmd==='style')stage='style'
    if(b.dataset.icon)icon=b.dataset.icon
    draw()
    window.refreshUpdates?.()
  }
  if(edit||!current||!localStorage.getItem('intro-v3'))draw()
  else if(location.hash==='#start'&&JSON.parse(AtlasUpdates.info()).ready)AtlasUpdates.screen(false)
  else center.hidden=false
  return {tr,english:()=>en}
})()

