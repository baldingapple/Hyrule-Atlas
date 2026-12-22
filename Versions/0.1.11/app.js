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
const levels=['Поверхность|Surface','Небо|Sky','Глубины|Depths']
let db,P,rows,byId,byCat,enabled,visible=[],hits=[],query='',tab='filter',tool='',selected='',path=[],undo=[],watched='',testing=false,frame=0,dpr=1,W,H,drag=null,timer,limit=90,fold={},pending,focusPoint
const tr=s=>s.split('|')[+db.en]||s.split('|')[0],cat=c=>categories[c]?tr(categories[c]):c.slice(1),sym=c=>(categories[c]||categories.pin).split('|')[2],color=c=>'#'+(categories[c]||categories.pin).split('|')[3]
const title=o=>o[1]=='seed'?tr('Корок|Korok')+' '+(/^[A-Z]/.test(o[6])?o[6]:''):o[1]=='pair'?tr('Воссоединить короков|Reunite friends'):o[1]=='tear'?tr('Слеза дракона|Dragon tear')+' '+o[7]:o[db.en?7:6]||o[7]||o[6]||cat(o[1])
function fresh(name){return {name,done:{},fav:{},notes:{},pins:[],custom:[],show:['shrine','tower','root','town','stable','pin'],mode:0,log:[],presets:[],x:-250,y:200,z:.165,l:0,route:[]}}
function defaults(){return {v:1,en:false,t:0,font:14,size:15,alpha:100,labels:true,cluster:true,borders:false,index:0,profiles:[fresh('01')]}}
function save(){constrain();stableIds();P.show=[...enabled];post('put'+JSON.stringify(db))}
function toast(s){$('#toast').textContent=s;$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,3000)}
function rebuild(){
 rows=records.concat(P.pins);byId=new Map(rows.map(o=>[o[0],o]));byCat=Object.groupBy(rows,o=>o[1]);enabled=new Set(P.show)
}
function init(data){
 db=data;P=db.profiles[db.index];hero.reset();undo=[];selected='';path=[];tool='';focusPoint=null;query='';tab='filter';rebuild();layout()
}
const btn=(a,t,cl='',tip='')=>'<button class="'+cl+'" data-a="'+esc(a)+'" title="'+esc(tip)+'">'+t+'</button>'
const line=(a,b)=>'<div class="line"><span>'+a+'</span>'+b+'</div>'
const opt=(arr,v)=>arr.map((x,i)=>'<option value="'+i+'" '+(v==i?'selected':'')+'>'+esc(x)+'</option>').join('')
let winState='winNormal'
function windowButtons(){
 const group=$('#windowButtons')
 if(!group||!db)return
 document.body.classList.toggle('fullscreen',winState==='winFull')
 const normal=winState==='winNormal'
 const control=(name,path,label)=>'<button data-a="'+name+'" title="'+label+'" aria-label="'+label+'"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="'+path+'"/></svg></button>'
 group.innerHTML='<i aria-hidden="true"></i>'+
  control('winMin','M2 9H14',tr('Свернуть|Minimize'))+
  control('winToggle',normal?'M3 3H13V13H3Z':'M5 5V2H14V11H11M2 5H11V14H2Z',normal?tr('Развернуть|Maximize'):tr('Восстановить|Restore'))+
  control('winClose','M3 3L13 13M13 3L3 13',tr('Закрыть|Close'))
}
function layout(){
 document.body.className='t'+db.t;document.documentElement.lang=db.en?'en':'ru';document.body.style.setProperty('--size',db.font+'px')
 $('#head').innerHTML=btn('side','☰','flat','Tab')+'<svg class="logo" viewBox="0 0 40 44" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="20" cy="22" r="16"/><path d="M20 1L32 36 20 29 8 36Z M20 1V29 M0 22H10 M30 22H40"/></svg><div class="brand">'+tr('Атлас Хайрула|Hyrule Atlas')+'</div><input id="search" type="search" placeholder="'+tr('Поиск или X, Y     ·     Ctrl+F|Search or X, Y     ·     Ctrl+F')+'" value="'+esc(query)+'"><div class="grow"></div>'+btn('hero','〽 <span>'+tr('Путь героя|Hero Path')+'</span>',P.hero?.show?'on':'',tr('Путь героя|Hero Path'))+btn('journal','▤ <span>'+tr('Задания|Quests')+'</span>','',tr('Задания|Quests'))+btn('stats','◫ <span>'+tr('Прогресс|Progress')+'</span>','',tr('Прогресс|Progress'))+btn('sync','⇅ <span>'+tr('Сверка|Sync')+'</span>','',tr('Сверка|Sync'))+btn('profiles','♙ '+esc(P.name.slice(0,12)))+btn('settings','⚙','',tr('Настройки|Settings'))
 $('#head').insertAdjacentHTML('beforeend','<div id="windowButtons"></div>')
 windowButtons()
 $('#search').oninput=e=>{query=e.target.value.trim();limit=90;tab=query?'list':'filter';$('#side').hidden=false;refresh()}
 $('#layers').innerHTML=[1,0,2].map(i=>btn('layer:'+i,['◇ ','☁ ','▽ '][i]+tr(levels[i]),i==P.l?'on':'')).join('')
 $('#tools').innerHTML=[['plus','+','Приблизить|Zoom in'],['minus','−','Отдалить|Zoom out'],['fit','⌖','Весь мир|Fit world'],['ruler','↔','Линейка|Ruler'],['route','⌁','Маршрут|Route'],['mark','⚑','Поставить метку|Add pin'],['back','↶','Отменить отметку|Undo check'],['full','⛶','F11']].map(([a,i,t])=>btn(a,i,tool==a?'on':'',tr(t))).join('')
 $('#panel').hidden=true;selected='';hero.render();refresh();resize()
}
function counts(v){return v.reduce((a,o)=>a+(P.done[o[0]]?1:0),0)}
const keys=()=>Object.keys(categories).concat(P.custom)
function matching(){
 const q=query.toLowerCase(),items=q?rows.filter(o=>[o[6],o[7],o[8],cat(o[1]),...(categories[o[1]]||'').split('|').slice(0,2)].join(' ').toLowerCase().includes(q)):tab=='fav'?rows.filter(o=>P.fav[o[0]]):rows.filter(o=>enabled.has(o[1]))
 visible=items.filter(o=>o[2]==P.l&&(P.mode==1?!P.done[o[0]]:P.mode==3?P.done[o[0]]:true))
 return items
}
function refresh(){
 let items=matching(),n=counts(rows)
 const hint=$('#empty')
 hint.hidden=!!visible.length||!!query||tab=='fav'||![1,3].includes(P.mode)||!items.some(o=>o[2]==P.l)
 if(!hint.hidden)hint.innerHTML=tr('Фильтр скрыл все метки|All markers hidden by filter')+' '+btn('showmarkers',tr('Показать метки|Show markers'),'primary')
 let html='<div class="pad">'+line('<strong>'+tr('Отмечено|Marked')+'</strong>','<b>'+n+' / '+rows.length+'</b>')+'<progress max="'+rows.length+'" value="'+n+'"></progress><div class="line">'+['Фильтры|Filters','Список|List','☆|☆'].map((t,i)=>btn(['filter','list','fav'][i],tr(t),tab==['filter','list','fav'][i]?'on grow':'grow',i==2?tr('Избранное|Favorites'):'')).join('')+'</div>'
 if(tab=='filter'){
 const mode=P.mode===2?0:P.mode
 html+=segments('mapMode','Метки|Markers',['Все|All','Ненайденные|Not found','Найденные|Found'],[0,1,3].indexOf(mode))
 if(mode===0)html+='<button class="dimSwitch" role="switch" aria-checked="'+(P.mode===2)+'" data-a="dimFound">'+tr('Приглушить найденные|Dim found markers')+'<span></span></button>'
 html+='</div><div class="scroll"><div class="line">'+btn('all',tr('Все|All'),'flat')+btn('none',tr('Скрыть все|None'),'flat')+btn('sets',tr('Наборы|Presets'),'flat')+'</div>'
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
 draw()
}
function result(o){return btn('goto:'+o[0],'<span class="sym">'+(P.done[o[0]]?'✓':sym(o[1]))+'</span><span>'+esc(title(o))+'<br><small>'+tr(levels[o[2]])+' · '+o.slice(3,5).join(', ')+'</small></span>','row')}
function coordsQuery(){let v=query.trim().replaceAll('−','-').split(/[,; ]+/).map(Number);return v.length===2&&v.every(Number.isFinite)&&Math.abs(v[0])<=6000&&Math.abs(v[1])<=5000?v:null}
// The tile pyramid has padding. Only the original 12,000 × 10,000 world is navigable.
const mapWidth=12000,mapHeight=10000
const fitScale=()=>Math.min(W/mapWidth,H/mapHeight)
function bound(value,size,extent){
 const limit=Math.max(0,(size-extent/P.z)/2)
 return limit<1e-8?0:Math.min(limit,Math.max(-limit,value))
}
function cameraTarget(x,y){return [bound(x,mapWidth,W),bound(y,mapHeight,H)]}
function constrain(){
 if(!P||!W||!H)return
 const min=fitScale()
 P.z=Math.max(min,Math.min(P.z,6))
 P.fitWorld=P.z===min
 ;[P.x,P.y]=cameraTarget(P.x,P.y)
 const minus=$('#tools [data-a="minus"]')
 if(minus)minus.disabled=P.fitWorld
}
function resize(){
 const w=cv.clientWidth,h=cv.clientHeight
 if(!w||!h)return
 if(w!==W||h!==H||dpr!==devicePixelRatio){
  $('#map .layerFade')?.remove()
  W=w;H=h;dpr=devicePixelRatio
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)
  if(P.fitWorld)P.z=fitScale()
 }
 constrain();draw()
}
function insideMap(x,y){return x>=X(-6000)&&x<=X(6000)&&y>=Y(5000)&&y<=Y(-5000)}
const X=x=>(x-P.x)*P.z+W/2,Y=y=>(P.y-y)*P.z+H/2,world=(x,y)=>[Math.round(P.x+(x-W/2)/P.z),Math.round(P.y-(y-H/2)/P.z)]
function zoom(n,x=W/2,y=H/2){
 const z=Math.max(fitScale(),Math.min(n,6))
 if(z===P.z)return
 $('#map .layerFade')?.remove()
 const delta=1/P.z-1/z
 P.x+=(x-W/2)*delta;P.y-=(y-H/2)*delta;P.z=z
 constrain();draw()
}
// Form groups once in world coordinates, independent of the viewport.
let markers
function markerLayer(){
 if(markers&&markers.items===visible&&markers.scale===P.z&&markers.radius===db.size&&markers.cluster===db.cluster)return markers
 const bins=new Map(),cell=(2*db.size+8)/P.z
 for(const o of visible){
  const key=db.cluster?Math.floor(o[3]/cell)+','+Math.floor(o[4]/cell):o[0]
  if(!bins.has(key))bins.set(key,{a:o[3],b:o[4],v:[]})
  bins.get(key).v.push(o)
 }
 const labels=[]
 if(db.labels)for(const o of [...byCat.region,...byCat.town,...(P.z>.46?byCat.place:[])]){
  if(o[2]===P.l&&!labels.some(p=>Math.abs(p[3]-o[3])*P.z<155&&Math.abs(p[4]-o[4])*P.z<31))labels.push(o)
 }
 return markers={items:visible,scale:P.z,radius:db.size,cluster:db.cluster,groups:Array.from(bins.values()),labels}
}
function draw(){if(!frame)frame=requestAnimationFrame(paint)}
function paint(){
 frame=0;constrain()
 let c=ctx,z=P.z,r=db.size
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#000';c.fillRect(0,0,cv.width,cv.height)
 // Clip the entire scene, including tints, icons, labels and tracks, on physical pixel boundaries.
 const bx=Math.max(0,Math.round((cv.width-mapWidth*z*dpr)/2))
 const by=Math.max(0,Math.round((cv.height-mapHeight*z*dpr)/2))
 c.save();c.beginPath();c.rect(bx,by,cv.width-2*bx,cv.height-2*by);c.clip()
 c.setTransform(dpr,0,0,dpr,0,0)
 terrain.render(c)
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
 hero.paint(c,false)
 if(db.labels){
 for(let o of markerLayer().labels){
 let x=X(o[3]),y=Y(o[4])+26;if(x< -220||x>W+220||y< -24||y>H+24)continue
 c.font=o[1]=='region'?'bold 18px Georgia':'italic bold 14px Georgia';c.lineWidth=3;c.strokeStyle='#102427ef';c.fillStyle='#ffefc2';c.strokeText(title(o),x,y);c.fillText(title(o),x,y)
 }}
 hits=[]
 for(let hit of markerLayer().groups){
  hit.x=Math.round(X(hit.a)*dpr)/dpr;hit.y=Math.round(Y(hit.b)*dpr)/dpr
  if(hit.x< -2*r||hit.y< -2*r||hit.x>W+2*r||hit.y>H+2*r)continue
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
 hero.paint(c,true);c.restore();updatePosition()
}
let mousePos=null
function updatePosition(){
 const chosen=byId.get(selected)
 if(chosen)return statusAt(...chosen.slice(3,5))
 if(mousePos){
  const [u,v]=mousePos,h=hit(u,v)
  if(focusPoint&&Math.hypot(X(focusPoint[0])-u,Y(focusPoint[1])-v)<db.size+6)return statusAt(...focusPoint)
  const pos=hero.position()
  if(pos&&Math.hypot(X(pos[0])-u,Y(pos[1])-v)<=10)return statusAt(...pos)
  if(h&&h.v.length===1)return statusAt(...h.v[0].slice(3,5))
  const [x,y]=world(u,v)
  return statusAt(x,y)
 }
 if(focusPoint&&X(focusPoint[0])>=0&&X(focusPoint[0])<=W&&Y(focusPoint[1])>=0&&Y(focusPoint[1])<=H)return statusAt(...focusPoint)
 statusAt(P.x,P.y)
}
cv.onpointerleave=()=>{mousePos=null;updatePosition()}
function statusAt(x,y){$('#coords').textContent='X '+Math.round(x)+'   Y '+Math.round(y)+'    ·    '+Math.round(P.z*200)+'%   ·   HD '+(terrain.level()+1)+'/7'}

function closePanel(){selected='';$('#panel').hidden=true;draw()}
function show(html){if(dlg.open)dlg.close();dlg.innerHTML='<div style="float:right;margin-left:10px">'+btn('close','×','flat')+'</div>'+html;dlg.showModal()}
function ask(label,fn,initial=''){show('<h2>'+esc(label)+'</h2><input class="fill" maxlength="240" id="answer"><hr>'+btn('ok','OK','primary fill'));let input=$('#answer');input.value=initial;input.focus();input.onkeydown=e=>{if(e.key=='Enter')$('[data-a=ok]').click()};$('[data-a=ok]').onclick=()=>{let value=input.value.trim();if(value){dlg.close();fn(value)}}}
function go(o){dlg.close();query='';tab='filter';if(P.mode==1&&P.done[o[0]]||P.mode==3&&!P.done[o[0]])P.mode=0;P.l=o[2];P.x=o[3];P.y=o[4];P.z=Math.max(P.z,.62);enabled.add(o[1]);save();layout();card(o)}
let guides=Object.create(null)
function guideCard(id){
 const g=guides[id]
 if(!g||typeof g.text!='string'||!g.text.trim())return ''
 let source=''
 try{
  const u=new URL(g.url)
  if(u.protocol==='https:')source='<a target="_blank" rel="noopener noreferrer" href="'+esc(u.href)+'">'+tr('Источник|Source')+' · '+esc(u.hostname.replace(/^www./,''))+' ↗</a>'
 }catch{}
 return '<section class="guide"><b>'+tr('Прохождение|Walkthrough · RU')+'</b><p>'+esc(g.text)+'</p>'+source+'</section>'
}
function card(o){
 let [id,c,l,x,y]=o;selected=id;let box=$('#panel'),pair=c=='root'?'shrine':c=='shrine'&&l==0?'root':null
 let link=pair&&byCat[pair].find(a=>(pair!="shrine"||a[2]==0)&&Math.hypot(a[3]-x,a[4]-y)<50)
 box.hidden=false
 box.innerHTML=line('<small>'+esc(cat(c))+' · '+tr(levels[l])+'</small>',btn('dismiss','×','flat'))+'<h2>'+esc(title(o))+'</h2>'+(!db.en&&o[7]&&o[7]!=title(o)?'<p>'+esc(o[7])+'</p>':'')+btn('copy','⧉  '+[x,y].join(',  '),'fill')+
 guideCard(id)+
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
 show('<h2>'+tr('Настройки|Settings')+' <small>0.1.11 HD</small></h2>'+line('Язык / Language','<select id="lang">'+opt(['Русский','English'],+db.en)+'</select>')+line(tr('Оформление|Theme'),'<select id="theme">'+opt(['Хайрул|Hyrule','Зонау|Zonai','Графит|Graphite','Пергамент|Parchment'].map(tr),db.t)+'</select>')+
 [['size','Радиус значков|Icon radius',9,24],['alpha','Непрозрачность|Opacity',30,100],['font','Текст|Text',12,18]].map(([k,t,min,max])=>line(tr(t),'<input type="range" id="'+k+'" min="'+min+'" max="'+max+'" value="'+db[k]+'">')).join('')+
 [['labels','Подписи|Labels'],['cluster','Группировка|Clustering'],['borders','Границы вышек|Tower boundaries']].map(([k,t])=>line(tr(t),'<input type="checkbox" id="'+k+'" '+(db[k]?'checked':'')+'>')).join('')+
 line(btn('pin',tr('Поверх окон ⇅|Always on top ⇅')),btn('help',tr('Управление|Controls')))+'<hr>'+btn('close','OK','primary fill'))
 dlg.onchange=e=>{let i=e.target;if(!['lang','theme','size','alpha','font','labels','cluster','borders'].includes(i.id))return
 if(i.id=='lang')db.en=!!+i.value;else db[i.id=='theme'?'t':i.id]=i.type=='checkbox'?i.checked:+i.value;save();layout();if(i.id=='lang')settings()}
}
const mainQuests=new Set('MainChallenge LookingForLightSpot GOToTheCastleOfHyrule HyruleCastleIncident SurveyOfFourVillages GetCamera GroundPaintingAir01 MemoryOfTheDragon DeepHoleSurvey2 SageOfWind SageOfFire CleanStatue SageOfZora RepairArmor DividedSlate WaterBridgePlace SageOfGerudo ClueTotheSixthSage GotoFironeZonauRemains SageOfSoul MasterSwordClues GetMasterSword DefeatGanondorf'.split(' '))
function segments(id,label,labels,active){
 return '<div class="segments" role="group" id="'+id+'" aria-label="'+tr(label)+'">'+labels.map((t,i)=>'<button data-a="'+id+':'+i+'" aria-pressed="'+(active===i)+'">'+tr(t)+'</button>').join('')+'</div>'
}
let questType=0,questStatus=0
function journal(){
 questType=questStatus=0
 show('<h2>'+tr('Задания|Quests')+' · <span id="qcount"></span></h2><input class="fill" type="search" id="qfind" placeholder="'+tr('Поиск на двух языках|Search in both languages')+'">'+
  '<div class="qfilter"><small>'+tr('Тип|Type')+'</small>'+segments('qtype','Тип|Type',['Все|All','Основные|Main','Дополнительные|Side'],0)+'</div>'+
  '<div class="qfilter"><small>'+tr('Статус|Status')+'</small>'+segments('qstatus','Статус|Status',['Все|All','Выполненные|Completed','Невыполненные|Incomplete'],0)+'</div>'+
  '<div class="line"><small id="qsummary" aria-live="polite"></small>'+btn('qreset',tr('Сбросить|Reset'),'flat')+'</div><div id="qrows"></div>')
 $('#qfind').oninput=()=>listQuests(true);listQuests(true);$('#qfind').focus()
}
function listQuests(resetScroll=false){
 const normalize=s=>s.toLowerCase().replaceAll('ё','е')
 const q=normalize($('#qfind').value.trim()),done=([k])=>!!P.done['q'+k]
 const subset=quests.filter(row=>(!questType||mainQuests.has(row[0])===(questType===1))&&normalize(row.join(' ')).includes(q))
 const list=subset.filter(row=>!questStatus||done(row)===(questStatus===1))
 for(const [id,value] of [['qtype',questType],['qstatus',questStatus]]){
  Array.from($('#'+id).children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===value)))
 }
 $('#qcount').textContent=quests.filter(done).length+' / '+quests.length
 $('#qsummary').textContent=tr('Показано |Shown ')+list.length+' · '+tr('Выполнено |Completed ')+subset.filter(done).length+' / '+subset.length
 const target=$('#qrows')
 target.innerHTML=list.map(([k,r,e])=>btn('quest:'+k,(P.done['q'+k]?'✓ ':'○ ')+esc(db.en?e:r),'row'+(P.done['q'+k]?' sel':''))).join('')||'<p class="noquests">'+tr('Нет заданий по этим условиям. Измени поиск или сбрось фильтры.|No matching quests. Change the search or reset the filters.')+'</p>'
 if(resetScroll)target.scrollTop=0
}
function stats(){
 const report=(t,v)=>line(esc(t),'<b>'+counts(v)+' / '+v.length+'</b>')
 show('<h2>'+tr('Прогресс атласа|Atlas progress')+'</h2><p>'+tr('Считаются отметки, включая ресурсы. Процент игры рассчитывается отдельно.|Includes resource pins. In-game completion uses different criteria.')+'</p>'+
 report(tr('Все отметки|All markers'),rows)+line(tr('Семена короков|Korok seeds'),'<b>'+(counts(byCat.seed)+2*counts(byCat.pair))+' / 1000</b>')+
 levels.map((t,i)=>report(tr(t),rows.filter(o=>o[2]==i))).join('')+'<hr>'+keys().map(k=>report(cat(k),byCat[k]||[])).join('')+'<hr><h3>'+tr('Зоны вышек|Tower regions')+'</h3>'+byCat.tower.map(o=>report(title(o),rows.filter(v=>v[9]==o[9]))).join('')+'<hr><h3>'+tr('История|History')+'</h3>'+P.log.map(x=>'<p>'+esc(x)+'</p>').join(''))
}
function sync(){
 show('<h2>'+tr('Сверка со Switch|Switch sync')+'</h2><p>'+tr('Сохрани игру и закрой её. В DBI запусти MTP по USB. В разделе 7: Saves → Installed games → Zelda выбери пользователя и нужный слот. Скопируй progress.sav и footprint.sav из одного слота в одну папку и выбери progress.sav.|Save and close the game. Start DBI MTP over USB. Open 7: Saves → Installed games → Zelda, choose your user and slot. Copy the slot to your PC or try selecting progress.sav directly.')+'</p>'+btn('phone',tr('Передача на Android|Share with Android'),'fill')+'<hr>'+btn('usb:-1',tr('Искать на Switch по USB · β|Scan Switch over USB · β'),'fill')+'<hr>'+btn('sav',tr('Выбрать progress.sav|Select progress.sav'),'primary fill')+'<hr><p>'+tr('Папка на ПК. При открытии проверяется самый свежий файл. Наблюдение работает до закрытия атласа.|Local folder. Checks the newest file and watches for changes until exit.')+'</p>'+esc(watched)+btn(watched?'stop':'folder',watched?tr('Остановить|Stop'):tr('Выбрать папку|Watch folder'),'fill')+'<hr><p>'+tr('Wi-Fi · экспериментально. Нужна копия на SD и запущенный FTP DBI в доверенной локальной сети. Передача без шифрования.|Experimental Wi-Fi. Requires a copy on SD and DBI FTP on a trusted LAN. Transfer is unencrypted.')+'</p>'+btn('ftp',tr('Получить по FTP|Read over FTP'),'fill')+(P.rollback?'<hr>'+btn('rollback',tr('Отменить последнюю сверку|Undo last sync'),'fill'):''))
}
function duration(s){return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(v=>String(v).padStart(2,'0')).join(':')}
function preview(buf,date,trail=null){
 let s=parseSave(buf),delta=s.found.filter(id=>!P.done[id]),old=(P.time&&s.time&&s.time<P.time)||(!s.time&&date&&date<P.date)
 if(old){show('<h2>'+tr('Более раннее сохранение|Older save')+'</h2><p>'+tr('Для проверки используй отдельный профиль.|Use another profile to review it.')+'</p>');return}
 pending={s,date,delta,trail}
 show('<h2>'+tr('Новые отметки|New markers')+' · '+delta.length+'</h2><p>'+esc(P.name)+' · '+(s.time?tr('Игровое время |Play time ')+duration(s.time):date?new Date(date).toLocaleString():'—')+'</p><p>'+tr('Экспериментальный импорт. Проверь числа. Ручные отметки и заметки сохранятся.|Experimental import. Review counts. Manual marks and notes are preserved.')+'</p>'+
 Object.entries(Object.groupBy(delta,id=>id.startsWith("q")?"@"+tr("Задания|Quests"):byId.get(id)[1])).map(([k,v])=>line(esc(cat(k)),'+'+v.length)).join('')+
 line(tr('Путь героя|Hero Path'),trail?.length?trail.length+tr(' точек| points'):tr('Нет записи|No recording'))+line(tr('Открытые святилища|Discovered shrines'),s.opened.length)+(s.pos?line(tr('Позиция|Position'),xyText(s.pos)):'')+btn('apply',tr('Применить|Apply'),'primary fill'))
}
function importDb(s){
 let v=JSON.parse(s)
 if(v.v!==1||!Array.isArray(v.profiles)||!v.profiles[v.index]||!v.profiles.every(p=>typeof p.name=='string'&&['pins','custom','presets','route','show','log'].every(k=>Array.isArray(p[k]))&&p.done&&p.notes&&p.fav&&[0,1,2].includes(p.l)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.z>0&&p.z<=6))throw Error('Atlas JSON')
 if(confirm(tr('Заменить профили данными из файла? Будет создана резервная копия.|Replace profiles from file? A backup will be created.'))){post('lan:stop');post('backup');init(v);save()}
}
function action(a){
 if(a.startsWith('phone')){phoneCommand(a);return}
 let [cmd,key]=a.split(/:(.*)/),i=+key,o=byId.get(selected)
 switch(cmd){
 case 'hero':hero.toggle();return
 case 'hstyle':hero.options();return
 case 'rewind':hero.stop();hero.seek(0);return
 case 'close':dlg.close();return
 case 'dismiss':closePanel();return
 case 'side':$('#side').hidden=!$('#side').hidden;return
 case 'filter':case 'list':case 'fav':tab=cmd;query='';limit=90;$('#search').value='';break
 case 'more':limit+=100;break
 case 'fold':fold[i]=!fold[i];break
 case 'group':{let v=keys().slice(cuts[i],cuts[i+1]),on=v.every(k=>enabled.has(k));v.forEach(k=>on?enabled.delete(k):enabled.add(k));break}
 case 'dragon':P.dragons??=[];P.dragons[i]=!P.dragons[i];break
 case 'cat':enabled.has(key)?enabled.delete(key):enabled.add(key);break
 case 'showmarkers':P.mode=0;break
 case 'mapMode':if(P.mode===2)P.dimFound=true;P.mode=i===0?(P.dimFound?2:0):i===1?1:3;break
 case 'dimFound':P.mode=P.mode===2?0:2;P.dimFound=P.mode===2;break
 case 'all':enabled=new Set(keys());P.dragons=[true,true,true,true];break
 case 'none':enabled.clear();P.dragons=[];break
 case 'sets':show('<h2>'+tr('Наборы фильтров|Filter presets')+'</h2>'+P.presets.map(([n,v],j)=>line(btn('preset:'+j,esc(n),'grow'),btn('remove:'+j,'×'))).join('')+btn('newset',tr('Сохранить текущие|Save current'),'primary'));return
 case 'preset':enabled=new Set(P.presets[i][1]);dlg.close();break
 case 'remove':P.presets.splice(i,1);save();action('sets');return
 case 'newset':ask(tr('Имя набора|Preset name'),n=>{P.presets.push([n,[...enabled]]);save()});return
 case 'custom':ask(tr('Категория|Category'),n=>{n='@'+n.slice(0,40);if(!P.custom.includes(n))P.custom.push(n);enabled.add(n);refresh();save()});return
 case 'layer':P.l=i;path=[];focusPoint=null;save();layout();return
 case 'goto':go(byId.get(key));return
 case 'jump':{let v=coordsQuery();if(!v)return;mousePos=null;focusPoint=v;P.fitWorld=false;P.x=v[0];P.y=v[1];P.z=.7;query='';tab='filter';layout();save();return}
 case 'plus':case 'minus':zoom(P.z*(cmd=='plus'?1.5:1/1.5));save();return
 case 'fit':$('#map .layerFade')?.remove();P.x=P.y=0;P.z=fitScale();focusPoint=null;closePanel();save();return
 case 'mark':case 'route':case 'ruler':case 'finish':tool=tool==cmd||cmd=='finish'?'':cmd;path=[];layout();return
 case 'pop':case 'clear':if(tool=='ruler'){if(cmd=='clear')path=[];else path.pop()}else if(cmd=='clear')P.route=P.route.filter(p=>p[2]!=P.l);else{let j=P.route.findLastIndex(p=>p[2]==P.l);if(j>=0)P.route.splice(j,1)}save();draw();return
 case 'toggle':toggle(o);return
 case 'back':if(undo.length){let item=byId.get(undo.pop());if(item){toggle(item);undo.pop()}}return
 case 'star':P.fav[selected]=!P.fav[selected];card(o);break
 case 'copy':copy(o.slice(3,5).filter(x=>x!=null));return
 case 'delete':if(confirm(tr('Удалить метку?|Delete pin?'))){P.pins=P.pins.filter(x=>x!=o);delete P.notes[selected];delete P.done[selected];delete P.fav[selected];rebuild();closePanel()}break
 case 'journal':journal();return
 case 'qtype':questType=i;listQuests(true);return
 case 'qstatus':questStatus=i;listQuests(true);return
 case 'qreset':questType=questStatus=0;$('#qfind').value='';listQuests(true);$('#qfind').focus();return
 case 'quest':if(P.done['q'+key])delete P.done['q'+key];else P.done['q'+key]=true;listQuests();save();return
 case 'stats':stats();return
 case 'settings':settings();return
 case 'help':show('<h2>'+tr('Управление|Controls')+'</h2><p>'+tr('ЛКМ — карточка. ПКМ — отметить объект или создать метку. Средняя кнопка — скопировать координаты. Колесо — масштаб. Перетаскивание — сдвиг карты.|Click for details, right-click to mark or add a pin, middle-click to copy coordinates. Scroll to zoom, drag to move.')+'</p><p>Ctrl+F · '+tr('Поиск|Search')+'<br>Ctrl+Z · '+tr('Отменить отметку|Undo')+'<br>Tab · '+tr('Фильтры|Filters')+'<br>F11 · '+tr('Во весь экран|Fullscreen')+'</p>');return
 case 'profiles':show(btn('phone',tr('Передача на Android|Share with Android'),'primary')+'<hr>'+'<h2>'+tr('Профили|Profiles')+'</h2>'+db.profiles.map((p,j)=>btn('profile:'+j,esc(p.name),'row'+(p==P?' sel':''))).join('')+line(btn('newprofile',tr('＋ Создать|＋ New')),btn('rename',tr('Переименовать|Rename')))+'<hr>'+line(btn('export',tr('Экспорт JSON|Export JSON')),btn('import',tr('Импорт|Import'))));return
 case 'newprofile':case 'rename':ask(tr('Имя профиля|Profile name'),n=>{if(cmd=='rename')P.name=n;else{db.index=db.profiles.push(fresh(n))-1;post('stop')}init(db);save()},cmd=='rename'?P.name:'');return
 case 'profile':post('stop');db.index=i;dlg.close();init(db);save();return
 case 'sync':sync();return
 case 'ftp':ask('FTP · progress.sav',n=>{if(n.startsWith('ftp://'))post(n)},'ftp://192.168.1.10:5000/backup/slot_00/progress.sav');return
 case 'apply':{
 let {s,date,delta}=pending;post('backup');P.rollback={ids:delta,time:P.time,date:P.date,opened:P.opened,trailIndex:P.trailIndex,showHero:P.hero?.show}
 hero.add(pending.trail,s.time,s.pos);hero.render()
 for(let id of delta)P.done[id]=true
 P.opened=s.opened;P.time=s.time||P.time;P.date=date||P.date;log('Switch +'+delta.length);undo=[];dlg.close()
 if(s.pos){P.l=saveLayer(s.pos);query=xyText(s.pos);action('jump')}break}
 case 'rollback':if(confirm(tr('Убрать добавленные при сверке отметки?|Remove marks from last sync?'))){let b=P.rollback;b.ids.forEach(id=>delete P.done[id]);P.time=b.time;P.date=b.date;P.opened=b.opened;P.trailIndex=b.trailIndex;if(P.hero)P.hero.show=!!b.showHero;hero.reset();hero.render();delete P.rollback;log('↶ Switch');undo=[];dlg.close()}break
 case 'export':save();post(cmd);return
 case 'usb':startUsb(a);return
 case 'sav':case 'import':case 'folder':case 'stop':dlg.close();post(cmd);return
 case 'winMin':case 'winToggle':case 'winClose':case 'pin':case 'full':post(cmd);return
 default:return
 }
 save();refresh()
}

function xyText(v){return v.slice(0,2).join(', ')}
function saveLayer(pos){return pos[2]<-200?2:pos[2]>800?1:0}
function copy(v){navigator.clipboard.writeText(xyText(v)).then(()=>toast(tr('Скопировано|Copied'))).catch(()=>toast(xyText(v)))}
document.onclick=e=>{let b=e.target.closest('[data-a]');if(b)action(b.dataset.a)}
function hit(x,y){return hits.findLast(h=>Math.hypot(x-h.x,y-h.y)<db.size+2)}
cv.oncontextmenu=e=>e.preventDefault()
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.offsetX,e.offsetY,P.x,P.y,e.button]}
cv.onpointermove=e=>{
 let x=e.offsetX,y=e.offsetY
 mousePos=insideMap(x,y)?[x,y]:null
 if(drag&&drag[4]==0&&(drag[5]||Math.hypot(x-drag[0],y-drag[1])>4)){
  ;[P.x,P.y]=cameraTarget(drag[2]-(x-drag[0])/P.z,drag[3]+(y-drag[1])/P.z)
  drag=[x,y,P.x,P.y,0,true];draw();return
 }
 if(!mousePos){cv.title='';cv.style.cursor='default';updatePosition();return}
 let h=hit(x,y);cv.style.cursor=tool?'crosshair':h?'pointer':'grab';cv.title=h?h.v.slice(0,5).map(title).join(' · '):'';updatePosition()
}
cv.onpointercancel=()=>drag=null
cv.onpointerup=e=>{
 if(!drag)return
 let moved=drag[5];drag=null;if(moved){save();return}
 if(!insideMap(e.offsetX,e.offsetY))return
 let x=e.offsetX,y=e.offsetY,h=hit(x,y),o=h?.v[0],v=world(x,y)
 if(e.button==1){
  const pos=[focusPoint,hero.position()].find(p=>p&&Math.hypot(X(p[0])-x,Y(p[1])-y)<(p===focusPoint?db.size+6:10))
  copy(pos||(o?o.slice(3,5).filter(n=>n!=null):v));return
 }
 if(tool=='mark'||(!h&&e.button==2)){pin(...v);return}
 if(tool=='route'||tool=='ruler'){(tool=='route'?P.route:path).push([...(o?o.slice(3,5):v),P.l]);save();draw();return}
 if(!h){focusPoint=null;closePanel();return}
 if(h.v.length>1){show('<h2>'+tr('Объекты|Objects')+' · '+h.v.length+'</h2>'+h.v.map(result).join(''));return}
 if(e.button==2)toggle(o);else card(o)
}
cv.ondblclick=e=>{if(!tool&&insideMap(e.offsetX,e.offsetY)){zoom(P.z*1.6,e.offsetX,e.offsetY);save()}}
let wheelTimer
cv.onwheel=e=>{e.preventDefault();zoom(P.z*Math.exp(-Math.sign(e.deltaY)*.18),e.offsetX,e.offsetY);clearTimeout(wheelTimer);wheelTimer=setTimeout(save,180)}
document.onkeydown=e=>{
 if(e.key==='F11'){e.preventDefault();if(!e.repeat)post('full');return}
 if(dlg.open)return
 if(e.ctrlKey&&e.key=='f'){e.preventDefault();$('#search').focus();return}
 if(e.key=='Escape'){closePanel();if(tool)action('finish');action('filter');$('#search').blur();return}
 if(e.target.matches('input,textarea,select')){if(e.target.id=='search'&&e.key=='Enter'){if(coordsQuery())action('jump');else $('.scroll [data-a^="goto"]')?.click()}return}
 let cmd=({Tab:'side',F11:'full','+':'plus','-':'minus'})[e.key]||(e.ctrlKey&&e.code=='KeyZ'?'back':null)
 if(cmd){e.preventDefault();action(cmd)}
}
const waitUsb=document.createElement('dialog')
waitUsb.id='waitUsb'
waitUsb.oncancel=e=>e.preventDefault()
document.body.append(waitUsb)
let usbTimer
function finishUsb(){
 clearTimeout(usbTimer)
 if(waitUsb.open)waitUsb.close()
}
function usbError(code){
 finishUsb()
 const messages=[
 'Windows не видит Switch. Проверь USB-кабель и запусти MTP в DBI.|Switch not detected. Check USB and start DBI MTP.',
 'Switch подключена, но раздел 7: Saves недоступен. Перезапусти MTP в DBI.|Switch detected. Restart MTP to access 7: Saves.',
 'Не найден каталог сохранений в 7: Saves. Проверь настройки DBI.|Save folder missing. Check DBI settings.',
 'В разделе сохранений не найдена Tears of the Kingdom.|Tears of the Kingdom was not found.',
 'Папка игры пустая. Сохрани игру, полностью закрой её и перезапусти MTP в DBI.|Game folder empty. Save and close the game, then restart DBI MTP.',
 'В папке игры нет доступных слотов с progress.sav.|No available slots with progress.sav.',
 'Ошибка чтения по USB. Перезапусти MTP и попробуй снова.|USB read failed. Restart MTP and retry.',
 'Слоты найдены, но их не удалось скопировать. Проверь подключение и место на диске.|Unable to copy saves. Check USB and disk space.',
 'Поиск ещё выполняется. Дождись завершения.|Scan still running. Please wait.',
 'Switch не ответила вовремя. Проверь подключение.|Switch timed out. Check the connection.'
 ]
 show('<h2>DBI · USB</h2><p>'+tr(messages[code]||messages[6])+'</p>'+btn('usb:-1',tr('Повторить поиск|Retry'),'primary fill'))
}
function usbStatus(message){
 $('#usbStage').textContent=message
 clearTimeout(usbTimer);usbTimer=setTimeout(()=>usbError(9),60000)
}
function startUsb(cmd,send=post){
 if(waitUsb.open)return
 dlg.close()
 waitUsb.innerHTML='<h2>'+tr(cmd==='usb:-1'?'Ищу сохранения на Switch|Searching Switch saves':'Читаю сохранение|Reading save')+'</h2><div class="usbLine"></div><p role="status" id="usbStage"></p><small>'+tr('Не отключай USB до завершения чтения.|Keep the USB cable connected.')+'</small>'
 waitUsb.showModal()
 usbStatus(tr(cmd==='usb:-1'?'Подключение к DBI…|Connecting to DBI…':'Прогресс и путь героя…|Progress and Hero Path…'))
 send(cmd)
}
function usbReply(s){
 if(s.startsWith('usbError')){usbError(+s.slice(8));return true}
 if(s.startsWith('usbScan')||s.startsWith('usbProgress')){
  if(waitUsb.open)usbStatus(s.startsWith('usbScan')?tr('Поиск папки игры · попытка |Searching game folder · attempt ')+s.slice(7):tr('Проверка слотов · |Checking slots · ')+s.slice(11))
  return true
 }
 if(s.startsWith('mtp')||s.startsWith('usbSave'))finishUsb()
 return false
}
function fail(e){finishUsb();if(testing)post('error'+String(e.stack||e));else alert(String(e.message||e))}
async function load(data){
 if(data=='MTPTEST'){testing=true;init(defaults());window.probe=[];post('usb:-1');return}
 testing=data.startsWith('TEST')
 init(data&&!testing?JSON.parse(data):defaults());save()
 new ResizeObserver(resize).observe(cv)
 
 if(testing){
 await terrain.ready()
 const check=x=>{if(!x)throw Error('test failed')}
 const clickFilter=name=>$('[data-a="'+name+'"]').click()
 const fitButtons=()=>document.querySelectorAll('.segments button,.dimSwitch,#qsummary,#qrows button').forEach(el=>{
  if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)throw Error('overflow '+el.textContent)
 })
 check(quests.length===253&&quests.filter(([k])=>mainQuests.has(k)).length===23)
 for(const en of [false,true]){
  init(defaults());db.en=en;db.font=18;layout();$('#side').style.width='290px'
  const marker=byCat.tower[0][0];P.done[marker]=true
  for(const mode of [0,1,2,3]){
   P.mode=mode;refresh();fitButtons()
   check($('#mapMode [aria-pressed=true]').dataset.a==='mapMode:'+([0,1,0,2][mode]))
   check(!!$('.dimSwitch')===(mode===0||mode===2))
   check(visible.some(o=>o[0]===marker)===(mode!==1))
   if(mode===3)check(visible.length===1)
  }
  clickFilter('mapMode:0');clickFilter('dimFound');check(P.mode===2)
  clickFilter('mapMode:1');check(P.mode===1);clickFilter('mapMode:2');check(P.mode===3)
  clickFilter('mapMode:0');check(P.mode===2);clickFilter('dimFound');check(P.mode===0)
  P.done.qMainChallenge=true;P.done.qAisyaRescue=true
  journal()
  for(let type=0;type<3;type++)for(let status=0;status<3;status++){
   clickFilter('qtype:'+type);clickFilter('qstatus:'+status)
   check($('#qrows').children.length===[[253,2,251],[23,1,22],[230,1,229]][type][status])
   check($('#qtype [aria-pressed=true]').dataset.a==='qtype:'+type&&$('#qstatus [aria-pressed=true]').dataset.a==='qstatus:'+status)
   check(dlg.scrollWidth<=dlg.clientWidth+1&&dlg.scrollHeight<=dlg.clientHeight+1);fitButtons()
  }
  clickFilter('qstatus:1')
  $('#qfind').value=en?'Пропавшая хозяйка':'The Missing Owner';$('#qfind').dispatchEvent(new Event('input'))
  check($('#qrows').children.length===1)
  clickFilter('quest:AisyaRescue');check(!!$('.noquests')&&$('#qcount').textContent==='1 / 253'&&$('#qsummary').textContent.endsWith('0 / 1'))
  clickFilter('qstatus:2');clickFilter('quest:AisyaRescue');check(!!$('.noquests')&&$('#qcount').textContent==='2 / 253')
  clickFilter('qreset');check($('#qrows').children.length===253&&!$('#qfind').value)
  dlg.close();$('#side').style.width=''
 }
 init(defaults())
 stableIds();const stable=P.syncId;stableIds();check(stable===P.syncId&&stable.length===36)
 const sampleQr=JSON.stringify({v:1,host:'192.168.3.4',port:47473,sha256:'f'.repeat(64),code:'0'.repeat(64)})
 phoneReply('lanState'+JSON.stringify({running:true,id:stable,qr:sampleQr,address:'192.168.3.4:47473',until:Date.now()+120000}))
 check($('#qrCode svg')&&$('#phoneWho').value===stable&&!$('#sharing').hidden);dlg.close()
 phoneReply('lanState'+JSON.stringify({running:false,addresses:['192.168.3.4']}));check($('#sharing').hidden&&$('#phoneIp').value==='192.168.3.4');dlg.close()
 startUsb('usb:-1',()=>{});check(waitUsb.open);usbReply('usbProgress2/6');check($('#usbStage').textContent.includes('2/6'));usbReply('mtp1|slot');check(!waitUsb.open)
 startUsb('usb:1',()=>{});usbReply('usbSave');check(!waitUsb.open)
 startUsb('usb:-1',()=>{});usbReply('usbError4');check(!waitUsb.open&&dlg.open);dlg.close()
 query='−293, 137';P.l=2;action('jump');paint();check(P.l===2&&P.x===-293&&P.y===137&&P.z===.7)
 query='123, 123, 45';check(coordsQuery()===null);query=''
 check(xyText([5,-6,111])==='5, -6'&&saveLayer([0,0,-550])===2&&saveLayer([0,0,1000])===1)
 check(Object.keys(guides).length>0)
 for(let row of records.filter(row=>guides[row[0]])){
  card(row);check($('.guide p').textContent===guides[row[0]].text)
  if(guides[row[0]].url)check($('.guide a')?.protocol==='https:')
 }
 go(byCat.tower[0]);paint();paint()
 check(!$('#coords').textContent.includes('Z')&&$('#panel [data-a=copy]').textContent.split(',').length===2)
 check(!guideCard('no-such-id'))
 pin(0,0);check(!$('#pinHeight'));dlg.close()
 init(defaults())
 check(quests.length==253&&tracks.length==120);check(byCat.shrine.length==152&&byCat.seed.length==800&&byCat.root.length==120)
 for(let i of [1,2,0]){action('layer:'+i);paint();check(hits.length)}
 P.mode=3;refresh();check(!visible.length&&!$('#empty').hidden)
 action('showmarkers');check(visible.length&&$('#empty').hidden)
 action('all');paint()
 const anchor=markerLayer(),base=P.x,previous=new Map(hits.map(h=>[h.v[0][0],h.v.length]))
 for(let dx of [5,-31,97,-230,416,-130,15,0]){
  P.x=base+dx/P.z;paint();check(markerLayer()===anchor)
  for(let h of hits)if(previous.has(h.v[0][0]))check(previous.get(h.v[0][0])===h.v.length)
 }
 action('none');check(!visible.length)
 init(defaults());let o=byCat.shrine[0];card(o);action('toggle');check(P.done[o[0]]);action('back');check(!P.done[o[0]])
 for(let theme=0;theme<4;theme++){db.en=!!(theme%2);db.t=theme;layout();paint()}
 db.en=false;db.t=0;layout()
 action('journal');action('quest:'+quests[0][0]);check(P.done['q'+quests[0][0]]);dlg.close()
 action('dragon:0');paint();check(P.dragons[0])
 query='Дозорного форта';check(matching().some(o=>o[1]=='tower'));query=''
 for(let a of ['settings','profiles','sync','stats','sets','journal']){action(a);dlg.close()}
 let test=new ArrayBuffer(96),v=new DataView(test);[0x01020304,field('DungeonState.'+o[8]),field('Clear'),0xa3db7114,72].forEach((n,j)=>v.setUint32([0,40,44,48,52][j],n,true))
 preview(test,0);check(pending.delta.includes(o[0]));action('apply');check(P.done[o[0]])
 init(defaults());save()
 for(let layer of [2,1,0]){
   action('layer:'+layer)
   for(let z of [.08,.32,1,3]){zoom(z);paint();await terrain.ready();paint()}
   check(terrain.level()===6)
 }
 hero.add([0x483826ec,0x43d83788,0x43d8378c,0xe8048608],30,[0,0,0]);layout();hero.seek(1);paint();check(!$('#hero').hidden);hero.options();dlg.close();hero.toggle();check($('#hero').hidden)
 if(data.length>4){
  init(JSON.parse(data.slice(4)));check(P.trails[0].words.length>0)
  $('#play').click();await new Promise(r=>setTimeout(r,350));hero.stop();check(+$('#seek').value>0)
  init(JSON.parse(data.slice(4)))
 }else{P.x=-299;P.y=143;P.z=3}
 init(defaults())
 const sonapan='0xadb1f1e4ece6556f'
 $('#search').value='Сон-Апано'
 $('#search').dispatchEvent(new Event('input'))
 const entry=$('[data-a="goto:'+sonapan+'"]')
 check(!!entry);entry.click()
 paint();await terrain.ready();paint()
 const guide=$('#panel .guide p'),source=$('#panel .guide a')
 check(selected===sonapan&&$('#panel h2').textContent==='Святилище Сон-Апано')
 check(guide?.getBoundingClientRect().height>0&&guide.textContent===guides[sonapan].text)
 check(source?.href===guides[sonapan].url)
 dlg.close()
 const delay=ms=>new Promise(r=>setTimeout(r,ms))
 const shot=name=>new Promise(resolve=>{
  function received(e){if(e.data==='shotDone'){host.removeEventListener('message',received);resolve()}}
  host.addEventListener('message',received);post(name)
 })
 const pick=m=>$('#hero [data-mode="'+m+'"]').click()
 const scrub=n=>{$('#seek').value=n;$('#seek').dispatchEvent(new Event('input'))}
 const fitWindow=()=>{
  for(const el of document.querySelectorAll('#head,#hero,#hero button,#hero .line,#hero .pathModes')){
   if(el.scrollWidth>el.clientWidth+1)throw Error('overflow '+el.id+' '+el.className+' '+el.clientWidth+' '+el.scrollWidth)
  }
  check($('#layers').getBoundingClientRect().right<$('#tools').getBoundingClientRect().left)
  check($('#hero').hidden||$('#hero').getBoundingClientRect().top>$('#head').offsetHeight)
 }
 init(defaults())
 const words=[...Array(60).fill(1),0,...Array(80).fill(1),...Array(80).fill(0),...Array(80).fill(2),...Array(80).fill(0),...Array(80).fill(1)].map((l,i)=>(300<<20)|524288|((i+200)<<6)|[8,0,16][l]|(i===12?4:0))
 const pts=analyzeTrail(words).points
 check(pts[13].gap&&pts[60].gap&&pts[61].gap&&!pts[59].gap)
 hero.add(words,101);layout();pick('fixed');action('layer:2');scrub(12);check(P.l===2)
 pick('all');scrub(176);check(P.l===2&&$('#hero svg').children.length===3)
 pick('smooth');const x0=P.x,y0=P.y
 for(const n of [0,150,230,301,423,60]){scrub(n);check(P.l===pts[n].l&&P.x===x0&&P.y===y0)}
 scrub(0);$('#speed').value=96;$('#speed').dispatchEvent(new Event('change'))
 const changes=[],watch=new MutationObserver(()=>changes.push(P.l))
 watch.observe($('#layers'),{subtree:true,attributes:true,attributeFilter:['class']})
 $('#play').click();await delay(3420);$('#play').click();watch.disconnect()
 const paused=+$('#seek').value
 await delay(110);check(+$('#seek').value===paused&&changes.join()==='0,2,0')
 pick('auto');scrub(233);await delay(220);check(P.l===2&&Math.abs(P.x-433)<Math.abs(x0-433))
 scrub(3);check(P.l===1);hero.stop()
 for(const en of [true,false]){
  db.en=en;layout();fitWindow();check($('#hero [aria-pressed=true]').dataset.mode==='auto')
  action('settings');check(dlg.textContent.includes('0.1.11 HD'));dlg.close()
 }
 await shot('frameTest')
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'f',ctrlKey:true}))
 check(document.activeElement===$('#search'))
 const windowTest=async(max)=>{
  fitWindow()
  const buttons=$('#windowButtons').querySelectorAll('button')
  check(buttons.length===3&&buttons[1].title===(max?'Восстановить':'Развернуть'))
  check(buttons[1].querySelector('path').getAttribute('d')===(max?'M5 5V2H14V11H11M2 5H11V14H2Z':'M3 3H13V13H3Z'))
  check(getComputedStyle($('#head')).getPropertyValue('-webkit-app-region')==='drag')
  for(const [i,b] of buttons.entries()){
   const style=getComputedStyle(b)
   check(style.getPropertyValue('-webkit-app-region')==='no-drag'&&style.backgroundColor==='rgba(0, 0, 0, 0)')
   check(style.transitionDuration==='0.16s'&&style.height==='36px')
   b.classList.add('sampleHover');await delay(230)
   check(style.backgroundColor===(i===2?'rgb(73, 40, 43)':'rgb(25, 62, 62)'))
   check(style.color===(i===2?'rgb(255, 151, 147)':'rgb(118, 227, 202)'))
   if(i===1&&!max)await shot('shotHover')
   if(i===2&&max)await shot('shotClose')
   b.classList.remove('sampleHover')
  }
  await delay(240);await shot(max?'shotMax':'shotNormal')
 }
 init(defaults());P.show=['tower'];rebuild();layout();await terrain.ready();await delay(260)
 await windowTest(false)
 $('[data-a="winToggle"] svg path').dispatchEvent(new MouseEvent('click',{bubbles:true}));await delay(350);check(winState==='winMax')
 await windowTest(true)
 $('[data-a="winToggle"]').click();await delay(350);check(winState==='winNormal')
 for(const state of ['winFull','winNormal']){
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'F11'}));await delay(300);check(winState===state)
 }
 if(data.length>4){
  init(JSON.parse(data.slice(4)));P.hero.show=true;P.name='Линк';P.l=0;P.z=.145;P.x=180;P.y=-420;P.show=['tower'];P.mode=0;db.t=0;db.en=false;rebuild();layout()
 }
 pick('all');paint();await terrain.ready();paint()
 post('regular');await delay(480);fitWindow();await shot('shotAll')
 post('narrow');await delay(520);fitWindow();await shot('shotSmall')
 db.en=true;layout();fitWindow();pick('auto');post('regular');await delay(650);paint();await terrain.ready();paint()
 // Device-pixel tests for the map margins, including overlays.
 const centered=()=>check(P.x===0&&P.y===0&&P.z===Math.min(W/12000,H/10000))
 const edgeCheck=()=>{
  for(const [low,high,size] of [[X(-6000),X(6000),W],[Y(5000),Y(-5000),H]]){
   if(high-low<=size+.00001)check(Math.abs(low+high-size)<.00001)
   else check(low<.00001&&high>size-.00001)
  }
 }
 const pixels=async()=>{
  paint();await terrain.ready();paint();edgeCheck()
  // WebView2 file URLs restrict pixel reads. Inspect CapturePreview PNGs outside the document.
  check(cv.width===Math.round(W*dpr)&&cv.height===Math.round(H*dpr))
 }
 const pan=(x,y)=>{
  drag=[0,0,P.x,P.y,0];cv.onpointermove({offsetX:x,offsetY:y});edgeCheck()
  cv.onpointerup({offsetX:x,offsetY:y});mousePos=null
 }
 init(defaults());$('#side').hidden=true;resize();action('fit')
 await delay(350);centered()
 for(const l of [1,2,0]){
  action('layer:'+l);action('fit');zoom(P.z*.1,5,10);pan(5000,-5000);centered()
  await pixels()
  zoom((W/12000+H/10000)/2)
  for(const sign of [-1,1]){
   pan(50000*sign,-50000*sign)
   check(W/H>1.2?P.x===0&&P.y!==0:P.y===0&&P.x!==0)
   await pixels()
  }
  zoom(.41)
  for(const x of [-1,1])for(const y of [-1,1]){
   pan(-x*50000,y*50000)
   check(Math.abs(X(x*6000)-(x>0?W:0))<.00001&&Math.abs(Y(y*5000)-(y>0?0:H))<.00001)
   await pixels()
  }
 }
 query='6000, 5000';action('jump');edgeCheck()
 go(byCat.shrine[0]);edgeCheck();closePanel()
 const restored=defaults();Object.assign(restored.profiles[0],{x:9999,y:-9999,z:.001})
 init(restored);centered();action('side');await delay(180);centered()
 action('side');await delay(180);centered()
 for(let n=0;n<2;n++){action('full');await delay(330);centered()}
 hero.add([((4000<<20)|524288|(5800<<6)|8)>>>0],1);layout();pick('auto')
 await delay(300);centered();zoom(.21);scrub(0);await delay(400);edgeCheck();hero.stop()
 init(defaults());P.show=['tower'];rebuild();layout();$('#side').hidden=true;resize();action('fit')
 await delay(300);await pixels();await shot('shotAll')
 zoom((W/12000+H/10000)/2);pan(-10000,-10000);await pixels();await shot('shotMiddle')
 action('layer:2');zoom(.22);pan(-10000,10000);await pixels();await shot('shotEdge')
 post('portrait');await delay(450);$('#side').hidden=false;resize();action('layer:1');action('fit')
 await delay(180);centered();await pixels();await shot('shotVertical')
 zoom((W/12000+H/10000)/2);pan(50000,50000);await pixels()
 check(P.y===0&&P.x!==0)
 post('passed')
 }
}
window.onerror=(msg,url,line)=>{if(host)post('error'+msg+' '+line)}
if(host){host.addEventListener('message',e=>{
 let s=e.data
 try{
 if(s.startsWith('win')){winState=s;windowButtons();return}
 if(s.startsWith('guides')){guides=JSON.parse(s.slice(6));return}
 if(s.startsWith('lan')){phoneReply(s);return}
 if(usbReply(s))return
 if(s.startsWith('usbSave'))s='sav'+s.slice(7)
 if(s.startsWith('cfg'))load(s.slice(3)).catch(fail)
 if(window.probe&&s.startsWith('mtp')){if(!s.slice(3))throw Error('no slots');window.usbNames=s.slice(3).split('\n');window.numSlots=usbNames.length;post('usb:0');return}
 if(s.startsWith('mtp')){let names=s.slice(3);show('<h2>DBI · USB</h2>'+(names?names.split('\n').map((n,i)=>({i,time:+n.split('|')[0],name:n.slice(n.indexOf('|')+1)})).sort((a,b)=>b.time-a.time).map(({i,time,name})=>btn('usb:'+i,'<span><b>'+duration(time)+' · '+esc(name.split(' / ').pop())+'</b><br><small>'+esc(name.split(' / ').slice(0,-1).join(' / '))+'</small></span>','row')).join(''):'<p>'+tr('Слоты не найдены. Проверь MTP в DBI или скопируй папку слота на ПК.|No slots. Check MTP in DBI or copy a slot to your PC.')+'</p>'))}
 if(s.startsWith('imp'))importDb(s.slice(3))
 if(s.startsWith('dir')){watched=s.slice(3);toast(watched)}
 if(s=='off')watched=''
 if(s.startsWith('sav')){let [d,b,fp]=s.slice(3).split('|'),a=atob(b),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);let trail=null
 try{if(fp)trail=readTrail(Uint8Array.from(atob(fp),c=>c.charCodeAt(0)))}catch{toast(tr('Не удалось прочитать путь|Unreadable path'))}
 if(window.probe){
 let result=parseSave(u.buffer);preview(u.buffer,0,trail)
 let stats=Object.fromEntries(Object.entries(Object.groupBy(result.found,id=>byId.get(id)?.[1]||'quest')).map(([k,a])=>[k,a.length]))
 probe.push({points:trail?.length,slot:usbNames[probe.length].split(' / ').pop(),index:probe.length,size:u.length,time:result.time,pos:result.pos,opened:result.opened.length,stats})
 if(probe.length<numSlots)post('usb:'+probe.length);else{action('apply');if(!P.time||!P.done[result.found[0]]||probe.some((p,i)=>p.time!=+usbNames[i].split('|')[0]))throw Error('apply');post('report'+JSON.stringify(probe))}
 return
 }preview(u.buffer,+d,trail)}
 }catch(err){fail(err)}
});post('ready')}else load(localStorage.getItem('atlas')).catch(fail)
