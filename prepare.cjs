const fs=require('fs'), loc=require('./raw/locations'), names=require('./raw/names'),ru={},out=[],seen=new Set()
for(const file of ['Npc','Boss','PictureBook','PouchContent','Location']){
 let s=fs.readFileSync('raw/'+file+'.csv','utf8')
 for(let [,key,t] of s.matchAll(/^([\w-]+),"([\s\S]*?)"\r?$/gm)){
 if(file!='Location'&&!key.endsWith('_Name'))continue
 t=t.replaceAll('""','"').replace(/\x0eÉ\t..?/g,'').replace(/\x0eÉ\n(.)((?:.|\n))([\s\S]*)/,(_,a,n,v)=>v.slice(0,n.charCodeAt(0)/2)).trim()
 if(/^[А-ЯЁа-яё«0-9]/.test(t)&&!/[^\p{Script=Cyrillic} \d.,!«»—–­‑'’():№?-]/u.test(t)&&t.length<75)ru[key.replace(/_Name$/,'')]=t
 }
}
const dictionary=Object.fromEntries(Object.entries(names).filter(([a,b])=>ru[a]&&b).map(([a,b])=>[b,ru[a]]))
function translated(n,v,c){
 if(/^Obj_MineralGrain/.test(n))return 'Минералы'
 const overrides={old:'Старая карта',device:'Раздатчик устройств',sage:'Воля мудреца',frog:'Пещерная пипа'}
 if(overrides[c])return overrides[c]
 let name=names[n]||v.name||'',base=name.replace(/ x[0-9]+$/,'')
 return ru[n]||(dictionary[base]?dictionary[base]+name.slice(base.length):null)
}
const zones=Object.values(require('./raw/MapTower')).flat().map(x=>[x.properties.towerNum,x.coordinates[0].map(([x,y])=>[Math.round(x),-Math.round(y)])])
function inside(x,y,p){let ok=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let [a,b]=p[i],[c,d]=p[j];if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)ok=!ok}return ok}
function add(c,l,p,r,e,k,id=p.hash){
 if(!id||seen.has(id))return
 seen.add(id)
 let x=Math.round(p.y),y=Math.round(p.x),z=Math.round(p.z),a=zones.find(([n,v])=>inside(x,y,v))
 out.push([id,c,l,x,y,z,r||'',e||'',k||'',a?.[0]||0])
}
loc.surface.push({raw:'Tower14',name:'Mount Lanayru Skyview Tower',locations:[require('./raw/surface').FldObj_CannonLauncher_A_01.locations.find(p=>p.y>3500&&p.x<0)]})
for(let layer of ['surface','sky','depths','cave']){
 let l=layer=='cave'?0:['surface','sky','depths'].indexOf(layer)
 for(let {name,raw:k,locations,type} of loc[layer]||[]){
 if(k=="Tower14"&&l==1)continue
 if(/^Dungeon\d+$/.test(k)&&type!='LocationMarker')continue
 let c=/^Dungeon\d+$/.test(k)?'shrine':/^CheckPoint/.test(k)?'root':/^Tower\d/.test(k)?'tower':k=='Well_0043B'||/^Cave_/.test(k)?'cave':/^Well_/.test(k)?'well':/^DragonTears/.test(k)?'tear':/^DeepHole/.test(k)?'hole':/^Shop/.test(k)?'shop':/Stable$/.test(name)?'stable':/Village$| Town$|City$|Lookout Landing$|Domain$/.test(name)?'town':/^MapRegion/.test(k)?'region':'place'
 if(name.endsWith('Chasm'))c='hole'
 if(c=='place'&&!name)continue
 if(["town","stable","place"].includes(c)&&out.some(o=>o[2]==l&&o[8]==k))continue
 for(let p of locations.slice(0,["town","stable","place"].includes(c)?1:undefined))add(c,l,p,ru[k],name||k.match(/\d+$/)?.[0],k)
 }
 for(let [key,v] of Object.entries(require('./raw/'+layer))){
 let [a,b]=key.split(' : '),c=/^Npc_HiddenKorok/.test(a)?'seed':a=='KorokCarryPassenger_Pair'?'pair':a=='Npc_CraftSignboard001'?'sign':/^RBox_/.test(a)?'device':/^TBox/.test(a)?(/^Armor/.test(b)?'armor':/^Weapon/.test(b)?'weapon':/^Obj_SageWill/.test(b)?'sage':/^Obj_TreasureMap/.test(b)?'old':'chest'):/^Enemy_CaveMaster/.test(a)?'frog':/^Enemy_Lynel/.test(a)?'lynel':/^Enemy_(Golem(?!_Little)|Giant|Zonau_BlockMaster|Sandworm|Mogurudo(?!_Baby)|Drake)/.test(a)?'boss':/^Enemy_/.test(a)?'enemy':/^Animal_/.test(a)?'animal':/^Item_(Plant|Fruit|Mushroom|Insect|Fish|Meat|Material|Ore)|^Obj_Mineral/.test(a)?'resource':/^Weapon_/.test(a)?'gear':/^Npc_/.test(a)?'npc':null
 if(!c)continue
 let n=a.startsWith('TBox')?b:a
 for(let p of v.locations)add(c,l,p,(c=='seed'?p.id:null)||translated(n,v,c)||p.id,names[n]||v.name||p.id||(/^Obj_MineralGrain/.test(n)?'Minerals':''),c=='frog'?b:a)
 }
}
console.log(out.length,Object.fromEntries(Object.entries(Object.groupBy(out,p=>p[1])).map(([k,v])=>[k,[v.length,v.filter(p=>p[6]).length]])),out.filter(p=>p[1]=='tower').map(p=>p[6]))
const roots=out.filter(o=>o[1]=='root')
for(const o of out.filter(o=>o[1]=='shrine')){
 o[2]=roots.some(r=>Math.hypot(o[3]-r[3],o[4]-r[4])<26)?0:1
}
const ground=out.filter(o=>o[1]=='shrine'&&!o[2])
if(ground.length!==120||roots.some(r=>ground.filter(o=>Math.hypot(o[3]-r[3],o[4]-r[4])<26).length!==1))throw Error('Missing link')
let folder='raw/totk-resources-HEAD/text/'
function questTitle(lang,f){
 let name=fs.readFileSync(folder+lang+'/ChallengeMsg/'+f,'utf8').match(/^Name,"(.*)"$/m)?.[1]
 return name?.replace(/\x0eÉ\t../g,'').replaceAll('""','"')||f.slice(5,-4)
}
const quests=fs.readdirSync(folder+'EUru/ChallengeMsg').filter(f=>f.startsWith('Info_')).map(f=>[f.slice(5,-4),questTitle('EUru',f),questTitle('EUen',f)])
console.log(quests.length,quests.filter(q=>q[0]==q[1]||q[0]==q[2]||q.join('').includes('É')).length)
const tracks=[...fs.readFileSync('raw/guide.html','utf8').matchAll(/\{"k":"0x[^}]+\}/g)].map(m=>JSON.parse(m[0])).map(o=>[o.g,['surface','sky','depths'].indexOf(o.layer),o.x,o.y])
if(tracks.length!=120)throw Error('routes')
fs.writeFileSync('Atlas/data.js','const tracks='+JSON.stringify(tracks)+',quests='+JSON.stringify(quests)+',zones='+JSON.stringify(zones)+', records='+JSON.stringify(out))

