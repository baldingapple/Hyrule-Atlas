// Footprint record layout documented by tari at taricorp.net/2023/totk-footprints/
function readTrail(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u=i=>v.getUint32(i,true)
 if(v.byteLength<364||u(0)!==0x01020304||u(72)!==0x08e8c243)throw Error('footprint.sav')
 const base=u(244),count=u(base),last=u(76)
 if(base<256||count!==153600||base+4+4*count>v.byteLength||last>count)throw Error('footprint.sav')
 const data=new Uint32Array(count)
 for(let i=0;i<count;i++)data[i]=u(base+4+i*4)
 const end=Math.min(last+1,count)
 const full=data[count-1]!==0&&end<count
 const words=full?[...data.subarray(end),...data.subarray(0,end)]:Array.from(data.subarray(0,end))
 if(!words.some(Boolean))return []
 return words
}
function analyzeTrail(words){
 let km=0,dead=0,jumps=0,prev
 const points=words.map(w=>{
  const x=((w>>>6)&8191)*(w&32?-1:1),y=(w>>>20)*(w&524288?1:-1),l=[1,0,2,-1][w>>>3&3]
  const gap=!prev||!!(prev.flags&6)||prev.l!==l||l<0
  if(!gap)km+=Math.hypot(x-prev.x,y-prev.y)/1000
  if(w&2)dead++
  if(w&4)jumps++
  return prev={x,y,l,flags:w&6,gap,km}
 })
 return {points,km,dead,jumps}
}
if(typeof module!='undefined')module.exports={readTrail,analyzeTrail}
