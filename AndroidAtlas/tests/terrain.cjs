const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
function renderer(path) {
  const keys = new Map()
  class Image {
    set src(url) { this.url=url; this.naturalWidth=564; keys.set(url,1) }
  }
  const P = {x:-250,y:200,z:.165,l:0}
  const W=354,H=720,dpr=3.5
  const context = {Image,P,W,H,dpr,X:x=>(x-P.x)*P.z+W/2,Y:y=>(P.y-y)*P.z+H/2}
  const terrain=vm.runInNewContext(fs.readFileSync(path,'utf8')+';terrain',context)
  return (z,l,x,y) => {
    Object.assign(P,{z,l,x,y})
    const frames=[]
    const c = new Proxy({drawImage:(img,...rect)=>frames.push([img.url,...rect])},{get:(t,k)=>t[k]||(()=>{})})
    terrain.render(c)
    const lod=terrain.level()
    return frames.filter(a=>a[0].includes('/'+lod+'/'))
  }
}
const desktop=renderer('../Versions/0.1.6/tiles.js')
const mobile=renderer('app/src/main/assets/tiles.js')
let total=0
for(const z of [.01,.03,.05,.08,.165,.33,.62,.9,1,2,4,6]) for(const layer of [0,1,2]) {
  for(const [x,y] of [[-250,200],[5999,4999],[-5600,-4100],[1345,-1345]]) {
    const actual=mobile(z,layer,x,y)
    assert.ok(actual.length)
    assert.deepEqual(actual,desktop(z,layer,x,y))
    total++
  }
}
console.log('PASS matching PC tile names and pixel boundaries in',total,'views')
