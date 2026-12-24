(() => {
  const dock = document.createElement('footer')
  document.body.append(dock)
  const side = $('#side')
  const shade = document.createElement('div')
  shade.id = 'shade'
  side.before(shade)
  const icons = {
    map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16',
    filters: 'M3 7h5m4 0h9M3 17h10m4 0h4 M8 5h4v4H8z M13 15h4v4h-4z',
    journal: 'M5 3h14v18H5z M9 8h6M9 12h6M9 16h3',
    stats: 'M4 20v-7h3v7z M11 20V4h3v16z M18 20V9h3v11z',
    sync: 'M3 9a9 9 0 0 1 16-3l2 3m0-6v6h-6 M21 15a9 9 0 0 1-16 3l-2-3m0 6v-6h6'
  }
  const labels = ['Карта|Map','Фильтры|Filters','Задания|Quests','Прогресс|Progress','Сверка|Sync']
  const updateDock = () => {
    const current = dlg.open ? dlg.dataset.page : side.hidden ? 'map' : 'filters'
    for (const b of dock.children) b.setAttribute('aria-pressed', b.dataset.a === current)
  }
  function mobileLayout() {
    document.querySelector('[data-a=full]').setAttribute('aria-label',tr('На весь экран|Full screen'))
    const logo = document.querySelector("#head .logo")
    if (logo) logo.outerHTML = avatarSvg(P.avatar).replace("<svg ",'<svg class="logo" ')
    const search = $('#search')
    search.placeholder = tr('Поиск или X, Y|Search or X, Y')
    search.setAttribute('aria-label',search.placeholder)
    search.onfocus = () => { if (search.value) side.hidden = false }
    $('#head [data-a=settings]').setAttribute('aria-label',tr('Настройки|Settings'))
    dock.innerHTML = Object.entries(icons).map(([cmd,path],i) =>
      btn(cmd, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+tr(labels[i]))).join('')
    updateDock()
  }
  const originalLayout = layout
  layout = () => { originalLayout(); mobileLayout() }
  mobileLayout()
  const hideSheet = () => {side.hidden = true; $('#search').blur()}
  shade.onclick = hideSheet
  new MutationObserver(updateDock).observe(side,{attributes:true,attributeFilter:['hidden']})
  new MutationObserver(updateDock).observe(dlg,{attributes:true,attributeFilter:['open']})
  for (const sheet of [side,dlg,$('#panel')]) {
    const handle = document.createElement('div')
    handle.className = 'handle'
    const ensureHandle = () => { if (!sheet.contains(handle)) sheet.prepend(handle) }
    ensureHandle()
    new MutationObserver(ensureHandle).observe(sheet,{childList:true})
    let start
    sheet.addEventListener('pointerdown', e => {
      start = e.target === handle ? e.clientY : null
      if (start !== null) sheet.setPointerCapture(e.pointerId)
    })
    sheet.addEventListener('pointerup', e => {
      if (start !== null && e.clientY-start > 48) {
        if (sheet === side) hideSheet()
        else if (sheet === dlg) dlg.close()
        else closePanel()
      }
      start = null
    })
  }
  dlg.addEventListener('click', e => {
    if (e.target === dlg && e.clientY < dlg.getBoundingClientRect().top) dlg.close()
  })
  window.exitFullMap = () => {
    document.fullMap = false
    document.documentElement.classList.remove('mapOnly')
    resize()
  }
  function fullMap() {
    hideSheet()
    closePanel()
    document.fullMap = true
    document.documentElement.classList.add('mapOnly')
    if (!localStorage.getItem('fullHint')) {
      toast(tr('Для выхода используйте жест или кнопку «Назад»|Use Back to exit full screen'))
      localStorage.setItem('fullHint','1')
    }
    window.AtlasPc?.fullscreen(true)
    resize()
  }
  window.addEventListener('keydown',e => {
    if (document.fullMap && e.key==='Escape') {
      e.stopImmediatePropagation()
      exitFullMap()
      window.AtlasPc?.fullscreen(false)
    }
  },true)
  const desktopAction = action
  const allowed = new Set(('side close dismiss filter list fav more fold group dragon cat all none sets preset layer goto jump plus minus fit ruler finish copy journal stats settings').split(' '))
  action = value => {
    const cmd = value.split(':')[0]
    if (cmd === 'full') return fullMap()
    if (cmd === 'map') {
      hideSheet()
      closePanel()
      if (query || tab !== 'filter') desktopAction('filter')
      return
    }
    if (cmd === 'filters') {
      if (!side.hidden && tab === 'filter') return hideSheet()
      closePanel()
      side.hidden = false
      desktopAction('filter')
      return
    }
    if (['sync','settings','stats','journal'].includes(cmd)) {
      hideSheet()
      dlg.dataset.page = cmd
    }
    if (cmd === 'sync') {
      sync()
      return
    }
    if (!allowed.has(cmd) && !(tool === 'ruler' && ['pop','clear'].includes(cmd))) return
    if (['goto', 'jump', 'layer'].includes(cmd)) $('#side').hidden = true
    desktopAction(value)
  }
  // The desktop map also supports direct editing via secondary clicks.
  toggle = pin = () => {}
  const renderCard = card
  card = item => {
    renderCard(item)
    const note = $('#note')
    const guide = guides[item[0]]
    if (guide?.text) {
      const {text,url} = guide
      const section = document.createElement('section')
      section.className = 'guide'
      section.innerHTML = '<h3 class="gold">Как пройти</h3><ol>'+text.split(/(?<=\.)\s+/).map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol>'
      const link = document.createElement('a')
      link.href = url
      link.textContent = 'Источник · '+link.hostname.replace(/^www\./,'')+' ↗'
      if (url && link.protocol === 'https:') section.append(link)
      note.previousElementSibling.before(section)
    }
    $('#panel').scrollTop = 0
    note.readOnly = true
    note.hidden = !note.value
    note.oninput = null
  }
  // Map selection happens on pointerup. WebView may retarget the following
  // compatibility click to a button in the newly inserted sheet.
  let mapRelease = false
  window.addEventListener('pointerdown', () => { mapRelease = false }, true)
  window.addEventListener('pointerup', e => {
    mapRelease = e.target === cv && e.pointerType === 'touch'
  }, true)
  window.addEventListener('pointercancel', () => { mapRelease = false }, true)
  cv.addEventListener('touchend', e => {
    if (e.cancelable) e.preventDefault()
  }, {capture:true, passive:false})
  window.addEventListener('click', e => {
    if (!mapRelease || e.detail === 0) return
    mapRelease = false
    if (e.target === cv) return
    e.preventDefault()
    e.stopImmediatePropagation()
  }, true)
  const fingers = new Map()
  let previous = 0
  function pinch(event) {
    if (event.pointerType !== 'touch') return
    if (event.type === 'pointerdown') cv.setPointerCapture(event.pointerId)
    else if (!fingers.has(event.pointerId)) return
    fingers.set(event.pointerId, event)
    if (fingers.size >= 2) {
      event.stopImmediatePropagation()
      drag = null
      const [a,b] = fingers.values()
      const distance = Math.hypot(a.offsetX-b.offsetX, a.offsetY-b.offsetY)
      if (previous && distance && event.type === 'pointermove')
        zoom(P.z*distance/previous, (a.offsetX+b.offsetX)/2, (a.offsetY+b.offsetY)/2)
      previous = distance
    }
    if (event.type === 'pointerup' || event.type === 'pointercancel') {
      fingers.delete(event.pointerId)
      if (previous && fingers.size < 2) { previous = 0; save() }
    }
  }
  for (const type of ['pointerdown','pointermove','pointerup','pointercancel'])
    cv.addEventListener(type, pinch, true)
})()









