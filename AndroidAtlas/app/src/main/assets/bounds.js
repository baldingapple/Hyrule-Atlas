// Geometry is in CSS pixels. Device pixels are used only for the canvas backing store.
const mapBounds = (() => {
  const fit = () => Math.min(W / 12000, H / 10000)
  function constrain(center, half, viewport) {
    const reach = half - viewport / (2 * P.z)
    return reach <= 1e-8 ? 0 : Math.max(-reach, Math.min(reach, center))
  }
  function limit() {
    if (!P || !(W > 0 && H > 0)) return
    const min = fit()
    if (!Number.isFinite(P.x)) P.x = 0
    if (!Number.isFinite(P.y)) P.y = 0
    P.z = Number.isFinite(P.z) ? Math.max(min, Math.min(P.z, 6)) : min
    P.overview = P.z <= min
    P.x = constrain(P.x, 6000, W)
    P.y = constrain(P.y, 5000, H)
  }
  function resize() {
    const width = cv.clientWidth, height = cv.clientHeight
    if (!width || !height) return
    const wasFit = P.overview && (!W || !H || P.z <= fit()+1e-10)
    if (W !== width || H !== height) drag=null
    W = width
    H = height
    dpr = devicePixelRatio
    if (wasFit) P.z = fit()
    const w = Math.round(W*dpr), h = Math.round(H*dpr)
    if (cv.width !== w) cv.width=w
    if (cv.height !== h) cv.height=h
    draw()
  }
  function zoom(n,x,y) {
    if (!(W>0 && H>0 && Number.isFinite(n))) return
    const z = Math.max(fit(), Math.min(6,n))
    if (z === P.z) return
    const delta = 1/P.z - 1/z
    P.x += (x-W/2)*delta
    P.y -= (y-H/2)*delta
    P.z = z
    draw()
  }
  function begin(c) {
    c.save()
    c.setTransform(1,0,0,1,0,0)
    c.fillStyle='#000'
    c.fillRect(0,0,cv.width,cv.height)
    // Use identical pixel boundaries for the terrain, labels and all overlays.
    const left=Math.round(X(-6000)*dpr), top=Math.round(Y(5000)*dpr)
    const right=Math.round(X(6000)*dpr), bottom=Math.round(Y(-5000)*dpr)
    c.beginPath()
    c.rect(left,top,right-left,bottom-top)
    c.clip()
    c.setTransform(dpr,0,0,dpr,0,0)
  }
  function inside(x,y) {
    return x>=X(-6000) && x<=X(6000) && y>=Y(5000) && y<=Y(-5000)
  }
  return {constrain,fit,limit,resize,zoom,begin,inside}
})()

