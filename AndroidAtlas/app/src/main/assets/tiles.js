// 36,000 x 30,000 pixels, centred in a padded 36,096-square pyramid.
const terrain = (() => {
 const folders = ['surface','sky','depths']
 const cache = new Map()
 const half = 6016, side = half*2, tile = 564
 let active = new Set(), missing = new Set()
 function request(key){
   let img = cache.get(key)
   if(img) cache.delete(key)
   else {
     img = new Image()
     img.decoding = 'async'
     img.onload = () => { if(active.has(key)) draw() }
     img.onerror = () => {
       if(!missing.size) toast(tr('Нет части карты. Проверьте карту в центре обновлений.|Map tile missing. Check the tiles folder.'))
       missing.add(key)
     }
     img.src = 'https://tiles.atlas.invalid/'+mapHash+'/tiles/'+key+'.jpg'
   }
   cache.set(key,img)
   return img
 }
 function level(){
   return Math.min(6, Math.max(0, Math.ceil(Math.log2(P.z*dpr*side/tile))))
 }
 function view(lod,visit){
   const count=1<<lod, span=side/count
   const firstX=Math.max(0,Math.floor((half+P.x-W/(2*P.z))/span))
   const firstY=Math.max(0,Math.floor((half-P.y-H/(2*P.z))/span))
   const lastX=Math.min(count-1,Math.floor((half+P.x+W/(2*P.z))/span))
   const lastY=Math.min(count-1,Math.floor((half-P.y+H/(2*P.z))/span))
   for(let j=firstY;j<=lastY;j++) for(let i=firstX;i<=lastX;i++){
     const key=folders[P.l]+'/'+lod+'/'+i+'_'+j
     visit(key,i,j,span)
   }
 }
 function render(c){
   if(!mapHash)return
   const target=level()
   active=new Set()
   const fallback=new Set()
   view(target,(key,i,j)=>{
     if(!cache.get(key)?.naturalWidth && target>1)
       fallback.add(folders[P.l]+"/"+(target-1)+"/"+(i>>1)+"_"+(j>>1))
   })
   c.save()
   c.beginPath()
   c.rect(X(-6000),Y(5000),12000*P.z,10000*P.z)
   c.clip()
   c.imageSmoothingEnabled=true
   c.imageSmoothingQuality='medium'
   // Shared device-pixel edges avoid thin seams at fractional zoom.
   const edge=v=>Math.round(v*dpr)/dpr
   for(let lod=0;lod<=target;lod++){
     view(lod,(key,i,j,span)=>{
       if(lod!==target && lod!==0 && !fallback.has(key))return
       active.add(key)
       const image=request(key)
       if(!image?.naturalWidth)return
       let x=edge(X(i*span-half)),y=edge(Y(half-j*span))
       c.drawImage(image,x,y,edge(X((i+1)*span-half))-x,edge(Y(half-(j+1)*span))-y)
     })
   }
   c.restore()
   if(cache.size>48)for(const key of cache.keys()){
     if(!active.has(key))cache.delete(key)
     if(cache.size<=48)break
   }
 }
 async function ready(){
   let tasks=[]
   view(level(),key=>tasks.push(request(key).decode()))
   await Promise.all(tasks)
   if(!tasks.length||missing.size)throw Error('Tile coverage')
 }
 return {render,ready,level}
})()



