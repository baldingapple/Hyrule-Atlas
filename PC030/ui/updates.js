let records=[],zones=[],tracks=[],quests=[],mapAvailable=false,components=[],pendingUpdate='',upNote='',upPercent=0
const titles={map:'Карта HD|HD map',objects:'Объекты и задания|Objects and quests',guides:'Гайды|Guides',windows:'Приложение Windows|Windows app'}
const sizes=n=>n>=1048576?(n/1048576).toFixed(1)+' '+tr('МБ|MB'):Math.ceil(n/1024)+' '+tr('КБ|KB')
function center(){
 const queue=components.filter(c=>['map','objects','guides'].includes(c.key)&&c.newer)
 const downloading=pendingUpdate==='all'||pendingUpdate.startsWith('download:')
 const summary=queue.length?queue.length+' · '+sizes(queue.reduce((total,c)=>total+c.bytes,0)):tr('Всё установлено|Everything is installed')
 const top='<div class="bulk"><button id="downloadAll" data-resource="all" class="primary" '+(pendingUpdate||!queue.length?'disabled':'')+'>'+tr('Скачать всё|Download all')+'</button><small>'+summary+'</small></div>'+
 '<div class="line"><small id="upNote" role="status">'+tr(upNote)+'</small>'+(downloading?'<button data-resource="cancel">'+tr('Отменить|Cancel')+'</button>':'')+'</div><progress id="upBar" '+(downloading?'':'hidden')+' max="100" value="'+upPercent+'"></progress>'
 const row=({key:k,version:v,size,available:a,bytes,newer,undo})=>{
  const button=(op,title,style='')=>'<button class="'+style+'" data-resource="'+op+':'+k+'" '+(pendingUpdate?'disabled':'')+'>'+tr(title)+'</button>'
  const actions=(a&&(newer||k!=='windows'&&a===v)?button('download',v?newer?'Обновить|Update':'Восстановить|Repair':'Скачать|Download','primary'):'')+
   button('import','Из файла|Import')+(undo?button('undo','Откатить|Roll back'):'')+(v&&k!=='windows'?button('delete','Удалить|Remove','remove'):'')
  return '<section><div class="line"><strong>'+tr(titles[k])+'</strong><small>'+(v?esc(v)+(size?' · '+sizes(size):''):tr('Не установлено|Not installed'))+'</small></div>'+
   (newer?'<small>'+tr('Доступно|Available')+' '+esc(a)+' · '+sizes(bytes)+'</small>':'')+'<div class="ops">'+actions+'</div></section>'
 }
 let box=dlg.querySelector('#updateCenter')
 if(!box||!dlg.open){show('<div id="updateCenter"></div>');box=$('#updateCenter')}
 box.innerHTML='<h2>'+tr('Центр обновлений|Update center')+'</h2><p>'+tr('Выберите компоненты. Для импорта положите подписанный manifest.json рядом с файлами.|Choose components. For import, keep the signed manifest.json alongside the files.')+'</p>'+
 top+components.map(row).join('')+'<div class="line"><button data-resource="check" '+(pendingUpdate?'disabled':'')+'>'+tr('Проверить обновления|Check for updates')+'</button></div>'
 box.onclick=e=>{
  const command=e.target.closest('[data-resource]')?.dataset.resource
  if(command==='cancel'&&pendingUpdate){e.target.disabled=true;post('up:cancel');return}
  if(!command||pendingUpdate||command==='all'&&!queue.length)return
  const [op,k]=command.split(':')
  if(k==='windows'&&!confirm(tr('Установить обновление и перезапустить Атлас? Содержимое Data сохранится.|Install and restart Atlas? Data will be kept.')))return
  if(op==='delete'&&!confirm(tr('Удалить компонент и его резервные копии? Профили сохранятся.|Remove this component and its backups? Profiles will be kept.')))return
  if(op==='undo'&&!confirm(tr('Вернуться к предыдущей версии?|Restore the previous version?')))return
  pendingUpdate=command;upNote='Подготовка…|Preparing…';upPercent=0;center();post('up:'+command)
 }
}
function resourceMessage(s){
 if(s.startsWith('upMap')){mapAvailable=s.endsWith('1');terrain.reset();return true}
 if(s.startsWith('upObjects')){({records=[],tracks=[],quests=[],zones=[]}=JSON.parse(s.slice(9)));return true}
 if(s.startsWith('upStatus')){components=JSON.parse(s.slice(8));return true}
 if(s==='upTest'){post('passed');return true}
 if(s.startsWith('upProgress')){
  const {phase,n,total,key,step,count}=JSON.parse(s.slice(10))
  upPercent=Math.floor(100*n/total)
  upNote=(pendingUpdate==='all'?step+' / '+count+' · '+tr(titles[key])+' · ':'')+(phase==='verify'?'Проверка…|Verifying…':upPercent+'% · '+sizes(n)+' / '+sizes(total))
  if($('#upBar')){$('#upBar').value=upPercent;$('#upNote').textContent=tr(upNote)}
  return true
 }
 if(!s.startsWith('upDone'))return false
 let result=s.slice(6),available=components.some(c=>c.newer)
 const wasAll=pendingUpdate==='all'
 pendingUpdate=''
 upNote=({cancelled:'Остановлено. Можно продолжить загрузку.|Stopped. You can resume downloading.',checked:available?'Доступны обновления|Updates available':'Установлены последние версии|Up to date',offline:'Нет доступа к манифесту. Доступен импорт.|Manifest unavailable. Import is available.',invalid:'Проверьте файл, подпись, версию и место на диске.|Check the file, signature, version and disk space.',missing:'Файл недоступен на GitHub (404). Выберите «Из файла».|File unavailable on GitHub (404). Select Import.',server:'Сервер отклонил запрос. Доступен импорт из файла.|Server rejected the request. Import is available.',network:'Загрузка прервана. Нажмите снова для докачки.|Download interrupted. Retry to resume.',ok:'Готово|Done',busy:'Идёт проверка|Checking'})[result]||''
 if(wasAll||result==='ok'){rebuild();layout()}
 if(dlg.open&&$('#updateCenter'))center()
 else if(result==='checked'&&available&&!$('#intro')||result==='ok'||result==='invalid'||['missing','server','network'].includes(result))toast(tr(upNote))
 return true
}
function startResources(){
 if(!db.intro030)welcome(isNew?"language":"offer")
 else if(!mapAvailable||!records.length)center()
 post('up:boot')
}
