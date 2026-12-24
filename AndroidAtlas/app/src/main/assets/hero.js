const hero=(()=>{
 let current,stats,index=0,clock=0,rate=24,motion=0,fade,runs=[],ends=[]
 const colors=['#63ed9a','#ffce60','#c29aff']
 const modes={smooth:'Плавный переход|Smooth transition',fixed:'Фиксированный слой|Fixed layer',all:'Все слои|All layers',auto:'Автоматический|Automatic'}
 const mode=()=>Object.hasOwn(modes,cfg().mode)?cfg().mode:'auto'
 const box=document.getElementById('hero')
 const cfg=()=>P.hero??={color:'#63ff94',width:3,alpha:95,deaths:true,warps:true,show:false}
 let parts=[],events=[],compact=innerHeight<520
 const track=()=>P.switchData?.trail
 const cameraTarget=(x,y)=>[mapBounds.constrain(x,6000,W),mapBounds.constrain(y-box.offsetHeight/(2*P.z),5000,H)]
 const point=()=>stats?.points[index]
 function stop(){cancelAnimationFrame(motion);motion=0;cancelAnimationFrame(clock);clock=0;if($('#play'))$('#play').textContent='▶'}
 function reset(){
  stop();current=track();stats=null;parts=[];events=[]
  if(current)try{
   const words=readTrail(switchWifi.decode(current))
   if(words.length)stats=analyzeTrail(words)
  }catch{toast(tr('Не удалось прочитать путь героя|Cannot read Hero Path'))}
  index=stats?stats.points.length-1:0
  fade?.remove();runs=[];ends=[]
  if(stats)for(let i=0;i<stats.points.length;){
   const start=i,l=stats.points[i].l
   while(i<stats.points.length&&stats.points[i].l===l)i++
   for(let j=start;j<i;j++)ends[j]=i
   runs.push({start,end:i,l})
  }
 }
 // Cache world-space paths in bounded chunks. Only the playhead chunk changes.
 function segment(start,end,l){
  const path=new Path2D()
  let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity
  const pts=stats.points
  if(!pts[start].gap)start--
  for(let i=start;i<end;i++){
   const p=pts[i]
   if(p.l!==l)continue
   if(i===start||p.gap)path.moveTo(p.x,p.y)
   path.lineTo(p.x,p.y)
   left=Math.min(left,p.x);right=Math.max(right,p.x);bottom=Math.min(bottom,p.y);top=Math.max(top,p.y)
  }
  return {path,left,right,bottom,top}
 }
 function prepare(){
  for(let i=0;i<stats.points.length;i+=512){
   const end=Math.min(i+512,stats.points.length)
   for(let j=i;j<end;j++)if(stats.points[j].flags)events.push(j)
   for(const l of [2,0,1]){
    const part=segment(i,end,l)
    if(part.left!==Infinity)parts.push({...part,l,start:i,end})
   }
  }
 }
 function paint(c,top){
  if(!P.switchData?.show||!stats)return
  const conf=cfg(),pts=stats.points,p=point()
  c.save();c.lineJoin='round';c.lineCap='round'
  if(!top){
   const all=mode()==='all'
   c.globalAlpha=conf.alpha/100
   c.translate(X(0),Y(0));c.scale(P.z,-P.z)
   for(const l of all?[2,0,1]:[P.l]){
    for(const a of parts){
     if(a.start>index)break
     if(a.l!==l||X(a.right)<-8||X(a.left)>W+8||Y(a.top)>H+8||Y(a.bottom)<-8)continue
     const path=a.end<=index+1?a.path:segment(a.start,index+1,l).path
     c.lineWidth=(conf.width+2.5)/P.z;c.strokeStyle='#09241f';c.stroke(path)
     c.lineWidth=conf.width/P.z;c.strokeStyle=all?colors[l]:conf.color;c.stroke(path)
    }
   }
  }else{
   const dot=(a,col,r,glyph)=>{
    const x=X(a.x),y=Y(a.y)
    if(x< -14||y< -14||x>W+14||y>H+14)return
    c.textAlign='center';c.textBaseline='middle'
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();c.strokeStyle='#fff';c.lineWidth=1.6;c.stroke()
    c.font='bold 14px Segoe UI Symbol';c.fillStyle='#fff';c.fillText(glyph,x,y)
   }
   for(const i of events){
    if(i>index)break
    const a=pts[i];if(a.l<0||mode()!=='all'&&a.l!==P.l)continue
    if(conf.warps&&(a.flags&4))dot(a,'#166edb',9,'↗')
    if(conf.deaths&&(a.flags&2))dot(a,'#bb3745',9,'×')
   }
   if(p?.l===P.l||mode()==='all'&&p?.l>=0){
    c.beginPath();c.arc(X(p.x),Y(p.y),p.flags?13:7,0,Math.PI*2)
    if(!p.flags){c.fillStyle=mode()==='all'?colors[p.l]:conf.color;c.fill()}
    c.strokeStyle='#fff';c.lineWidth=2;c.stroke()
   }
   if(index===pts.length-1&&P.switchData.pos){
    const [x,y,z]=P.switchData.pos
    if(mode()==='all'||(z< -200?2:z>800?1:0)===P.l)dot({x,y},'#17634d',10,'◆')
   }
  }
  c.restore()
 }
 function update(){
  if(!stats||!$('#seek'))return
  const p=point()
  $('#seek').value=index
  $('#step').textContent=(index+1)+' / '+stats.points.length+'  ·  '+p.km.toFixed(2)+tr(' км| km')+'  ·  '+tr(levels[p.l]||'—')
 }
 function switchLayer(l){
  fade?.remove()
  const old=fade=cv.cloneNode(false)
  old.getContext('2d').drawImage(cv,0,0)
  old.className='layerFade';old.style.cssText='position:absolute;inset:0;pointer-events:none'
  cv.after(old)
  P.l=l;path=[];focusPoint=null;closePanel()
  for(const b of $('#layers').children)b.classList.toggle('on',b.dataset.a==='layer:'+l)
  refresh()
  old.animate([{opacity:1},{opacity:0}],260).onfinish=()=>old.remove()
 }
 function follow(){
  cancelAnimationFrame(motion)
  let last=performance.now()
  function move(now){
   motion=0
   const p=point()
   if(!p||p.l<0||mode()!=='auto')return
   const [tx,ty]=cameraTarget(p.x,p.y),dx=tx-P.x,dy=ty-P.y,k=1-Math.exp(-(now-last)/125)
   last=now
   if(Math.hypot(dx,dy)*P.z<.4){P.x=tx;P.y=ty}
   else{P.x+=k*dx;P.y+=k*dy;motion=requestAnimationFrame(move)}
   draw()
  }
  motion=requestAnimationFrame(move)
 }
 function seek(n,playing=false){
  index=Math.max(0,Math.min(stats.points.length-1,n))
  const p=point(),m=mode()
  if((m==='smooth'||m==='auto')&&p.l>=0){
   // During playback skip brief visits only for the camera, never for the timeline.
   const stable=ends[index]===stats.points.length||ends[index]-index>=rate*.32
   if(P.l!==p.l&&(!playing||stable))switchLayer(p.l)
   if(m==='auto'&&(!playing||!motion))follow()
  }
  update();draw()
 }
 function timeline(){
  const n=stats.points.length
  const bands=[1,0,2].map((l,i)=>{
   const d=runs.filter(r=>r.l===l).map(r=>'M'+100*r.start/n+' '+(3+i*5)+'H'+100*r.end/n).join('')
   return '<path d="'+d+'" stroke="'+colors[l]+'" stroke-width="4" stroke-linecap="round" vector-effect="non-scaling-stroke"/>'
  })
  return '<div class="timeline"><svg viewBox="0 0 100 16" preserveAspectRatio="none">'+bands.join('')+'</svg><input aria-label="'+tr('Точка пути|Track point')+'" id="seek" type="range" min="0" max="'+(n-1)+'"></div>'
 }
 function render(){
  box.hidden=!P.switchData?.show||!stats
  if(box.hidden)return
  const conf=cfg()
  const choices=Object.entries(modes).map(([m,t])=>'<button data-mode="'+m+'" aria-pressed="'+(mode()===m)+'">'+tr(t)+'</button>').join('')
  const key=[1,0,2].map(l=>'<span><b style="color:'+colors[l]+'">●</b> '+tr(levels[l])+'</span>').join('')
  box.classList.toggle('compact',compact)
  box.innerHTML='<div class="heroRow"><button id="foldHero" aria-label="'+tr('Свернуть или раскрыть|Collapse or expand')+'">'+(compact?'▴':'▾')+'</button><small id="step"></small><button id="styleHero" aria-label="'+tr('Путь героя · настройки|Hero Path settings')+'">⚙</button><button id="hideHero" aria-label="'+tr('Скрыть путь|Hide path')+'">×</button></div><div class="pathModes">'+choices+'</div><div class="heroRow"><button id="rewind" aria-label="'+tr('В начало|Rewind')+'">⏮</button><button id="play">'+(clock?'Ⅱ':'▶')+'</button>'+timeline()+'<select id="speed">'+[6,12,24,48,96].map(n=>'<option '+(n===rate?'selected':'')+' value="'+n+'">'+n+'</option>').join('')+'</select></div><div class="key">'+key+'<small>× '+stats.dead+'　↗ '+stats.jumps+'</small></div>'
  $('#foldHero').onclick=()=>{compact=!compact;render()}
  $('#styleHero').onclick=options
  $('#hideHero').onclick=toggle
  $('#rewind').onclick=()=>{stop();seek(0)}
  $('#play').setAttribute('aria-label',tr('Воспроизведение или пауза|Play or pause'))
  $('#speed').title=tr('Точек в секунду|Points per second')
  $('#speed').onchange=e=>{rate=+e.target.value;if(clock){stop();play()}}
  for(const b of box.querySelectorAll('[data-mode]'))b.onclick=()=>{
   const resume=!!clock;stop();conf.mode=b.dataset.mode;seek(index);render();save();if(resume)play()
  }
  $('#play').onclick=play
  $('#seek').oninput=e=>{stop();seek(+e.target.value)}
  update()
 }
 function play(){
  if(clock){stop();return}
  if(index>=stats.points.length-1)seek(0)
  $('#play').textContent='Ⅱ'
  const start=performance.now(),first=index
  if(mode()==='auto')follow()
  function tick(now){
   const next=first+Math.floor(Math.max(0,now-start)*rate/1000)
   if(next>index)seek(next,true)
   if(index>=stats.points.length-1){clock=0;$('#play').textContent='▶';if(mode()==='auto')follow();return}
   clock=requestAnimationFrame(tick)
  }
  clock=requestAnimationFrame(tick)
 }
 function options(){
  stop();const h=cfg()
  show('<h2>'+tr('Путь героя|Hero Path')+'</h2>'+
   line(tr('Расстояние|Distance'),stats.km.toFixed(2)+tr(' км| km'))+
   line(tr('Точки|Points'),stats.points.length)+
   line(tr('Гибели|Deaths'),stats.dead)+line(tr('Переходы|Warps'),stats.jumps)+
   line(tr('Цвет|Color'),'<input type="color" id="hcolor">')+
   line(tr('Толщина|Width'),'<input type="range" min="1" max="9" id="hwidth">')+
   line(tr('Непрозрачность|Opacity'),'<input type="range" min="15" max="100" id="halpha">')+
   line(tr('× Места гибели|× Deaths'),'<input type="checkbox" id="hdeaths">')+
   line(tr('↗ Переходы|↗ Warps'),'<input type="checkbox" id="hwarps">')+
   '<p>'+tr('◆ Место сохранения. Расстояние измеряется по плоскости карты без разрывов и смены уровней. Скорость указана в точках в секунду.|◆ Save location. Planar distance excludes gaps and layer switches. Speed is in points per second.')+'</p>'+btn('close','OK','fill primary'))
  $('#hcolor').disabled=mode()==='all'
  for(const k of ['color','width','alpha','deaths','warps']){
   const input=$('#h'+k),flag=input.type==='checkbox'
   if(flag)input.checked=h[k];else input.value=h[k]
   input.oninput=()=>{h[k]=flag?input.checked:k==='color'?input.value:+input.value;draw()}
   input.onchange=save
  }
 }
 function toggle(){
  stop();P.switchData.show=!P.switchData.show;render();save();draw()
 }
 function syncTrack(){
  if(current!==track()){
   reset()
   if(stats)prepare()
  }
  if(!P.switchData?.show)stop()
  render()
 }
 cv.addEventListener('pointerdown',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 new MutationObserver(()=>{if(dlg.open)stop()}).observe(dlg,{attributes:true,attributeFilter:['open']})
 return {paint,syncTrack,stop,seek,toggle}
})()

window.heroPath=hero
;(()=>{
 const original=layout
 layout=()=>{original();hero.syncTrack()}
 hero.syncTrack()
})()
