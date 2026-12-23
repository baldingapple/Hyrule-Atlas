const icons={
 compass:['Компас|Compass','M12 2a10 10 0 1 1-.01 0M16 7l-2 7-6 3 2-7zM10 10l4 4'],
 sword:['Меч|Sword','M9 17 20 6l1-4-4 1L6 14m-2-2 8 8M8 16l-5 5m-1-2 3 3'],
 shield:['Щит|Shield','M12 2 3 6l1 7q1 5 8 9 7-4 8-9l1-7zM12 6l4 6H8zM12 12v5'],
 bow:['Лук|Bow','M3 4Q20 4 20 21L3 4M3 21 21 3m-6 1 6-1-1 6M3 17l4 4'],
 leaf:['Лист|Leaf','M4 17Q0 5 21 3q0 20-16 15M2 22 17 7M9 15V9m0 6h6'],
 crystal:['Кристалл|Crystal','M12 1 4 7v10l8 6 8-6V7zM12 1 9 7v10l3 6 3-6V7zM4 7h16M4 17h16']
}
function avatarKey(key){return Object.hasOwn(icons,key)?key:'compass'}
function avatar(key){
 return '<svg class="avatar" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[avatarKey(key)][1]+'"/></svg>'
}
function landscape(){
 let forest=''
 for(let i=0;i<140;i++){
  const x=i*12,y=620+110*Math.sin(x/500)-x*.035-130*Math.exp(-((x-1500)**2)/85000)
  forest+='<use href="#fir" transform="translate('+x+' '+y+') scale('+(.25+Math.cos(i*21)**2*.9)+')"/>'
 }
 return `<svg id="valley" viewBox="0 0 1600 850" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#215365"/><stop offset=".54" stop-color="#ffce88"/><stop offset="1" stop-color="#758b7c"/></linearGradient>
 <radialGradient id="sun"><stop stop-color="#fff5bb"/><stop offset="1" stop-color="#ffc783" stop-opacity="0"/></radialGradient>
 <path id="fir" d="M0 0l-17 1 10-18-8 3 11-21-6 3L0-63l10 31-6-3 11 21-8-3L17 1z"/>
 <path id="spire" d="M-14 0v-75l-4-7h6l6-31 6-46 6 46 6 31h6l-4 7V0z"/>
 </defs>
 <path fill="url(#sky)" d="M0 0h1600v850H0z"/>
 <circle cx="390" cy="320" r="330" fill="url(#sun)"/><circle cx="390" cy="320" r="82" fill="#ffefbc"/>
 <path stroke="#ffe0a2" stroke-width="4" opacity=".58" d="M0 241h160l95 3h235M190 261h170m-13 100h310m438-100h390m-310 18h325"/>
 <path fill="#9a9080" d="M0 440 185 360 295 402 440 345 601 406 930 300 1100 383 1300 320 1440 400 1600 269V850H0"/>
 <path fill="#627976" d="M0 337 126 415 290 470 510 401 650 482 935 428 1030 473 1340 395 1430 415 1600 340V850H0"/>
 <g fill="#415e61"><path d="M0 542 245 510 336 450 435 427 502 452 584 522 782 565 1090 492 1600 386V850H0"/>
 <use href="#spire" transform="translate(403 448) scale(1.05)"/><use href="#spire" transform="translate(370 453) scale(.64)"/><use href="#spire" transform="translate(446 461) scale(.8)"/>
 <use href="#spire" transform="translate(341 467) scale(.35)"/><use href="#spire" transform="translate(482 468) scale(.44)"/>
 <path d="M357 450v-39h29v-38h26v26h43v61zM403 293v-28l30 8-29 5M1130 218l191-7-26 22-38 4-23 51-18-27-50-14zM1340 169h94l-25 16-33 10z"/>
 <use href="#fir" transform="translate(1240 216) scale(.8)"/><use href="#fir" transform="translate(1260 216) scale(.55)"/></g>
 <path fill="#769b92" d="M0 567Q650 540 1600 580V850H0"/>
 <path fill="#335955" d="M0 466Q160 520 230 530L580 620 0 650M1600 444 940 608 720 636 1600 615"/>
 <g fill="#122f32">${forest}<path d="M0 612Q530 780 1160 601L1500 443 1600 464V850H0"/></g>
 <path fill="#0b2228" d="M0 531 213 688 468 758 800 850H0M1600 368 1480 478 1340 710 950 850H1600"/>
 <path fill="#08171b" opacity=".34" d="M0 0h1600v850H0z"/></svg>`
}
let isNew=false
function welcome(step='language',draft={name:P.name,avatar:avatarKey(P.avatar)},edit=false){
 if(!$('#valley'))$('#map').parentElement.insertAdjacentHTML('beforeend',landscape())
 const lang=step==='language',offer=step==='offer'
 const title=lang?'Атлас Хайрула|Hyrule Atlas':offer?'Хотите оформить профиль?|Personalize your profile?':'Оформление профиля|Customize profile'
 const choices=Object.entries(icons).map(([id,[label]])=>'<button data-icon="'+id+'" aria-pressed="'+(draft.avatar===id)+'">'+avatar(id)+tr(label)+'</button>').join('')
 if(!dlg.open)dlg.showModal()
 dlg.oncancel=e=>{e.preventDefault();finish(false)}
 dlg.innerHTML='<div id="intro"><div class="seal">'+avatar(draft.avatar)+'</div><h2>'+tr(title)+'</h2>'+
 (lang?'<div class="languages"><button data-lang="ru" aria-pressed="'+!db.en+'">Русский</button><button data-lang="en" aria-pressed="'+db.en+'">English</button></div>':
 offer?'<p>'+esc(P.name)+' · '+tr(icons[draft.avatar][0])+'</p>':
 '<label>'+tr('Имя профиля · необязательно|Profile name · optional')+'<input maxlength="40" id="who" class="fill" value="'+esc(draft.name)+'" placeholder="01"></label><div class="badges">'+choices+'</div>')+
 '<button id="proceed" class="fill primary">'+tr(lang?'Продолжить|Continue':offer?'Оформить профиль|Customize profile':edit?'Сохранить|Save':'Далее|Next')+'</button>'+
 (!edit&&isNew?'<button id="existing" class="fill flat">'+tr('Импортировать профиль|Import profile')+'</button>':'')+
 '<button id="skipIntro" class="fill flat">'+tr(edit?'Отмена|Cancel':'Пропустить|Skip')+'</button></div>'
 function finish(apply){
  if(isNew)stableIds()
  if(apply){P.name=$('#who').value.trim()||'01';P.avatar=draft.avatar}
  else if(isNew)P.avatar='compass'
  doneIntro(edit)
 }
 $('#skipIntro').onclick=()=>finish(false)
 $('#proceed').onclick=()=>lang||offer?welcome('edit',draft,edit):finish(true)
 if($('#existing'))$('#existing').onclick=()=>post('import')
 for(const b of dlg.querySelectorAll('[data-lang]'))b.onclick=()=>{db.en=b.dataset.lang==='en';layout();welcome(step,draft)}
 for(const b of dlg.querySelectorAll('[data-icon]'))b.onclick=()=>{draft.name=$('#who').value;draft.avatar=b.dataset.icon;welcome(step,draft,edit)}
}
function doneIntro(edit){
 dlg.oncancel=null;dlg.close();$('#valley')?.remove()
 db.intro030=true;isNew=false;layout();post('put'+JSON.stringify(db))
 if(!edit&&(!mapAvailable||!records.length))center()
}
