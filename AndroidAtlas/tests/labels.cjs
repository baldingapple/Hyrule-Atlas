const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const code = fs.readFileSync(process.argv[2] || 'app/build/generated/atlas/app.js', 'utf8')
const source = code.slice(code.indexOf('const X=x=>'),code.indexOf('function statusAt'))
const labels = []
const ctx = new Proxy({
  measureText:t=>({width:t.length*9}),
  fillText:(t,x,y)=>labels.push([t,x,y])
},{get:(target,key)=>target[key] || (()=>{})})
const state = {
  db:{size:15,labels:true},P:{x:0,y:0,z:1,l:0,done:{},fav:{},route:[]},
  byCat:{region:[['A','region',0,0,0]],town:[['B','town',0,100,0],['C','town',0,200,0]],
    place:[['D','place',0,200,100],['E','place',1,200,0]]},
  title:o=>o[0],visible:[],W:350,H:620,dpr:3.5,mapBounds:{begin(){},limit(){}},terrain:{render(){}},backgrounds:[{},{},{}],ctx,
  tool:'',selected:'',byId:new Map(),focusPoint:null,$:()=>({}),statusAt:()=>{}
}
vm.createContext(state)
if(code.includes('atlasLabels(')) vm.runInContext(fs.readFileSync('app/src/main/assets/labels.js','utf8'),state)
vm.runInContext(source,state)
function paint(x,y=0) {
  Object.assign(state.P,{x,y})
  labels.length=0
  state.paint()
  return labels.map(([t])=>t)
}
for (let x=40;x<=240;x+=0.5) {
  const names=paint(x, Math.sin(x)*180)
  assert.ok(names.includes('C')&&!names.includes('B'),'pan x='+x+' labels='+names)
}
assert.ok(paint(176).includes('A'),'partially visible label')
state.P.z=.4
assert.ok(!paint(100).includes('D'))
state.P.z=2
assert.ok(paint(100).includes('B'))
state.P.l=1
assert.deepEqual(paint(200),['E'])
state.db.labels=false
assert.deepEqual(paint(200),[])
console.log('PASS: 401 positions, edge clipping, zoom, layers and visibility')



