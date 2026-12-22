const fs=require('node:fs'),vm=require('node:vm')
const P={z:1,x:0,y:0,l:0}
const env={P,W:1240/3.5,H:2772/3.5,dpr:3.5,X:v=>v,Y:v=>v,Image:class {constructor(){this.naturalWidth=564}}}
const code=fs.readFileSync('app/src/main/assets/tiles.js','utf8').replace('return {render,ready,level}','return {render,ready,level,count:()=>cache.size}')
const t=vm.runInNewContext(code+';terrain',env)
let peak=0
for(let i=0;i<600;i++){
  P.z=.03*Math.pow(200,(i%100)/99)
  P.l=Math.floor(i/100)%3
  P.x=3200*Math.sin(i/50);P.y=3800*Math.cos(i/60)
  t.render(new Proxy({},{get:()=>()=>{}}))
  peak=Math.max(peak,t.count())
}
console.log('600 frames, peak retained tiles',peak,'estimated RGBA MiB',peak*564*564*4/1048576)
