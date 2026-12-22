(() => {
  const bridge = window.AtlasPc
  let pending = false
  let message = ''
  const strings = list => Array.isArray(list) && list.every(x => typeof x === 'string')
  const validPoint = point => Array.isArray(point) && point.slice(0,2).every(Number.isFinite) &&
    [0,1,2].includes(point[2])
  const dictionary = o => o && typeof o === 'object' && !Array.isArray(o)

  function applySnapshot(raw) {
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
    const same = db.remote?.id === id && db.remote?.source === source
    if (db.remote && !same && !confirm(tr('Заменить локальную копию профиля |Replace local profile ')+
        '«'+P.name+'» → «'+p.name+'»?')) return tr('Обновление отменено|Update cancelled')
    const profile = fresh(p.name)
    for (const key of ['done','fav','notes','custom','pins','route','presets','opened','time','date'])
      if (p[key] != null) profile[key] = p[key]
    if (same) {
      for (const key of ['x','y','z','l','mode','dragons','overview']) profile[key] = P[key]
      profile.show = [...enabled]
    }
    const next = {...db,index:0,profiles:[profile],remote:{source,id,at:Date.now()}}
    const before = db
    try {
      init(next)
      if (dlg.open && document.querySelector("#questOptions")) listQuests()
      localStorage.setItem('atlas',JSON.stringify(next))
    } catch (error) {
      init(before)
      throw error
    }
    return tr('Профиль обновлён|Profile updated')
  }

  window.sync = () => {
    const paired = bridge?.paired()
    const label = db.remote ? esc(P.name)+' · '+new Date(db.remote.at).toLocaleString() :
      tr('Пока нет загруженного профиля|No downloaded profile')
    const button = (cmd,title,cls='') => '<button class="fill '+cls+'" data-pc="'+cmd+'" '+
      (pending || !bridge ? 'disabled' : '')+'>'+tr(title)+'</button>'
    show('<h2>'+tr('Синхронизация с ПК|PC sync')+'</h2><p>'+label+'</p>'+
      '<p>'+tr('Подключите телефон и ПК к одной домашней сети. На ПК включите обмен для нужного профиля.|Use the same home network and enable sharing for the selected PC profile.')+'</p>'+
      (paired ? button('fetch','Синхронизировать|Sync now','primary') : '')+
      button('scan',paired ? 'Сканировать новый QR-код|Scan new QR code' : 'Сканировать QR-код|Scan QR code',paired?'':'primary')+
      button('image','Выбрать QR-код из изображения|Open QR image')+
      (paired ? button('forget','Отключить ПК|Disconnect PC','flat') : '')+
      '<p role="status" class="accent">'+esc(bridge ? message : tr('Откройте в приложении Android|Open in the Android app'))+'</p>')
    for (const b of dlg.querySelectorAll('[data-pc]')) b.onclick = () => {
      const cmd = b.dataset.pc
      if (cmd === 'forget' && !confirm(tr('Удалить подключение? Копия останется на телефоне.|Disconnect? The offline copy will remain.'))) return
      pending = true
      message = tr('Подождите…|Please wait…')
      sync()
      bridge.request(cmd)
    }
  }
  window.pcResult = (kind,data) => {
    pending = false
    try {
      if (kind === 'profile') message = applySnapshot(data)
      else if (kind === 'paired') message = tr('ПК подключён. Нажмите «Синхронизировать».|PC paired. Tap Sync now.')
      else if (kind === 'forgot') message = tr('ПК отключён|PC disconnected')
      else message = data
    } catch {
      message = tr('Не удалось сохранить профиль. Проверьте формат и свободное место.|Cannot save profile. Check format and available space.')
    }
    if (dlg.open && dlg.dataset.page === 'sync') sync()
    else toast(message)
  }
})()



