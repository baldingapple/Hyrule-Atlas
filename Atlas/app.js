const $=s=>document.querySelector(s),cv=$('canvas'),ctx=cv.getContext('2d'),dlg=$('dialog'),host=window.chrome?.webview
const post=s=>host?host.postMessage(s):s.startsWith('put')&&localStorage.setItem('atlas',s.slice(3))
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';')
const categories={
 shrine:'Святилища|Shrines|◈|73f4da',tower:'Вышки|Skyview towers|♜|ffd88f',root:'Корни|Lightroots|✧|f8a168',tear:'Слёзы дракона|Dragon tears|◉|a3caff',well:'Колодцы|Wells|◎|9bbafc',cave:'Входы в пещеры|Cave entrances|▲|ffc79e',hole:'Проломы|Chasms|▼|ff8679',
 seed:'Короки|Koroks|♧|a4e685',pair:'Пары короков|Korok pairs|♧|e2fb98',sign:'Указатели|Signs|⚑|ffce77',frog:'Пещерные пипы|Bubbulfrogs|✦|96d8ff',sage:'Воля мудреца|Sage’s Wills|✪|c4b8ff',old:'Старые карты|Old maps|▤|fae2ad',
 chest:'Сундуки|Chests|▣|ffd374',armor:'Броня в сундуках|Armor chests|♢|f9afff',weapon:'Оружие в сундуках|Weapon chests|⚔|d2e0fa',gear:'Оружие|Weapons|†|a6c8ff',device:'Раздатчики|Dispensers|⚙|7af1d9',resource:'Материалы|Materials|✿|c4ec70',
 town:'Поселения|Towns|⌂|ffda91',stable:'Конюшни|Stables|♞|efb989',shop:'Магазины|Shops|♦|feaa87',place:'Местности|Locations|•|d2e4de',region:'Регионы|Regions|◇|f9d991',npc:'Персонажи|Characters|♟|c5ebde',
 boss:'Боссы|Bosses|☠|ff946c',lynel:'Левры|Lynels|♘|ffb788',enemy:'Противники|Enemies|⚔|ff9a97',animal:'Животные|Animals|♣|94cfb5',pin:'Мои метки|My pins|⚑|ffe791'}
const groups=['Исследование|Exploration','Коллекции|Collections','Предметы|Items','Хайрул|Hyrule','Обитатели|Creatures','Личное|Personal'],cuts=[0,7,13,19,25,29]
const dragonColors=['#ff815e','#ffdc5a','#75d2ff','#fff3db'],dragonNames=['Динраль|Dinraal','Фарош|Farosh','Нейдра|Naydra','Белый дракон|Light Dragon']
const levels=['Поверхность|Surface','Небо|Sky','Глубины|Depths'],backgrounds=['surface','sky','depths'].map(n=>{let i=new Image;i.src=n+'.jpg';return i})
let db,P,rows,byId,byCat,enabled,visible=[],hits=[],query='',tab='filter',tool='',selected='',path=[],undo=[],watched='',testing=false,frame=0,dpr=1,W,H,drag=null,timer,limit=90,fold={},pending,focusPoint
const tr=s=>s.split('|')[+db.en]||s.split('|')[0],cat=c=>categories[c]?tr(categories[c]):c.slice(1),sym=c=>(categories[c]||categories.pin).split('|')[2],color=c=>'#'+(categories[c]||categories.pin).split('|')[3]
const title=o=>o[1]=='seed'?tr('Корок|Korok')+' '+(/^[A-Z]/.test(o[6])?o[6]:''):o[1]=='pair'?tr('Воссоединить короков|Reunite friends'):o[1]=='tear'?tr('Слеза дракона|Dragon tear')+' '+o[7]:o[db.en?7:6]||o[7]||o[6]||cat(o[1])
function fresh(name){return {name,done:{},fav:{},notes:{},pins:[],custom:[],show:['shrine','tower','root','town','stable','pin'],mode:0,log:[],presets:[],x:-250,y:200,z:.165,l:0,route:[]}}
function defaults(){return {v:1,en:false,t:0,font:14,size:15,alpha:100,labels:true,cluster:true,borders:false,index:0,profiles:[fresh('01')]}}
function save(){P.show=[...enabled];post('put'+JSON.stringify(db))}
function toast(s){$('#toast').textContent=s;$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,3000)}
function rebuild(){
 rows=records.concat(P.pins);byId=new Map(rows.map(o=>[o[0],o]));byCat=Object.groupBy(rows,o=>o[1]);enabled=new Set(P.show)
}
function init(data){
 db=data;P=db.profiles[db.index];undo=[];selected='';path=[];tool='';focusPoint=null;query='';tab='filter';rebuild();layout()
}
const btn=(a,t,cl='',tip='')=>'<button class="'+cl+'" data-a="'+esc(a)+'" title="'+esc(tip)+'">'+t+'</button>'
const line=(a,b)=>'<div class="line"><span>'+a+'</span>'+b+'</div>'
const opt=(arr,v)=>arr.map((x,i)=>'<option value="'+i+'" '+(v==i?'selected':'')+'>'+esc(x)+'</option>').join('')
function layout(){
 document.body.className='t'+db.t;document.documentElement.lang=db.en?'en':'ru';document.body.style.setProperty('--size',db.font+'px')
 $('#head').innerHTML=btn('side','☰','flat','Tab')+'<svg class="logo" viewBox="0 0 40 44" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="20" cy="22" r="16"/><path d="M20 1L32 36 20 29 8 36Z M20 1V29 M0 22H10 M30 22H40"/></svg><div class="brand">'+tr('Атлас Хайрула|Hyrule Atlas')+'</div><input id="search" type="search" placeholder="'+tr('Поиск или X, Y, Z     ·     Ctrl+F|Search or X, Y, Z     ·     Ctrl+F')+'" value="'+esc(query)+'"><div class="grow"></div>'+btn('journal','▤ <span>'+tr('Задания|Quests')+'</span>','',tr('Задания|Quests'))+btn('stats','◫ <span>'+tr('Прогресс|Progress')+'</span>','',tr('Прогресс|Progress'))+btn('sync','⇅ <span>'+tr('Сверка|Sync')+'</span>','',tr('Сверка|Sync'))+btn('profiles','♙ '+esc(P.name.slice(0,12)))+btn('settings','⚙','',tr('Настройки|Settings'))
 $('#search').oninput=e=>{query=e.target.value.trim();limit=90;tab=query?'list':'filter';$('#side').hidden=false;refresh()}
 $('#layers').innerHTML=[1,0,2].map(i=>btn('layer:'+i,['◇ ','☁ ','▽ '][i]+tr(levels[i]),i==P.l?'on':'')).join('')
 $('#tools').innerHTML=[['plus','+','Приблизить|Zoom in'],['minus','−','Отдалить|Zoom out'],['fit','⌖','Весь мир|Fit world'],['ruler','↔','Линейка|Ruler'],['route','⌁','Маршрут|Route'],['mark','⚑','Поставить метку|Add pin'],['back','↶','Отменить отметку|Undo check'],['full','⛶','F11']].map(([a,i,t])=>btn(a,i,tool==a?'on':'',tr(t))).join('')
 $('#panel').hidden=true;selected='';refresh();resize()
}
function counts(v){return v.reduce((a,o)=>a+(P.done[o[0]]?1:0),0)}
const keys=()=>Object.keys(categories).concat(P.custom)
function matching(){
 const q=query.toLowerCase(),items=q?rows.filter(o=>[o[6],o[7],o[8],cat(o[1]),...(categories[o[1]]||'').split('|').slice(0,2)].join(' ').toLowerCase().includes(q)):tab=='fav'?rows.filter(o=>P.fav[o[0]]):rows.filter(o=>enabled.has(o[1]))
 visible=items.filter(o=>o[2]==P.l&&(P.mode==1?!P.done[o[0]]:P.mode==3?P.done[o[0]]:true))
 return items
}
function refresh(){
 let items=matching(),n=counts(rows),html='<div class="pad">'+line('<strong>'+tr('Отмечено|Marked')+'</strong>','<b>'+n+' / '+rows.length+'</b>')+'<progress max="'+rows.length+'" value="'+n+'"></progress><div class="line">'+['Фильтры|Filters','Список|List','☆|☆'].map((t,i)=>btn(['filter','list','fav'][i],tr(t),tab==['filter','list','fav'][i]?'on grow':'grow',i==2?tr('Избранное|Favorites'):'')).join('')+'</div>'
 if(tab=='filter'){
 html+='<select class="fill" id="mode">'+opt(['✓   С галочкой|✓   Checked','Скрыть найденные|Hide found','Полупрозрачные|Dim found','Только найденные|Found only'].map(tr),P.mode)+'</select></div><div class="scroll"><div class="line">'+btn('all',tr('Все|All'),'flat')+btn('none',tr('Скрыть все|None'),'flat')+btn('sets',tr('Наборы|Presets'),'flat')+'</div>'
 keys().forEach((c,i)=>{
 let g=cuts.findLastIndex(n=>n<=i)
 if(i==cuts[g])html+='<div class="line">'+btn('fold:'+g,(fold[g]?'▸ ':'▾ ')+tr(groups[g]),'flat group grow')+btn('group:'+g,'±','flat',tr('Вся группа|Toggle group'))+'</div>'
 if(!fold[g]){let v=byCat[c]||[],on=enabled.has(c);html+=btn('cat:'+c,'<span class="box">'+(on?'✓':'')+'</span><span class="sym" style="color:'+(db.t==3?'var(--gold)':color(c))+'">'+sym(c)+'</span><span class="grow">'+esc(cat(c))+'</span><small>'+counts(v)+' / '+v.length+'</small>','row'+(on?' sel':''))}
 })
 html+='<h3 class="group">'+tr('Маршруты драконов|Dragon paths')+'</h3>'+dragonNames.map((name,i)=>btn('dragon:'+i,'<span style="color:'+dragonColors[i]+'">━━</span> '+tr(name)+(P.dragons?.[i]?' ✓':''),'row'+(P.dragons?.[i]?' sel':''))).join('')
 html+=btn('custom',tr('＋ Своя категория|＋ Custom category'),'fill')
 }else{
 html+='</div><div class="scroll"><p>'+tr('На всех уровнях|All layers')+' · '+items.length+'</p>'
 if(coordsQuery())html+=btn('jump',tr('Перейти к координатам|Go to coordinates'),'primary fill')
 html+=items.slice(0,limit).map(o=>result(o)).join('')+(items.length>limit?btn('more',tr('Ещё|More'),'fill'):'')
 }
 let top=$('.scroll')?.scrollTop||0;$('#side').innerHTML=html+'</div>';$('.scroll').scrollTop=top
 if($('#mode'))$('#mode').onchange=e=>{P.mode=+e.target.value;save();refresh()}
 draw()
}
function result(o){return btn('goto:'+o[0],'<span class="sym">'+(P.done[o[0]]?'✓':sym(o[1]))+'</span><span>'+esc(title(o))+'<br><small>'+tr(levels[o[2]])+' · '+o.slice(3,5).join(', ')+'</small></span>','row')}
function coordsQuery(){let v=query.split(/[,; ]+/).map(Number);return v.length>=2&&v.length<=3&&v.every(Number.isFinite)&&Math.abs(v[0])<=6000&&Math.abs(v[1])<=5000?v:null}
function resize(){W=cv.clientWidth;H=cv.clientHeight;dpr=devicePixelRatio;cv.width=W*dpr;cv.height=H*dpr;draw()}
const X=x=>(x-P.x)*P.z+W/2,Y=y=>(P.y-y)*P.z+H/2,world=(x,y)=>[Math.round(P.x+(x-W/2)/P.z),Math.round(P.y-(y-H/2)/P.z)]
function zoom(n,x=W/2,y=H/2){let [a,b]=world(x,y);P.z=Math.max(Math.min(W/12000,H/10000)*.8,Math.min(n,6));P.x=a-(x-W/2)/P.z;P.y=b+(y-H/2)/P.z;draw()}
function draw(){if(!frame)frame=requestAnimationFrame(paint)}
function paint(){
 frame=0;let c=ctx,z=P.z,r=db.size
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H)
 let img=backgrounds[P.l];if(img.naturalWidth)c.drawImage(img,X(-6000),Y(5000),12000*z,10000*z)
 c.fillStyle=['#06242624','#10212d18','#160e2922'][P.l];c.fillRect(0,0,W,H)
 if(db.borders){c.strokeStyle='#ffda91cc';c.lineWidth=1.6;c.setLineDash([6,5]);for(let [,ring] of zones){c.beginPath();for(let [x,y] of ring)c.lineTo(X(x),Y(y));c.stroke()}c.setLineDash([])}
 c.textAlign='center';c.textBaseline='middle'
 for(let i=0;i<4;i++)if(P.dragons?.[i]){
 let pts=tracks.filter(t=>t[0]==i&&t[1]==P.l)
 if(!pts.length)continue
 if(i==2&&P.l==2)pts.unshift(pts.pop())
 c.beginPath();for(let [,,x,y] of pts)c.lineTo(X(x),Y(y));if(i==3)c.closePath()
 c.strokeStyle='#12212b';c.lineWidth=6;c.stroke();c.lineWidth=3;c.strokeStyle=dragonColors[i];c.setLineDash([12,5]);c.stroke();c.setLineDash([])
 for(let [,,x,y] of pts){c.beginPath();c.arc(X(x),Y(y),4,0,7);c.fillStyle=dragonColors[i];c.fill()}
 }
 if(db.labels){
 let busy=[]
 for(let o of [...byCat.region,...byCat.town,...(z>.46?byCat.place:[])]){
 if(o[2]!=P.l)continue
 let x=X(o[3]),y=Y(o[4])+26;if(x<0||x>W||y<0||y>H||busy.some(([a,b])=>Math.abs(a-x)<155&&Math.abs(b-y)<31))continue
 busy.push([x,y]);c.font=o[1]=='region'?'bold 18px Georgia':'italic bold 14px Georgia';c.lineWidth=3;c.strokeStyle='#102427ef';c.fillStyle='#ffefc2';c.strokeText(title(o),x,y);c.fillText(title(o),x,y)
 }}
 let bins=new Map,cell=2*r+8;hits=[]
 for(let o of visible){
 let x=X(o[3]),y=Y(o[4]);if(x<-r||y<-r||x>W+r||y>H+r)continue
 let key=db.cluster?Math.floor(x/cell)+','+Math.floor(y/cell):o[0]
 if(!bins.has(key))bins.set(key,{x,y,v:[]});bins.get(key).v.push(o)
 }
 for(let hit of bins.values()){
 let {x,y,v}=hit,o=v[0],a=o[1],many=v.length>1,done=P.done[o[0]],col=many?'#f8dfaa':color(a)
 hits.push(hit);c.globalAlpha=(done&&P.mode==2&&!many?.38:1)*db.alpha/100
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle='#10262c';c.fill();c.strokeStyle=col;c.lineWidth=1.7;c.stroke()
 c.fillStyle=col;c.font='bold '+(many?r*.86:r*1.22)+'px Segoe UI Symbol';c.fillText(many?v.length:done?'✓':sym(a),x,y,2*r-2)
 if(P.fav[o[0]]){c.fillStyle='#ffda70';c.fillText('★',x+r,y-r)}
 }
 c.globalAlpha=1
 let points=tool=='ruler'?path:P.route.filter(p=>p[2]==P.l),distance=0
 c.strokeStyle='#ffe296';c.lineWidth=3;c.beginPath();points.forEach(([x,y],i)=>{c.lineTo(X(x),Y(y));if(i)distance+=Math.hypot(x-points[i-1][0],y-points[i-1][1])});c.stroke()
 points.forEach(([x,y],i)=>{c.fillStyle='#ffe296';c.beginPath();c.arc(X(x),Y(y),10,0,7);c.fill();c.fillStyle='#14292e';c.font='bold 12px Segoe UI';c.fillText(i+1,X(x),Y(y))})
 let sel=byId.get(selected),target=sel?sel.slice(3,5):focusPoint
 if(target){c.beginPath();c.arc(X(target[0]),Y(target[1]),r+6,0,7);c.strokeStyle='white';c.stroke()}
 $('#measure').innerHTML=['ruler','route'].includes(tool)?tr('Нажимай на карту|Click the map')+' · '+Math.round(distance)+tr(' м | m ')+btn('pop','↶')+btn('clear',tr('Сброс|Clear'))+btn('finish','✓'):tool=='mark'?tr('Выбери точку на карте|Choose a point'):''
 statusAt(P.x,P.y)
}
function statusAt(x,y,z){$('#coords').textContent='X '+Math.round(x)+'   Y '+Math.round(y)+'   Z '+(z??'—')+'    ·    '+Math.round(P.z*200)+'%'}

function closePanel(){selected='';$('#panel').hidden=true;draw()}
function show(html){if(dlg.open)dlg.close();dlg.innerHTML='<div style="float:right;margin-left:10px">'+btn('close','×','flat')+'</div>'+html;dlg.showModal()}
function ask(label,fn,initial=''){show('<h2>'+esc(label)+'</h2><input class="fill" maxlength="240" id="answer"><hr>'+btn('ok','OK','primary fill'));let input=$('#answer');input.value=initial;input.focus();input.onkeydown=e=>{if(e.key=='Enter')$('[data-a=ok]').click()};$('[data-a=ok]').onclick=()=>{let value=input.value.trim();if(value){dlg.close();fn(value)}}}
function go(o){dlg.close();query='';tab='filter';if(P.mode==1&&P.done[o[0]]||P.mode==3&&!P.done[o[0]])P.mode=0;P.l=o[2];P.x=o[3];P.y=o[4];P.z=Math.max(P.z,.62);enabled.add(o[1]);save();layout();card(o)}
function card(o){
 let [id,c,l,x,y,z]=o;selected=id;let box=$('#panel'),pair=c=='root'?'shrine':c=='shrine'&&l==0?'root':null
 let link=pair&&byCat[pair].find(a=>(pair!="shrine"||a[2]==0)&&Math.hypot(a[3]-x,a[4]-y)<50)
 box.hidden=false
 box.innerHTML=line('<small>'+esc(cat(c))+' · '+tr(levels[l])+'</small>',btn('dismiss','×','flat'))+'<h2>'+esc(title(o))+'</h2>'+(!db.en&&o[7]&&o[7]!=title(o)?'<p>'+esc(o[7])+'</p>':'')+btn('copy','⧉  '+[x,y,z??'—'].join(',  '),'fill')+
 (c=='pair'?'<p>'+tr('Отнеси корока к другу у дымового сигнала. Награда — два семени.|Bring the Korok to the smoke signal for two seeds.')+'</p>':c=='seed'?'<p>'+tr('Осмотри местность вокруг метки. Точка указывает место появления корока.|Look around this point where the Korok appears.')+'</p>':'')+
 (link?'<div class="line">'+btn('goto:'+link[0],'↳ '+esc(title(link)),'fill')+'</div>':'')+
 (P.opened?.includes(id)&&!P.done[id]?'<p>'+tr('Открыто, ещё не пройдено|Discovered, not cleared')+'</p>':'')+
 '<hr><textarea id="note" placeholder="'+tr('Моя заметка|My note')+'">'+esc(P.notes[id])+'</textarea>'+line(btn('toggle',P.done[id]?tr('Снять отметку|Unmark'):tr('✓ Отметить|✓ Mark found'),'primary grow'),btn('star',P.fav[id]?'★':'☆'))+(id.startsWith('u')?btn('delete',tr('Удалить метку|Delete pin'),'fill'):'')
 $('#note').oninput=e=>{P.notes[id]=e.target.value;save()};draw()
}
function log(s){P.log.unshift(new Date().toLocaleString()+' · '+s);P.log.length=Math.min(80,P.log.length)}
function toggle(o){let id=o[0];undo.push(id);if(P.done[id])delete P.done[id];else P.done[id]=true;log((P.done[id]?'✓ ':'− ')+title(o));save();refresh();if(selected==id)card(o)}
function pin(x,y){
 show('<h2>'+tr('Новая метка|New pin')+'</h2><p>'+x+', '+y+'</p><input class="fill" maxlength="90" id="pin"><div class="line"><select id="category">'+opt(['pin',...P.custom].map(cat),0)+'</select>'+btn('putpin',tr('Добавить|Add'),'primary')+'</div>')
 $('#pin').focus();$('[data-a=putpin]').onclick=()=>{
 let n=$('#pin').value.trim(),c=['pin',...P.custom][$('#category').value];if(!n)return
 let o=['u'+Date.now(),c,P.l,x,y,null,n,n,'',0];P.pins.push(o);P.show=[...enabled,c];P.mode=0;tab='filter';query='';rebuild();tool='';save();layout();dlg.close();card(o)}
}
function settings(){
 show('<h2>'+tr('Настройки|Settings')+'</h2>'+line('Язык / Language','<select id="lang">'+opt(['Русский','English'],+db.en)+'</select>')+line(tr('Оформление|Theme'),'<select id="theme">'+opt(['Хайрул|Hyrule','Зонау|Zonai','Графит|Graphite','Пергамент|Parchment'].map(tr),db.t)+'</select>')+
 [['size','Радиус значков|Icon radius',9,24],['alpha','Непрозрачность|Opacity',30,100],['font','Текст|Text',12,18]].map(([k,t,min,max])=>line(tr(t),'<input type="range" id="'+k+'" min="'+min+'" max="'+max+'" value="'+db[k]+'">')).join('')+
 [['labels','Подписи|Labels'],['cluster','Группировка|Clustering'],['borders','Границы вышек|Tower boundaries']].map(([k,t])=>line(tr(t),'<input type="checkbox" id="'+k+'" '+(db[k]?'checked':'')+'>')).join('')+
 line(btn('pin',tr('Поверх окон ⇅|Always on top ⇅')),btn('help',tr('Управление|Controls')))+'<hr>'+btn('close','OK','primary fill'))
 dlg.onchange=e=>{let i=e.target;if(!['lang','theme','size','alpha','font','labels','cluster','borders'].includes(i.id))return
 if(i.id=='lang')db.en=!!+i.value;else db[i.id=='theme'?'t':i.id]=i.type=='checkbox'?i.checked:+i.value;save();layout();if(i.id=='lang')settings()}
}
function journal(){
 show('<h2>'+tr('Задания|Quests')+' · <span id="qcount"></span></h2><input class="fill" type="search" id="qfind" placeholder="'+tr('Поиск на двух языках|Search in both languages')+'"><div id="qrows"></div>')
 $('#qfind').oninput=listQuests;listQuests();$('#qfind').focus()
}
function listQuests(){
 let q=$('#qfind').value.toLowerCase()
 $('#qcount').textContent=quests.filter(([k])=>P.done['q'+k]).length+' / '+quests.length
 $('#qrows').innerHTML=quests.filter(row=>row.join(' ').toLowerCase().includes(q)).map(([k,r,e])=>btn('quest:'+k,(P.done['q'+k]?'✓ ':'○ ')+esc(db.en?e:r),'row'+(P.done['q'+k]?' sel':''))).join('')
}
function stats(){
 const report=(t,v)=>line(esc(t),'<b>'+counts(v)+' / '+v.length+'</b>')
 show('<h2>'+tr('Прогресс атласа|Atlas progress')+'</h2><p>'+tr('Считаются отметки, включая ресурсы. Процент игры рассчитывается отдельно.|Includes resource pins. In-game completion uses different criteria.')+'</p>'+
 report(tr('Все отметки|All markers'),rows)+line(tr('Семена короков|Korok seeds'),'<b>'+(counts(byCat.seed)+2*counts(byCat.pair))+' / 1000</b>')+
 levels.map((t,i)=>report(tr(t),rows.filter(o=>o[2]==i))).join('')+'<hr>'+keys().map(k=>report(cat(k),byCat[k]||[])).join('')+'<hr><h3>'+tr('Зоны вышек|Tower regions')+'</h3>'+byCat.tower.map(o=>report(title(o),rows.filter(v=>v[9]==o[9]))).join('')+'<hr><h3>'+tr('История|History')+'</h3>'+P.log.map(x=>'<p>'+esc(x)+'</p>').join(''))
}
function sync(){
 show('<h2>'+tr('Сверка со Switch|Switch sync')+'</h2><p>'+tr('Сохрани игру и закрой её. В DBI запусти MTP по USB. В разделе 7: Saves → Installed games → Zelda выбери пользователя и нужный слот. Скопируй его на ПК или попробуй открыть progress.sav прямо с устройства.|Save and close the game. Start DBI MTP over USB. Open 7: Saves → Installed games → Zelda, choose your user and slot. Copy the slot to your PC or try selecting progress.sav directly.')+'</p>'+btn('usb:-1',tr('Искать на Switch по USB · β|Scan Switch over USB · β'),'fill')+'<hr>'+btn('sav',tr('Выбрать progress.sav|Select progress.sav'),'primary fill')+'<hr><p>'+tr('Папка на ПК. При открытии проверяется самый свежий файл. Наблюдение работает до закрытия атласа.|Local folder. Checks the newest file and watches for changes until exit.')+'</p>'+esc(watched)+btn(watched?'stop':'folder',watched?tr('Остановить|Stop'):tr('Выбрать папку|Watch folder'),'fill')+'<hr><p>'+tr('Wi-Fi · экспериментально. Нужна копия на SD и запущенный FTP DBI в доверенной локальной сети. Передача без шифрования.|Experimental Wi-Fi. Requires a copy on SD and DBI FTP on a trusted LAN. Transfer is unencrypted.')+'</p>'+btn('ftp',tr('Получить по FTP|Read over FTP'),'fill')+(P.rollback?'<hr>'+btn('rollback',tr('Отменить последнюю сверку|Undo last sync'),'fill'):''))
}
function duration(s){return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':')}
function preview(buf,date){
 let s=parseSave(buf),delta=s.found.filter(id=>!P.done[id]),old=(P.time&&s.time&&s.time<P.time)||(!s.time&&date&&date<P.date)
 if(old){show('<h2>'+tr('Более раннее сохранение|Older save')+'</h2><p>'+tr('Для проверки используй отдельный профиль.|Use another profile to review it.')+'</p>');return}
 pending={s,date,delta}
 show('<h2>'+tr('Новые отметки|New markers')+' · '+delta.length+'</h2><p>'+esc(P.name)+' · '+(s.time?tr('Игровое время |Play time ')+duration(s.time):date?new Date(date).toLocaleString():'—')+'</p><p>'+tr('Экспериментальный импорт. Проверь числа. Ручные отметки и заметки сохранятся.|Experimental import. Review counts. Manual marks and notes are preserved.')+'</p>'+
 Object.entries(Object.groupBy(delta,id=>id.startsWith("q")?"@"+tr("Задания|Quests"):byId.get(id)[1])).map(([k,v])=>line(esc(cat(k)),'+'+v.length)).join('')+
 line(tr('Открытые святилища|Discovered shrines'),s.opened.length)+(s.pos?line(tr('Позиция|Position'),s.pos.join(', ')):'')+btn('apply',tr('Применить|Apply'),'primary fill'))
}
function importDb(s){
 let v=JSON.parse(s)
 if(v.v!==1||!Array.isArray(v.profiles)||!v.profiles[v.index]||!v.profiles.every(p=>typeof p.name=='string'&&['pins','custom','presets','route','show','log'].every(k=>Array.isArray(p[k]))&&p.done&&p.notes&&p.fav&&[0,1,2].includes(p.l)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.z>0&&p.z<=6))throw Error('Atlas JSON')
 if(confirm(tr('Заменить профили данными из файла? Будет создана резервная копия.|Replace profiles from file? A backup will be created.'))){post('backup');init(v);save()}
}
function action(a){
 let [cmd,key]=a.split(/:(.*)/),i=+key,o=byId.get(selected)
 switch(cmd){
 case 'close':dlg.close();return
 case 'dismiss':closePanel();return
 case 'side':$('#side').hidden=!$('#side').hidden;return
 case 'filter':case 'list':case 'fav':tab=cmd;query='';limit=90;$('#search').value='';break
 case 'more':limit+=100;break
 case 'fold':fold[i]=!fold[i];break
 case 'group':{let v=keys().slice(cuts[i],cuts[i+1]),on=v.every(k=>enabled.has(k));v.forEach(k=>on?enabled.delete(k):enabled.add(k));break}
 case 'dragon':P.dragons??=[];P.dragons[i]=!P.dragons[i];break
 case 'cat':enabled.has(key)?enabled.delete(key):enabled.add(key);break
 case 'all':enabled=new Set(keys());P.dragons=[true,true,true,true];break
 case 'none':enabled.clear();P.dragons=[];break
 case 'sets':show('<h2>'+tr('Наборы фильтров|Filter presets')+'</h2>'+P.presets.map(([n,v],j)=>line(btn('preset:'+j,esc(n),'grow'),btn('remove:'+j,'×'))).join('')+btn('newset',tr('Сохранить текущие|Save current'),'primary'));return
 case 'preset':enabled=new Set(P.presets[i][1]);dlg.close();break
 case 'remove':P.presets.splice(i,1);save();action('sets');return
 case 'newset':ask(tr('Имя набора|Preset name'),n=>{P.presets.push([n,[...enabled]]);save()});return
 case 'custom':ask(tr('Категория|Category'),n=>{n='@'+n.slice(0,40);if(!P.custom.includes(n))P.custom.push(n);enabled.add(n);refresh();save()});return
 case 'layer':P.l=i;path=[];focusPoint=null;save();layout();return
 case 'goto':go(byId.get(key));return
 case 'jump':{let v=coordsQuery();if(!v)return;focusPoint=v;P.x=v[0];P.y=v[1];P.z=.7;if(v.length==3)P.l=v[2]<-200?2:v[2]>800?1:0;query='';tab='filter';layout();save();return}
 case 'plus':case 'minus':zoom(P.z*(cmd=='plus'?1.5:1/1.5));save();return
 case 'fit':P.x=P.y=0;P.z=Math.min(W/12000,H/10000);focusPoint=null;closePanel();save();return
 case 'mark':case 'route':case 'ruler':case 'finish':tool=tool==cmd||cmd=='finish'?'':cmd;path=[];layout();return
 case 'pop':case 'clear':if(tool=='ruler'){if(cmd=='clear')path=[];else path.pop()}else if(cmd=='clear')P.route=P.route.filter(p=>p[2]!=P.l);else{let j=P.route.findLastIndex(p=>p[2]==P.l);if(j>=0)P.route.splice(j,1)}save();draw();return
 case 'toggle':toggle(o);return
 case 'back':if(undo.length){let item=byId.get(undo.pop());if(item){toggle(item);undo.pop()}}return
 case 'star':P.fav[selected]=!P.fav[selected];card(o);break
 case 'copy':copy(o.slice(3,6).filter(x=>x!=null));return
 case 'delete':if(confirm(tr('Удалить метку?|Delete pin?'))){P.pins=P.pins.filter(x=>x!=o);delete P.notes[selected];delete P.done[selected];delete P.fav[selected];rebuild();closePanel()}break
 case 'journal':journal();return
 case 'quest':if(P.done['q'+key])delete P.done['q'+key];else P.done['q'+key]=true;listQuests();save();return
 case 'stats':stats();return
 case 'settings':settings();return
 case 'help':show('<h2>'+tr('Управление|Controls')+'</h2><p>'+tr('ЛКМ — карточка. ПКМ — отметить объект или создать метку. Средняя кнопка — скопировать координаты. Колесо — масштаб. Перетаскивание — сдвиг карты.|Click for details, right-click to mark or add a pin, middle-click to copy coordinates. Scroll to zoom, drag to move.')+'</p><p>Ctrl+F · '+tr('Поиск|Search')+'<br>Ctrl+Z · '+tr('Отменить отметку|Undo')+'<br>Tab · '+tr('Фильтры|Filters')+'<br>F11 · '+tr('Во весь экран|Fullscreen')+'</p>');return
 case 'profiles':show('<h2>'+tr('Профили|Profiles')+'</h2>'+db.profiles.map((p,j)=>btn('profile:'+j,esc(p.name),'row'+(p==P?' sel':''))).join('')+line(btn('newprofile',tr('＋ Создать|＋ New')),btn('rename',tr('Переименовать|Rename')))+'<hr>'+line(btn('export',tr('Экспорт JSON|Export JSON')),btn('import',tr('Импорт|Import'))));return
 case 'newprofile':case 'rename':ask(tr('Имя профиля|Profile name'),n=>{if(cmd=='rename')P.name=n;else{db.index=db.profiles.push(fresh(n))-1;post('stop')}init(db);save()},cmd=='rename'?P.name:'');return
 case 'profile':post('stop');db.index=i;dlg.close();init(db);save();return
 case 'sync':sync();return
 case 'ftp':ask('FTP · progress.sav',n=>{if(n.startsWith('ftp://'))post(n)},'ftp://192.168.1.10:5000/backup/slot_00/progress.sav');return
 case 'apply':{
 let {s,date,delta}=pending;post('backup');P.rollback={ids:delta,time:P.time,date:P.date,opened:P.opened}
 for(let id of delta)P.done[id]=true
 P.opened=s.opened;P.time=s.time||P.time;P.date=date||P.date;log('Switch +'+delta.length);undo=[];dlg.close()
 if(s.pos){query=s.pos.join(',');action('jump')}break}
 case 'rollback':if(confirm(tr('Убрать добавленные при сверке отметки?|Remove marks from last sync?'))){let b=P.rollback;b.ids.forEach(id=>delete P.done[id]);P.time=b.time;P.date=b.date;P.opened=b.opened;delete P.rollback;log('↶ Switch');undo=[];dlg.close()}break
 case 'export':save();post(cmd);return
 case 'usb':dlg.close();toast(tr('Чтение DBI…|Reading DBI…'));post(a);return
 case 'sav':case 'import':case 'folder':case 'stop':dlg.close();post(cmd);return
 case 'pin':case 'full':post(cmd);return
 default:return
 }
 save();refresh()
}

function copy(v){navigator.clipboard.writeText(v.join(', ')).then(()=>toast(tr('Скопировано|Copied'))).catch(()=>toast(v.join(', ')))}
document.onclick=e=>{let b=e.target.closest('[data-a]');if(b)action(b.dataset.a)}
function hit(x,y){return hits.findLast(h=>Math.hypot(x-h.x,y-h.y)<db.size+2)}
cv.oncontextmenu=e=>e.preventDefault()
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.offsetX,e.offsetY,P.x,P.y,e.button]}
cv.onpointermove=e=>{
 let x=e.offsetX,y=e.offsetY
 if(drag&&drag[4]==0&&Math.hypot(x-drag[0],y-drag[1])>4){drag[5]=true;P.x=Math.max(-6000,Math.min(6000,drag[2]-(x-drag[0])/P.z));P.y=Math.max(-5000,Math.min(5000,drag[3]+(y-drag[1])/P.z));draw();return}
 let h=hit(x,y),o=h?.v[0];cv.style.cursor=tool?'crosshair':h?'pointer':'grab';cv.title=h?h.v.slice(0,5).map(title).join(' · '):'';statusAt(...(o?o.slice(3,6):world(x,y)))
}
cv.onpointercancel=()=>drag=null
cv.onpointerup=e=>{
 if(!drag)return
 let moved=drag[5];drag=null;if(moved){save();return}
 let x=e.offsetX,y=e.offsetY,h=hit(x,y),o=h?.v[0],v=world(x,y)
 if(e.button==1){copy(o?o.slice(3,6).filter(n=>n!=null):v);return}
 if(tool=='mark'||(!h&&e.button==2)){pin(...v);return}
 if(tool=='route'||tool=='ruler'){(tool=='route'?P.route:path).push([...(o?o.slice(3,5):v),P.l]);save();draw();return}
 if(!h){focusPoint=null;closePanel();return}
 if(h.v.length>1){show('<h2>'+tr('Объекты|Objects')+' · '+h.v.length+'</h2>'+h.v.map(result).join(''));return}
 if(e.button==2)toggle(o);else card(o)
}
cv.ondblclick=e=>{if(!tool){zoom(P.z*1.6,e.offsetX,e.offsetY);save()}}
let wheelTimer
cv.onwheel=e=>{e.preventDefault();zoom(P.z*Math.exp(-Math.sign(e.deltaY)*.18),e.offsetX,e.offsetY);clearTimeout(wheelTimer);wheelTimer=setTimeout(save,180)}
document.onkeydown=e=>{
 if(dlg.open)return
 if(e.ctrlKey&&e.key=='f'){e.preventDefault();$('#search').focus();return}
 if(e.key=='Escape'){closePanel();if(tool)action('finish');action('filter');$('#search').blur();return}
 if(e.target.matches('input,textarea,select')){if(e.target.id=='search'&&e.key=='Enter'){if(coordsQuery())action('jump');else $('.scroll [data-a^="goto"]')?.click()}return}
 let cmd=({Tab:'side',F11:'full','+':'plus','-':'minus'})[e.key]||(e.ctrlKey&&e.code=='KeyZ'?'back':null)
 if(cmd){e.preventDefault();action(cmd)}
}
function fail(e){if(testing)post('error'+String(e.stack||e));else alert(String(e.message||e))}
async function load(data){
 if(data=='MTPTEST'){testing=true;init(defaults());window.probe=[];post('usb:-1');return}
 testing=data=='TEST'
 init(data&&!testing?JSON.parse(data):defaults());save()
 new ResizeObserver(resize).observe(cv)
 backgrounds.forEach(i=>i.onload=draw)
 if(testing){
 await Promise.all(backgrounds.map(i=>i.decode()))
 const check=x=>{if(!x)throw Error('test failed')}
 check(quests.length==253&&tracks.length==120);check(byCat.shrine.length==152&&byCat.seed.length==800&&byCat.root.length==120)
 for(let i of [1,2,0]){action('layer:'+i);paint();check(hits.length)}
 action('all');paint();action('none');check(!visible.length)
 init(defaults());let o=byCat.shrine[0];card(o);action('toggle');check(P.done[o[0]]);action('back');check(!P.done[o[0]])
 for(let theme=0;theme<4;theme++){db.en=!!(theme%2);db.t=theme;layout();paint()}
 db.en=false;db.t=0;layout()
 action('journal');action('quest:'+quests[0][0]);check(P.done['q'+quests[0][0]]);dlg.close()
 action('dragon:0');paint();check(P.dragons[0])
 query='Дозорного форта';check(matching().some(o=>o[1]=='tower'));query=''
 for(let a of ['settings','profiles','sync','stats','sets','journal']){action(a);dlg.close()}
 let test=new ArrayBuffer(96),v=new DataView(test);[0x01020304,field('DungeonState.'+o[8]),field('Clear'),0xa3db7114,72].forEach((n,j)=>v.setUint32([0,40,44,48,52][j],n,true))
 preview(test,0);check(pending.delta.includes(o[0]));action('apply');check(P.done[o[0]])
 init(defaults());save();paint();post('passed')
 }
}
window.onerror=(msg,url,line)=>{if(host)post('error'+msg+' '+line)}
if(host){host.addEventListener('message',e=>{
 let s=e.data
 try{
 if(s.startsWith('cfg'))load(s.slice(3)).catch(fail)
 if(window.probe&&s.startsWith('mtp')){if(!s.slice(3))throw Error('no slots');window.usbNames=s.slice(3).split('\n');window.numSlots=usbNames.length;post('usb:0');return}
 if(s.startsWith('mtp')){let names=s.slice(3);show('<h2>DBI · USB</h2>'+(names?names.split('\n').map((n,i)=>({i,time:+n.split('|')[0],name:n.slice(n.indexOf('|')+1)})).sort((a,b)=>b.time-a.time).map(({i,time,name})=>btn('usb:'+i,'<span><b>'+duration(time)+' · '+esc(name.split(' / ').pop())+'</b><br><small>'+esc(name.split(' / ').slice(0,-1).join(' / '))+'</small></span>','row')).join(''):'<p>'+tr('Слоты не найдены. Проверь MTP в DBI или скопируй папку слота на ПК.|No slots. Check MTP in DBI or copy a slot to your PC.')+'</p>'))}
 if(s.startsWith('imp'))importDb(s.slice(3))
 if(s.startsWith('dir')){watched=s.slice(3);toast(watched)}
 if(s=='off')watched=''
 if(s.startsWith('sav')){let [d,b]=s.slice(3).split('|'),a=atob(b),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);if(window.probe){
 let result=parseSave(u.buffer);preview(u.buffer,0)
 let stats=Object.fromEntries(Object.entries(Object.groupBy(result.found,id=>byId.get(id)?.[1]||'quest')).map(([k,a])=>[k,a.length]))
 probe.push({slot:usbNames[probe.length].split(' / ').pop(),index:probe.length,size:u.length,time:result.time,pos:result.pos,opened:result.opened.length,stats})
 if(probe.length<numSlots)post('usb:'+probe.length);else{action('apply');if(!P.time||!P.done[result.found[0]]||probe.some((p,i)=>p.time!=+usbNames[i].split('|')[0]))throw Error('apply');post('report'+JSON.stringify(probe))}
 return
 }preview(u.buffer,+d)}
 }catch(err){fail(err)}
});post('ready')}else load(localStorage.getItem('atlas')).catch(fail)
