try {
  function check(v,msg){if(!v)throw Error(msg)}
  let count=0
  for (const [id,g] of Object.entries(guides)) {
    const item=byId.get(id)
    check(item,'missing '+id)
    card(item)
    check($('#panel .guide a')?.href===g.url,'source '+id)
    check($('#panel [data-a=copy]').textContent.endsWith(item.slice(3,5).join(',  ')),'xy')
    count++
  }
  const sonapan = byId.get('0xadb1f1e4ece6556f')
  action('layer:0')
  card(sonapan)
  check($('#panel .guide') && $('#panel h2').textContent.includes(db.en?'Sonapan':'Сон-Апано'),'Sonapan')
  const root = $('#panel [data-a^="goto:"]')
  check(root,'root link')
  function pointer(node,name) {
    node.dispatchEvent(new PointerEvent(name,{bubbles:true,pointerType:'touch',pointerId:2}))
  }
  const click = node => node.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1}))
  pointer(cv,'pointerup')
  check(!click(root) && P.l===0,'synthetic click passed through')
  pointer(cv,'pointerup')
  pointer(root,'pointerdown')
  pointer(root,'pointerup')
  check(click(root) && P.l===2,'next independent tap blocked')
  action('layer:0')
  query='-100, 25, 800'
  check(!coordsQuery(),'third coordinate')
  query='-100, 25'
  check(coordsQuery()?.length===2,'pair')
  action('layer:1')
  P.x=150; P.y=-25; P.z=.7
  enabled.add('seed')
  const state=()=>JSON.stringify([P.x,P.y,P.z,P.l,...enabled])
  let start=state()
  document.querySelector('[data-a=full]').click()
  check(document.fullMap && start===state(),'enter')
  check(!$('#head').offsetWidth && !$('#tools').offsetWidth && !$('footer').offsetWidth,'chrome')
  paint()
  check(!$('#coords').textContent.includes('Z'),'status')
  zoom(.85); P.x+=37
  start=state()
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))
  check(!document.fullMap && state()===start && $('#head').offsetWidth,'exit')
  check(terrain.level()===Math.min(6,Math.ceil(Math.log2(.85*dpr*12032/564))),'zoom level')
  document.body.dataset.result='PASS XY full map, pan, zoom, state, guides '+count
} catch (e){ document.body.dataset.result='FAIL '+e.message }



