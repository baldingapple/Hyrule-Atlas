const parseProfileSnapshot=(()=>{
  const strings = list => Array.isArray(list) && list.every(x => typeof x === 'string')
  const validPoint = point => Array.isArray(point) && point.slice(0,2).every(Number.isFinite) &&
    [0,1,2].includes(point[2])
  const dictionary = o => o && typeof o === 'object' && !Array.isArray(o)

  return raw => {
    const {v,id,profile:p,source} = JSON.parse(raw)
    if (v !== 1 || typeof id !== 'string' || !id || !source || !dictionary(p) ||
        typeof p.name !== 'string' || !p.name || ![p.done,p.notes,p.fav].every(dictionary) ||
        !strings(p.custom) || !p.custom.every(c => c.startsWith('@')) ||
        !Array.isArray(p.pins) || !p.pins.every(o => Array.isArray(o) && /^u[0-9]+$/.test(o[0]) &&
          (o[1] === 'pin' || p.custom.includes(o[1])) && validPoint([o[3],o[4],o[2]]) &&
          typeof o[6] === 'string' && typeof o[7] === 'string') ||
        !Array.isArray(p.route) || !p.route.every(validPoint) ||
        !Array.isArray(p.presets) || !p.presets.every(a => Array.isArray(a) && typeof a[0]==='string' && strings(a[1])) ||
        (p.opened != null && !strings(p.opened)) ||
        !Object.values(p.notes).every(n => typeof n === 'string')) throw Error('profile')
    return {id,source,p}
  }
})()
