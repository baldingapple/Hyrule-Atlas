try {
  function verify(value,reason) { if (!value) throw Error(reason) }
  const sample = fresh('Тест')
  sample.notes.a = 'проверка'
  sample.pins.push(['u123','pin',0,10,20,null,'лес','лес','',0])
  sample.route.push([10,20,0])
  const send = (profile,id='first') => pcResult('profile', JSON.stringify({v:1,id,source:'test',profile}))
  action('sync')
  verify(dlg.querySelector('[data-pc=scan]'),'scan button missing')
  send(sample)
  verify(P.notes.a === 'проверка' && db.remote.id === 'first','initial import')
  P.z = 0.53
  enabled = new Set(['pin'])
  sample.done.a = true
  send(sample)
  verify(P.z === 0.53 && P.done.a && P.show.join() === 'pin','refresh')
  const good = localStorage.getItem('atlas')
  send({...sample, pins:[null]})
  verify(localStorage.getItem('atlas')===good && P.done.a, 'bad data')
  window.confirm=()=>false
  send(fresh('Другой'),'next')
  verify(localStorage.getItem('atlas')===good,'cancel')
  pcResult('error','offline')
  verify(localStorage.getItem('atlas')===good,'network error')
  window.confirm=()=>true
  send(fresh('Другой'),'next')
  verify(P.name==='Другой' && !P.done.a,'switch')
  P.name='Локальный'; P.localStyle=true; P.avatar='leaf'
  const renamed=fresh('ПК'); renamed.avatar='sword'; renamed.done.other=true
  send(renamed,'next')
  verify(P.avatar==='leaf' && P.name==='Локальный' && db.remote.id==='next' && P.done.other,'local identity')
  localStorage.removeItem('atlas')
  document.body.dataset.result += ' SYNC_OK'
} catch(e) { document.body.dataset.result = 'FAIL '+String(e) }

