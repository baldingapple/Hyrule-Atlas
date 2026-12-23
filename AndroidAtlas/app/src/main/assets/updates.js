'use strict'
const api=window.AtlasUpdates,pc=window.AtlasPc,$=s=>document.querySelector(s)
const L=profileStore.tr
function translateStatus(value) {
  if(!profileStore.english()||!value)return value
  const messages={
    'Всё установлено':'Everything is installed',
    'Приостановлено':'Paused','Проверка файла…':'Verifying file…','Компонент удалён.':'Component removed.',
    'Восстановлена предыдущая версия.':'Previous version restored.',
    'Данные проверены и установлены.':'Data verified and installed.',
    'Подпись манифеста проверена.':'Manifest signature verified.',
    'Подпись не подтверждена':'Invalid signature','Контрольная сумма не совпала':'Checksum mismatch',
    'Обновлений для установленных компонентов нет.':'Installed components are up to date.',
    'Есть обновления. Откройте центр обновлений.':'Updates available. Open Update center.',
    'Автопроверка недоступна. Локальные данные сохранены.':'Automatic check unavailable. Local data is unchanged.',
    'Сеть с ограниченным трафиком. Проверьте обновления вручную.':'Metered network. Check manually.',
    'APK проверен. Нажмите «Установить».':'APK verified. Tap Install.',
    'Недостаточно места':'Insufficient storage',
    'Загрузка прервалась. Нажмите «Продолжить».':'Download interrupted. Tap Resume.',
    'Проверка…':'Checking…','Подключение…':'Connecting…'
  }
  return messages[value]||(/[А-Яа-я]/.test(value)?'Could not complete the request. Check the source and connection.':value)
}

let source='github',last='',pairing=false
const size=n=>n>=1048576?(n/1048576).toFixed(1)+L(' МиБ',' MiB'):Math.ceil(n/1024)+L(' КиБ',' KiB')
const button=(label,action,id='manifest',style='')=>'<button class="'+style+'" data-action="'+action+'" data-id="'+id+'">'+label+'</button>'
function refreshUpdates(){
  const names={map:L('HD-карта','HD map'),objects:L('Объекты и задания','Objects and quests'),guides:L('Гайды','Guides'),android:L('Приложение','App')}
  $('#center h1').textContent=L('Центр обновлений','Update center')
  $('#center small').textContent=L('АТЛАС ХАЙРУЛА','HYRULE ATLAS')
  $('#back').textContent=L('К карте','Open map')
  $('#intro').textContent=L('Выберите нужные файлы. Установленные компоненты доступны без сети. Профиль хранится отдельно.','Choose the files you need. Installed components work offline. Your profile is stored separately.')
  $('[data-source=local]').textContent=L('Файлы','Files')
  $('[data-source=pc]').textContent=L('С ПК','From PC')
  $('#pause').textContent=L('Пауза','Pause')
  const state=JSON.parse(api.info()), busy=state.busy||pairing
  const {installed,catalog,partial,received,total}=state
  $('#back').hidden=!state.ready
  $('#status').textContent=pairing?'Подключение…':(state.message || state.notice || (busy?'Проверка…':''))
  document.getElementById("status").textContent=translateStatus(document.getElementById("status").textContent)
  const progress=$('progress')
  progress.hidden=!busy||!total
  $('#pause').hidden=progress.hidden||received===total
  if(!progress.hidden){
    progress.max=total;progress.value=received
    if(received<total)$('#status').textContent=size(received)+L(' из ',' of ')+size(total)+' · '+Math.floor(100*received/total)+'%'
  }
  if(state.component)$('#status').textContent=state.step+'/'+state.count+' · '+names[state.component]+' · '+$('#status').textContent
  const canImport=localStorage.getItem('pc-import-requested')==='1'
  const key=JSON.stringify([canImport,profileStore.english(),source,pc.paired(),installed,catalog,busy,state.pending,busy?null:partial])
  if(key===last)return
  last=key
  for(const b of document.querySelectorAll('[data-source]'))b.setAttribute('aria-pressed',String(b.dataset.source===source))
  const local=source==='local', lan=source==='pc'
  $('#help').textContent=local?L('Для новой версии выберите подписанный manifest.json, затем каждый нужный файл. Для исходной версии манифест уже встроен.','For new versions, select the signed manifest.json first, then each file. The initial manifest is bundled.'):
    lan?L('Включите передачу на ПК в той же сети. Привязка не загружает профиль. Обновление APK доступно через GitHub и из файла.','Enable sharing on a PC on the same network. Pairing does not load a profile. Obtain APK updates from GitHub or a file.'):
    L('Проверка получает только список версий. Выберите отдельные файлы или скачайте все ресурсы сразу.','Checking only retrieves the version list. Choose individual files or download all resources.')
  const pending=state.pending??['map','objects','guides'].filter(id=>catalog[id]&&catalog[id].sha256!==installed[id]?.sha256)
  const remaining=pending.reduce((n,id)=>n+Math.max(0,catalog[id].size-(partial[id]||0)),0)
  const unpaired=lan&&!pc.paired()
  $('#batch').hidden=local
  $('#batch button').textContent=L('Скачать всё','Download all')
  $('#summary').textContent=!pending.length?L('Всё установлено','Everything is installed'):
    unpaired?L('Сначала привяжите ПК','Pair your PC first'):
    L('Ресурсов для загрузки • ','Resources to download • ')+pending.length+' · '+size(remaining)
  $('#commands').innerHTML=local?button(L('Выбрать manifest.json','Select manifest.json'),'import'):
    lan&&!pc.paired()?button(L('Привязать ПК по QR','Pair via QR'),'scan')+button(L('QR из изображения','QR image'),'image'):
    button(L('Проверить обновления','Check for updates'),'check')+(lan?button(L('Сменить ПК','Change PC'),'scan'):'')
  if(lan&&pc.paired()&&canImport)
    $('#commands').insertAdjacentHTML('beforeend',button(L('Загрузить профиль','Import profile'),'fetch','manifest','primary'))
  $('#components').innerHTML=Object.entries(names).map(([id,title])=>{
    const spec=catalog[id], current=installed[id], app=id==='android'
    const ready=app?state.version:current?.version
    const saved=spec && spec.sha256===current?.sha256
    const allow=spec && !(app&&lan) && (!app||spec.version!==state.version)
    let actions=''
    if(allow && (!saved||!app) && (!lan||pc.paired()))
      actions+=button(local?L('Выбрать файл','Select file'):partial[id]?L('Продолжить','Resume'):saved?L('Восстановить','Restore'):current?L('Обновить','Update'):L('Скачать','Download'),local?'import':'download',id,'primary')
    if(current&&app)actions+=button(L('Установить APK','Install APK'),'install',id)
    if(installed[id+'.prev']&&!app)actions+=button(L('Вернуть ','Restore ')+installed[id+'.prev'].version,'rollback',id)
    if(current||partial[id])actions+=button(app?L('Удалить APK','Remove APK'):L('Удалить','Remove'),'remove',id,'remove')
    return '<article><div class="line"><h2>'+title+'</h2><span>'+(spec?size(spec.size):'')+'</span></div><p>'+
      (ready?L('Установлено ','Installed ')+ready+(current&&!app?' · '+size(current.size):''):L('Не установлено','Not installed'))+
      (spec?L(' · В каталоге ',' · Available ')+spec.version+'<br>'+spec.file:'')+
      (partial[id]?L('<br>Загружено ','<br>Downloaded ')+size(partial[id]):'')+'</p><div class="buttons">'+actions+'</div></article>'
  }).join('')
  for(const b of document.querySelectorAll('[data-action],#back,[data-source]')) b.disabled=busy
  $('#batch button').disabled=busy||unpaired||!pending.length
}
window.pcResult=(kind,text)=>{
  pairing=false;refreshUpdates()
  if(kind==='profile'){
    try{
      const {id,source,p}=parseProfileSnapshot(text)
      const db=JSON.parse(localStorage.atlas)
      if(db.remote || localStorage.getItem('pc-import-requested')!=='1')throw Error('profile')
      const target=db.profiles[db.index]
      for(const field of ['done','fav','notes','custom','pins','route','presets','opened','time','date'])
        if(p[field]!=null)target[field]=p[field]
      if(!target.localStyle){target.name=p.name;target.avatar=avatarKey(p.avatar)}
      db.remote={id,source,at:Date.now()}
      localStorage.setItem('atlas',JSON.stringify(db))
      localStorage.removeItem('pc-import-requested')
      refreshUpdates()
      $('#status').textContent=L('Профиль загружен. Выберите ресурсы.','Profile imported. Choose resources.')
    }catch{ $('#status').textContent=L('Не удалось импортировать профиль.','Could not import profile.') }
    return
  }
  $('#status').textContent=kind==='paired'?L('ПК привязан. Теперь проверьте версии.','PC paired. Check for updates now.'):text
}
$('#back').onclick=()=>api.screen(false)
$('#pause').onclick=()=>api.pause()
document.addEventListener('click',e=>{
  const {source:s,action,id}=e.target.dataset
  if(e.target.disabled||pairing||JSON.parse(api.info()).busy)return
  if(s){source=s;refreshUpdates();return}
  if(!action)return
  if(action==='scan'||action==='image'||action==='fetch'){pairing=true;refreshUpdates();pc.request(action);return}
  const state=JSON.parse(api.info())
  const spec=state.catalog[id]
  const warning=api.metered()?L('Возможен расход мобильного трафика. ','Mobile data charges may apply. '):''
  if(action==='all'&&warning&&!confirm(warning+L('Скачать все недостающие и обновлённые ресурсы?','Download all missing and updated resources?')))return
  if(action==='check'&&warning&&!confirm(warning+L('Проверить версии?','Check versions?')))return
  if(action==='download'&&!confirm(warning+L('Скачать ','Download ')+spec.file+' ('+size(spec.size)+')?'))return
  if(action==='remove'&&!confirm(L('Удалить компонент, резервную копию и недокачанный файл? Профиль сохранится.','Remove the component, backup and partial file? Your profile will be kept.')))return
  if(action==='rollback'&&!confirm(L('Вернуться к предыдущей версии компонента?','Restore the previous version?')))return
  api.command(action,id,source)
})
refreshUpdates()



