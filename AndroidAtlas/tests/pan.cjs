const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const code = fs.readFileSync(process.argv[2] || 'app/build/generated/atlas/app.js', 'utf8')
const source = code.slice(code.indexOf('const X=x=>'),code.indexOf('function statusAt'))
const visible = [['a','town',0,1,1], ['b','town',0,33,32], ['c','town',0,42,45]]
const state = {
  db:{size:15,cluster:true,alpha:100}, P:{x:0,y:0,z:1,l:0,done:{},fav:{},route:[]},
  visible, W:350,H:620,dpr:3.5, mapBounds:{begin(){},limit(){}},terrain:{render(){}},backgrounds:[{}], ctx:new Proxy({},{get:()=>()=>{}}),
  color:()=>'',sym:()=>'',tool:'',selected:'',byId:new Map(),focusPoint:null,$:()=>({}),statusAt:()=>{}
}
vm.createContext(state)
vm.runInContext(source,state)
for(let i=-174;i<=175;i++) {
  state.P.x=i
  state.P.y=i%53
  state.paint()
  const group=state.hits.find(h=>h.v[0][0]==='a')
  assert.equal(group?.v.map(o=>o[0]).join(','),'a,b','pan x='+i)
}
state.db.cluster=false
state.P.x=0
state.paint()
assert.equal(state.hits.length,3)
console.log('PASS: 350 pan positions including boundaries, plus ungrouped mode')


