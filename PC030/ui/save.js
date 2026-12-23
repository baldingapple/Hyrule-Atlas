// MurmurHash3 x86/32 for the game's ASCII field names.
function field(s){
 let h=0,m=Math.imul,r=(v,n)=>v<<n|v>>>(32-n)
 for(let i=0;i<s.length;i+=4){
  let k=s.charCodeAt(i)|s.charCodeAt(i+1)<<8|s.charCodeAt(i+2)<<16|s.charCodeAt(i+3)<<24
  h^=m(r(m(k,0xcc9e2d51),15),0x1b873593)
  if(i+4<=s.length)h=m(r(h,13),5)+0xe6546b64
 }
 h^=s.length;h=m(h^h>>>16,0x85ebca6b);h=m(h^h>>>13,0xc2b2ae35);return (h^h>>>16)>>>0
}
function parseSave(buf){
 const v=new DataView(buf),u=i=>v.getUint32(i,true),t=new Map,g=new Set,found=[],opened=[]
 if(buf.byteLength<56||u(0)!==0x01020304)throw Error('progress.sav')
 let ptr=0
 for(let i=40;i+8<=buf.byteLength;i+=8){
  let k=u(i),n=u(i+4)
  if(k===0xa3db7114){if(n>=i+8)ptr=n;break}
  if(!t.has(k))t.set(k,n)
 }
 if(!ptr||ptr+8>buf.byteLength)throw Error('GUID')
 for(let i=ptr;;i+=8){let id=v.getBigUint64(i,true);if(!id)break;g.add(id)}
 const prefix={tower:'IsOpenCannon.',root:'ArrivalPointState.',shrine:'DungeonState.',well:'IsVisitLocation.',cave:'IsVisitLocation.',hole:'IsVisitLocation.',place:'IsVisitLocation.',stable:'IsVisitLocation.',town:'IsVisitLocation.',tear:'Complete_',frog:'IsGetCaveMasterMedal.',boss:'IsDefeatBossEnemy.',seed:'IsAppearKorok.',pair:'KorokCarryProgress.'}
 let supported=0
 for(let [id,c,,,,,,,k] of records){
  if(['chest','armor','weapon','sage','sign'].includes(c)){if(g.has(BigInt(id)))found.push(id);continue}
  if(!prefix[c])continue
  let val=t.get(field(prefix[c]+(['boss','seed','pair'].includes(c)?BigInt(id):k)))
  if(val===undefined)continue
  supported++
  if(c=='shrine'&&[404286466,2121473774].includes(val))opened.push(id)
  if(c=='root'?val==404286466:['shrine','pair'].includes(c)?val==1654019904:val)found.push(id)
 }
 for(let [key] of quests)if(t.get(field('Step_'+key))===field('Complete'))found.push('q'+key)
 if(!supported)throw Error('TOTK')
 let p=t.get(field('PlayerStatus.SavePos')),pos
 if(p&&p+12<=buf.byteLength){
  let [x,y,z]=[0,4,8].map(i=>v.getFloat32(p+i,true))
  if(Math.abs(x)<6000&&Math.abs(z)<5000&&Math.abs(y)<5000&&(x||z||y))pos=[Math.round(x),Math.round(-z),Math.round(y-106)]
 }
 return {found,opened,pos,time:t.get(0xe573f564)||0}
}
if(typeof module!='undefined')module.exports={field,parseSave}
