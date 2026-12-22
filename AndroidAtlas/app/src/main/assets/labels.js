// Choose labels for the entire layer, independently of the visible rectangle.
// Only their positions change while dragging. The canvas clips partial glyphs.
const atlasLabels = (() => {
  let cache
  function layout(c, z) {
    const labels = [], bands = new Map()
    const categories = z > .46 ? ['region','town','place'] : ['region','town']
    for (const category of categories) {
      const font = category === 'region' ? 'bold 18px Georgia' : 'italic bold 14px Georgia'
      c.font = font
      for (const point of byCat[category] || []) {
        if (point[2] !== P.l) continue
        const x = point[3]*z, y = point[4]*z, band = Math.floor(y/31)
        const text = title(point)
        const half = Math.max(77.5, c.measureText(text).width/2 + 6)
        let blocked = false
        for (let b=band-1; b<=band+1; b++) {
          if (bands.get(b)?.some(a => Math.abs(a.y-y)<31 && Math.abs(a.x-x)<a.half+half)) {
            blocked=true
            break
          }
        }
        if (blocked) continue
        if (!bands.has(band)) bands.set(band,[])
        bands.get(band).push({x,y,half})
        labels.push({point,font,text,half})
      }
    }
    return {labels,z,layer:P.l,en:db.en,data:byCat}
  }
  return (c,z) => {
    if (!cache || cache.z!==z || cache.layer!==P.l || cache.en!==db.en || cache.data!==byCat)
      cache=layout(c,z)
    c.lineWidth=3
    c.strokeStyle='#102427ef'
    c.fillStyle='#ffefc2'
    for (const {point,text,font,half} of cache.labels) {
      const x=Math.round(X(point[3])*dpr)/dpr
      const y=Math.round((Y(point[4])+26)*dpr)/dpr
      if (x < -half || x > W+half || y < -24 || y > H+24) continue
      c.font=font
      c.strokeText(text,x,y)
      c.fillText(text,x,y)
    }
  }
})()
