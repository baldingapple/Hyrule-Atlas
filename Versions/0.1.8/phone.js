let phoneStatus, expireQr
function stableIds(){
 const ids=new Set()
 for(const p of db.profiles){
  if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(p.syncId)||ids.has(p.syncId))p.syncId=crypto.randomUUID()
  ids.add(p.syncId)
 }
}
function phoneCommand(a){
 if(a==='phone'){save();post('lan:status');return}
 if(a==='phoneStart'){
  const dest=$('#phoneIp').value,id=$('#phoneWho').value
  if(!dest||!id)return
  save();post('lan:start|'+dest+'|'+id)
  return
 }
 if(a==='phoneRevoke'&&!confirm(tr('Отозвать доступ телефона?|Revoke phone access?')))return
 post('lan:'+({phoneStop:'stop',phoneRevoke:'revoke',phoneQr:'qr'})[a])
}
function phoneReply(s){
 if(s==='lanPaired'){
  if(dlg.open&&$('#phoneWho'))post('lan:status')
  else toast(tr('Телефон подключён|Phone paired'))
  return
 }
 if(s.startsWith('lanFail')){show('<h2>Android</h2><p>'+esc(s.slice(7))+'</p>'+btn('phone',tr('Назад|Back')));return}
 const a=phoneStatus=JSON.parse(s.slice(8))
 clearInterval(expireQr)
 document.getElementById('sharing').hidden=!a.running
 const fixed=a.id||a.paired
 const choices=db.profiles.filter(p=>!fixed||p.syncId===fixed)
 let html='<h2>'+tr('Передача на Android|Share with Android')+'</h2><p>'+tr('Телефон сможет читать только выбранный профиль, включая заметки и историю пути. Оба устройства должны быть в одной доверенной сети.|The phone can read the selected profile, including notes and path history. Use the same trusted network.')+'</p>'
 html+=line(tr('Профиль|Profile'),'<select id="phoneWho" style="max-width:65%" '+(fixed?'disabled':'')+'>'+choices.map(p=>'<option value="'+esc(p.syncId)+'" '+(p===P?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select>')
 if(a.running){
  html+=line('<b>HTTPS · '+esc(a.address)+'</b>',btn('phoneStop',tr('Остановить|Stop')))
  if(a.qr){
   html+='<div id="qrCode" style="text-align:center"></div><p id="countdown" style="text-align:center"></p>'
  }else if(!a.paired)html+=btn('phoneQr',tr('Новый QR-код|New QR code'),'fill')
 }else if(!choices.length)html+='<p>'+tr('Привязанный профиль отсутствует. Отзови доступ для новой привязки.|Missing profile. Revoke access to pair again.')+'</p>'
 else if(a.addresses.length){
  html+=line('IPv4','<select id="phoneIp">'+a.addresses.map(ip=>'<option>'+esc(ip)+'</option>').join('')+'</select>')
  html+=btn('phoneStart',tr('Включить обмен|Start sharing'),'primary fill')
 }else html+='<p>'+tr('Не найден частный IPv4. Проверь подключение к сети.|No private IPv4. Check network settings.')+'</p>'+btn('phone',tr('Повторить|Retry'))
 if(a.paired)html+='<hr>'+line(tr('Телефон привязан|Phone paired'),btn('phoneRevoke',tr('Отозвать доступ|Revoke access')))
 html+='<hr><small>'+tr('Закрытие окна атласа останавливает обмен. Привязка действует до отзыва. Для смены профиля отзови доступ и останови обмен.|Closing the app stops sharing. Pairing persists until revoked. To switch profiles, revoke and stop.')+'</small>'
 show(html)
 if(a.qr){
  const q=qrcode(0,'M');q.addData(a.qr,'Byte');q.make()
  $('#qrCode').innerHTML=q.createSvgTag(4,16)
  const tick=()=>{
   if(!dlg.open||!$('#countdown')){clearInterval(expireQr);return}
   const sec=Math.ceil((a.until-Date.now())/1000)
   if(sec<=0){clearInterval(expireQr);$('#qrCode').innerHTML=btn('phoneQr',tr('Новый QR-код|New QR code'));$('#countdown').textContent=tr('Срок кода истёк|Code expired');return}
   $('#countdown').textContent=tr('Отсканируй код на телефоне · |Scan with your phone · ')+sec+tr(' с| s')
  }
  expireQr=setInterval(tick,500);tick()
 }
}
