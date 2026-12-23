try{
  const check=(v,m)=>{if(!v)throw Error(m)}
  const press=cmd=>document.querySelector('[data-cmd="'+cmd+'"]').click()
  const db=()=>JSON.parse(localStorage.atlas)
  if(['ru','style','skipnew','import','center'].includes(scenario))press('ru')
  if(['ru','en'].includes(scenario))check(document.documentElement.lang===scenario,'language')
  if(scenario==='import'){press('import');check(document.querySelector('[data-source=pc]').ariaPressed==='true','import')}
  if(scenario==='import'){
    window.AtlasPc.paired=()=>true
    window.AtlasPc.request=cmd=>{if(cmd==='fetch')pcResult('profile',JSON.stringify({v:1,id:'example',source:'sample',profile:{...db().profiles[0],name:'Импорт',avatar:'bow',done:{demo:true}}}))}
    refreshUpdates()
    document.querySelector('[data-action=fetch]').click()
    check(db().profiles[0].name==='Импорт'&&db().profiles[0].done.demo&&db().remote.id==='example','profile import')
  }
  if(['style','skipnew','center'].includes(scenario)){
    press('style')
    if(scenario==='style'){document.querySelector('[data-icon=crystal]').click()}
    else {press('skip');check(db().profiles[0].name==='01'&&db().profiles[0].avatar==='compass','skip new')}
  }
  if(scenario==='old')check(document.querySelector('#existingName').textContent==='Лина','old name')
  if(scenario==='skip'){press('skip');check(JSON.stringify(db())===JSON.stringify(old),'changed old')}
  if(scenario==='edit'){
    press('style')
    document.querySelector('[data-icon=sword]').click()
    const n=document.querySelector('input');n.value='Мира';n.dispatchEvent(new Event('input'))
    press('save')
    Object.assign(old.profiles[0],{name:'Мира',avatar:'sword',localStyle:true})
    check(JSON.stringify(db())===JSON.stringify(old),'edit')
  }
  if(scenario==='again')check(document.querySelector('#welcome').hidden,'repeated')
  if(['again','skip','import','edit','center','skipnew'].includes(scenario))check(!document.querySelector('#center').hidden&&document.querySelectorAll('article').length===4,'center')
  check(document.documentElement.scrollWidth<=innerWidth,'overflow')
  document.body.dataset.result='PASS '+scenario
}catch(e){document.body.dataset.result='FAIL '+scenario+' '+e.message}

