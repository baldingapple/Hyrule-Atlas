try{
 const ok=(x,m)=>{if(!x)throw Error(m)}
 if(dlg.open)dlg.close()
 const bytes=new Uint8Array(260+153600*4),v=new DataView(bytes.buffer)
 for(const [n,x] of [[0,0x01020304],[72,0x08e8c243],[244,256],[256,153600],[76,153599]])v.setUint32(n,x,true)
 for(let i=0;i<153600;i++)v.setUint32(260+i*4,((i%800)<<20)|((i%1200)<<6)|([8,0,16][Math.floor(i/51200)])|(i===3?2:i===4?4:0),true)
 let s=''
 for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
 const before=JSON.stringify([P.done,P.notes,db.remote])
 P.switchData={trail:btoa(s),show:true}
 hero.syncTrack();paint()
 const box=$('#hero')
 ok(box.offsetWidth&&box.scrollWidth<=box.clientWidth+1,'width '+box.offsetWidth)
 ok($('#seek').max==='153599'&&box.querySelectorAll('[data-mode]').length===4,'range')
 const mode=m=>box.querySelector('[data-mode="'+m+'"]').click()
 const seek=n=>{$('#seek').value=n;$('#seek').dispatchEvent(new Event('input'));paint()}
 mode('fixed');let l=P.l;seek(60000);ok(P.l===l,'fixed')
 mode('smooth');ok(P.l===1,'smooth')
 mode('all');seek(120000);ok(P.l===1,'all')
 mode('auto');ok(P.l===2,'auto')
 $('#rewind').click();ok(P.l===0&&$('#seek').value==='0','rewind')
 $('#speed').value='96';$('#speed').dispatchEvent(new Event('change'))
 const raf=window.requestAnimationFrame,caf=window.cancelAnimationFrame
 let counter=0,frames=new Map()
 window.requestAnimationFrame=fn=>{frames.set(++counter,fn);return counter}
 window.cancelAnimationFrame=id=>frames.delete(id)
 const startX=P.x
 $('#play').click();ok($('#play').textContent==='Ⅱ','play')
 const now=performance.now()
 for(const dt of [50,100,150,200]){
   const batch=[...frames.values()];frames.clear()
   for(const fn of batch)fn(now+dt)
 }
 ok(+$('#seek').value>=18&&P.x!==startX,'speed and follow')
 window.requestAnimationFrame=raf;window.cancelAnimationFrame=caf
 $('#play').click();ok($('#play').textContent==='▶','pause')
 $('#foldHero').click();ok(!box.querySelector('.pathModes').offsetHeight,'compact')
 $('#styleHero').click();ok(dlg.textContent.includes('153600'),'stats');dlg.close()
 $('#hideHero').click();ok(box.hidden&&!P.switchData.show,'hide')
 ok(JSON.stringify([P.done,P.notes,db.remote])===before,'profile')
 document.body.dataset.result+=' HERO_OK'
}catch(e){document.body.dataset.result+=' FAIL HERO '+e.message+' '+e.stack.split('\n')[1]}
