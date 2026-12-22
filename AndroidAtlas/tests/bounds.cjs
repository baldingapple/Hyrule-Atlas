const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const P={z:.08,x:0,y:0}, cv={}
const s={P,cv,devicePixelRatio:3.5,W:0,H:0,draw:()=>s.bounds.limit()}
vm.createContext(s)
vm.runInContext(fs.readFileSync('app/src/main/assets/bounds.js','utf8')+';this.bounds=mapBounds',s)
const b=s.bounds
s.W=s.H=undefined
b.limit()
assert.equal(P.z,.08)
Object.assign(P,{z:NaN,x:null,y:Infinity})
Object.assign(cv,{clientWidth:354,clientHeight:620})
b.resize()
assert.equal(P.z,b.fit())
assert.equal(P.x,0)
assert.equal(P.y,0)
let checks=0
function check(){
  assert(P.z>=b.fit())
  for(const [center,half,size] of [[P.x,6000,s.W],[P.y,5000,s.H]]){
    if(half*2*P.z<=size+1e-8)assert.equal(center,0)
    else assert(Math.abs(center)+size/(2*P.z)<=half+1e-7)
  }
  checks++
}
for(const [w,h] of [[354,613],[792,256],[354,792],[792,354],[600,500],[320,240],[1278,712]]){
  cv.clientWidth=w;cv.clientHeight=h;b.resize()
  for(P.l=0;P.l<3;P.l++){
    for(const z of [0.00001,b.fit(),b.fit()*1.25,b.fit()*2,.4,1,6,9]){
      for(const x of [-6000,6000]) for(const y of [-5000,5000]){
        Object.assign(P,{x,y,z});b.limit();check()
        b.zoom(z*.61,31,90);check()
        b.zoom(z*1.72,250,101);check()
      }
    }
    b.zoom(0,0,0);check()
    assert(P.overview)
    cv.clientWidth=h;cv.clientHeight=w;b.resize()
    assert.equal(P.z,b.fit());check()
    cv.clientWidth=w;cv.clientHeight=h;b.resize()
  }
}
console.log('PASS',checks,'viewport checks')

