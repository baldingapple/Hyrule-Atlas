const hero=(()=>{
 let current,stats,index=0,clock=0,rate=24,follow=true
 const box=document.getElementById('hero')
 const cfg=()=>P.hero??={color:'#63ff94',width:3,alpha:95,deaths:true,warps:true,show:false}
 const track=()=>P.trails?.[P.trailIndex||0]
 const point=()=>stats?.points[index]
 function stop(){clearInterval(clock);clock=0;if($('#play'))$('#play').textContent='▶'}
 function reset(){
  stop();current=track();stats=current?analyzeTrail(current.words):null;index=stats?stats.points.length-1:0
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
   c.beginPath()
   for(let i=0;i<=index;i++){
    const a=pts[i];if(a.l!==P.l)continue
    if(a.gap)c.moveTo(X(a.x),Y(a.y));else c.lineTo(X(a.x),Y(a.y))
   }
   c.globalAlpha=conf.alpha/100;c.lineWidth=conf.width+2.5;c.strokeStyle='#09241f';c.stroke()
   c.lineWidth=conf.width;c.strokeStyle=conf.color;c.stroke()
  }else{
   const dot=(a,col,r,glyph)=>{
    const x=X(a.x),y=Y(a.y)
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill();c.strokeStyle='#fff';c.lineWidth=1.6;c.stroke()
    c.font='bold 14px Segoe UI Symbol';c.fillStyle='#fff';c.fillText(glyph,x,y)
   }
   for(let i=0;i<=index;i++){
    const a=pts[i];if(a.l!==P.l)continue
    if(conf.warps&&(a.flags&4))dot(a,'#166edb',9,'↗')
    if(conf.deaths&&(a.flags&2))dot(a,'#bb3745',9,'×')
   }
   if(p?.l===P.l){
    c.beginPath();c.arc(X(p.x),Y(p.y),p.flags?13:7,0,Math.PI*2)
    if(!p.flags){c.fillStyle=conf.color;c.fill()}
    c.strokeStyle='#fff';c.lineWidth=2;c.stroke()
   }
   if(index===pts.length-1&&current.pos){
    const [x,y,z]=current.pos
    if((z< -200?2:z>800?1:0)===P.l)dot({x,y},'#17634d',10,'◆')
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
 function seek(n){
  index=Math.max(0,Math.min(stats.points.length-1,n))
  const p=point()
  if(follow&&p.l>=0){
   const changed=P.l!==p.l
   P.l=p.l
   if(changed||X(p.x)<90||X(p.x)>W-100||Y(p.y)<105||Y(p.y)>H-170){P.x=p.x;P.y=p.y}
   if(changed)layout()
  }
  update();draw()
 }
 function render(){
  const conf=cfg();box.hidden=!conf.show||!stats
  if(box.hidden)return
  box.innerHTML='<div class="line"><strong>'+tr('Путь героя|Hero’s Path')+'</strong><small id="step"></small>'+btn('hstyle','⚙')+btn('hero','×')+'</div><div class="line">'+btn('rewind','⏮')+'<button id="play">'+(clock?'Ⅱ':'▶')+'</button><input id="seek" type="range" min="0" max="'+(stats.points.length-1)+'"><select id="speed">'+[6,12,24,48,96].map(n=>'<option '+(n===rate?'selected':'')+' value="'+n+'">'+n+'</option>').join('')+'</select></div><div class="line"><small><span style="color:#ff857e">× '+stats.dead+'</span> '+tr('гибелей|deaths')+'　<span style="color:#64b7ff">↗ '+stats.jumps+'</span> '+tr('переходов|warps')+'</small><label><input id="follow" type="checkbox" '+(follow?'checked':'')+'>'+tr('Следовать|Follow')+'</label></div>'
  $('#speed').title=tr('Точек в секунду|Points per second')
  $('#speed').onchange=e=>{rate=+e.target.value;if(clock){stop();play()}}
  $('#follow').onchange=e=>{follow=e.target.checked;if(follow)seek(index)}
  $('#play').onclick=play
  $('#seek').oninput=e=>{stop();seek(+e.target.value)}
  update()
 }
 function play(){
  if(clock){stop();return}
  if(index>=stats.points.length-1)seek(0)
  $('#play').textContent='Ⅱ'
  clock=setInterval(()=>{seek(index+1);if(index>=stats.points.length-1)stop()},1000/rate)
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
