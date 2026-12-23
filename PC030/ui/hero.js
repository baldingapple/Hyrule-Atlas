const hero=(()=>{
 let current,stats,index=0,clock=0,rate=24,motion=0,fade,runs=[],ends=[]
 const colors=['#63ed9a','#ffce60','#c29aff']
 const modes={smooth:'Плавный переход|Smooth transition',fixed:'Фиксированный слой|Fixed layer',all:'Все слои|All layers',auto:'Автоматический|Automatic'}
 const mode=()=>Object.hasOwn(modes,cfg().mode)?cfg().mode:'auto'
 const box=document.getElementById('hero')
 const cfg=()=>P.hero??={color:'#63ff94',width:3,alpha:95,deaths:true,warps:true,show:false}
 const track=()=>P.trails?.[P.trailIndex||0]
 const point=()=>stats?.points[index]
 function stop(){cancelAnimationFrame(motion);motion=0;cancelAnimationFrame(clock);clock=0;if($('#play'))$('#play').textContent='▶'}
 function reset(){
  stop();current=track();stats=current?analyzeTrail(current.words):null;index=stats?stats.points.length-1:0
  fade?.remove();runs=[];ends=[]
  if(stats)for(let i=0;i<stats.points.length;){
   const start=i,l=stats.points[i].l
   while(i<stats.points.length&&stats.points[i].l===l)i++
   for(let j=start;j<i;j++)ends[j]=i
   runs.push({start,end:i,l})
  }
 }
 function add(words,time,pos){
  if(!words?.length)return
  P.trails??=[]
  let found=P.trails.findIndex(a=>a.time===time&&a.words.length===words.length&&a.words.every((w,i)=>w===words[i]))
  if(found<0){P.trails.push({words,time,pos});found=P.trails.length-1}
  P.trailIndex=found;cfg().show=true;reset()
 }
 function paint(c,top){
  if(!P.hero?.show||!stats)return
  const conf=cfg(),pts=stats.points,p=point()
  c.save();c.lineJoin='round';c.lineCap='round'
  if(!top){
   const all=mode()==='all'
   c.globalAlpha=conf.alpha/100
   for(const l of all?[2,0,1]:[P.l]){
    c.beginPath()
    for(let i=0;i<=index;i++){
     const a=pts[i];if(a.l!==l)continue
     const x=X(a.x),y=Y(a.y)
     if(a.gap){c.moveTo(x,y);c.lineTo(x,y)}
     else c.lineTo(x,y)
    }
    c.lineWidth=conf.width+2.5;c.strokeStyle='#09241f';c.stroke()
    c.lineWidth=conf.width;c.strokeStyle=all?colors[l]:conf.color;c.stroke()
   }
  }else{
   const dot=(a,col,r,glyph)=>{
    const x=X(a.x),y=Y(a.y)
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();c.strokeStyle='#fff';c.lineWidth=1.6;c.stroke()
    c.font='bold 14px Segoe UI Symbol';c.fillStyle='#fff';c.fillText(glyph,x,y)
   }
   for(let i=0;i<=index;i++){
    const a=pts[i];if(a.l<0||mode()!=='all'&&a.l!==P.l)continue
    if(conf.warps&&(a.flags&4))dot(a,'#166edb',9,'↗')
    if(conf.deaths&&(a.flags&2))dot(a,'#bb3745',9,'×')
   }
   if(p?.l===P.l||mode()==='all'&&p?.l>=0){
    c.beginPath();c.arc(X(p.x),Y(p.y),p.flags?13:7,0,Math.PI*2)
    if(!p.flags){c.fillStyle=mode()==='all'?colors[p.l]:conf.color;c.fill()}
    c.strokeStyle='#fff';c.lineWidth=2;c.stroke()
   }
   if(index===pts.length-1&&current.pos){
    const [x,y,z]=current.pos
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
  P.l=l;path=[];focusPoint=mousePos=null;closePanel()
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
  const conf=cfg();box.hidden=!conf.show||!stats
  if(box.hidden)return
  const choices=Object.entries(modes).map(([m,t])=>'<button data-mode="'+m+'" aria-pressed="'+(mode()===m)+'">'+tr(t)+'</button>').join('')
  const key=[1,0,2].map(l=>'<span><b style="color:'+colors[l]+'">●</b> '+tr(levels[l])+'</span>').join('')
  box.innerHTML='<div class="line"><strong>'+tr('Путь героя|Hero’s Path')+'</strong><small id="step"></small>'+btn('hstyle','⚙')+btn('hero','×')+'</div><div class="pathModes">'+choices+'</div><div class="line">'+btn('rewind','⏮')+'<button id="play">'+(clock?'Ⅱ':'▶')+'</button>'+timeline()+'<select id="speed">'+[6,12,24,48,96].map(n=>'<option '+(n===rate?'selected':'')+' value="'+n+'">'+n+'</option>').join('')+'</select></div><div class="line key">'+key+'<small><span style="color:#ff857e">× '+stats.dead+'</span>　<span style="color:#64b7ff">↗ '+stats.jumps+'</span></small></div>'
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
  show('<h2>'+tr('Путь героя|Hero’s Path')+'</h2>'+line(tr('Запись|Recording'),'<select id="history">'+opt(P.trails.map((a,i)=>(a.slot||'#'+(i+1))+' · '+duration(a.time||0)+' · '+a.words.length),P.trailIndex)+'</select>')+
   line(tr('Цвет|Color'),'<input type="color" id="hcolor">')+
   line(tr('Толщина|Width'),'<input type="range" min="1" max="9" id="hwidth">')+
   line(tr('Непрозрачность|Opacity'),'<input type="range" min="15" max="100" id="halpha">')+
   line(tr('× Места гибели|× Deaths'),'<input type="checkbox" id="hdeaths">')+
   line(tr('↗ Переходы|↗ Warps'),'<input type="checkbox" id="hwarps">')+
   '<p>'+tr('◆ Место сохранения. Расстояние измеряется по плоскости карты без разрывов и смены уровней. Скорость указана в точках в секунду.|◆ Save location. Planar distance excludes gaps and layer switches. Speed is in points per second.')+'</p>'+btn('close','OK','fill primary'))
  $('#hcolor').disabled=mode()==='all'
  $('#history').onchange=e=>{P.trailIndex=+e.target.value;reset();render();save();draw()}
  for(const k of ['color','width','alpha','deaths','warps']){
   const input=$('#h'+k),flag=input.type==='checkbox'
   if(flag)input.checked=h[k];else input.value=h[k]
   input.oninput=()=>{h[k]=flag?input.checked:k==='color'?input.value:+input.value;save();draw()}
  }
 }
 function toggle(){
  if(!stats){sync();return}
  stop();cfg().show=!cfg().show;layout();save()
 }
 function position(){
  if(!P.hero?.show||!current?.pos||index!==stats.points.length-1)return null
  const [x,y,z]=current.pos
  return (z< -200?2:z>800?1:0)===P.l?[x,y,z]:null
 }
 return {reset,add,paint,render,options,toggle,stop,seek,position}
})()
