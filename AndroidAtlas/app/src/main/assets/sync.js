(() => {
  const bridge = window.AtlasPc
  let pending = false
  let message = ''
  function applySnapshot(raw) {
    const {id,source,p}=parseProfileSnapshot(raw)
    const same = db.remote?.id === id && db.remote?.source === source
    if (db.remote && !same && !confirm(tr('Заменить локальную копию профиля |Replace local profile ')+
        '«'+P.name+'» → «'+p.name+'»?')) return tr('Обновление отменено|Update cancelled')
    const profile = fresh(P.localStyle || same ? P.name : p.name)
    profile.avatar=avatarKey(P.localStyle || same ? P.avatar : p.avatar)
    profile.localStyle=!!P.localStyle
    for (const key of ['done','fav','notes','custom','pins','route','presets','opened','time','date'])
      if (p[key] != null) profile[key] = p[key]
    if (same) {
      for (const key of ['x','y','z','l','mode','dragons','overview']) profile[key] = P[key]
      profile.show = [...enabled]
      if(P.switchData){
        profile.hero=P.hero
        profile.switchData=P.switchData
        switchWifi.merge(profile,P.switchData)
      }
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
    show('<h2>'+tr('Сверка|Sync')+'</h2>'+switchWifi.controls(pending)+'<hr><h3>'+tr('Синхронизация с ПК|PC sync')+'</h3><p>'+label+'</p>'+
      '<p>'+tr('Подключите телефон и ПК к одной домашней сети. На ПК включите обмен для нужного профиля.|Use the same home network and enable sharing for the selected PC profile.')+'</p>'+
      (paired ? button('fetch','Синхронизировать|Sync now','primary') : '')+
      button('scan',paired ? 'Сканировать новый QR-код|Scan new QR code' : 'Сканировать QR-код|Scan QR code',paired?'':'primary')+
      button('image','Выбрать QR-код из изображения|Open QR image')+
      (paired ? button('forget','Отключить ПК|Disconnect PC','flat') : '')+
      '<p role="status" class="accent">'+esc(bridge ? message : tr('Откройте в приложении Android|Open in the Android app'))+'</p>')
    switchWifi.bind()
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





