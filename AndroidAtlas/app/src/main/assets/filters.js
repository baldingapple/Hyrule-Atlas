(() => {
  const main = new Set(('MainChallenge LookingForLightSpot GOToTheCastleOfHyrule HyruleCastleIncident SurveyOfFourVillages GetCamera GroundPaintingAir01 MemoryOfTheDragon DeepHoleSurvey2 SageOfWind SageOfFire CleanStatue SageOfZora RepairArmor DividedSlate WaterBridgePlace SageOfGerudo ClueTotheSixthSage GotoFironeZonauRemains SageOfSoul MasterSwordClues GetMasterSword DefeatGanondorf').split(' '))
  function segments(key, title, labels, selected) {
    return '<div class="segments" role="group" aria-label="'+tr(title)+'">'+labels.map((label,i)=>
      '<button data-'+key+'="'+i+'" aria-pressed="'+(selected===i)+'">'+tr(label)+'</button>').join('')+'</div>'
  }
  const filters = {type:0,status:0}
  const marked = ([id]) => !!P.done['q'+id]
  journal = () => {
    filters.type=filters.status=0
    show('<h2>'+tr('Задания|Quests')+'</h2><input class="fill" type="search" id="qfind" placeholder="'+tr('Поиск на двух языках|Search in both languages')+'">'+
      '<div id="questOptions"></div><div class="line"><small id="qcount" aria-live="polite"></small><button id="qreset">'+tr('Сбросить|Reset')+'</button></div><div id="qrows"></div>')
    $('#qfind').oninput=listQuests
    $('#qreset').onclick=()=>{filters.type=filters.status=0;$('#qfind').value='';listQuests()}
    $('#questOptions').onclick=e=>{
      for (const key of ['type','status']) if (e.target.dataset[key]!=null) {
        filters[key]=Number(e.target.dataset[key])
        listQuests()
      }
    }
    listQuests()
  }
  listQuests = () => {
    if (!$('#questOptions')) return
    const q=$('#qfind').value.trim().toLowerCase()
    const matches=quests.filter(row=>
      (!filters.type || main.has(row[0])===(filters.type===1)) &&
      (!filters.status || marked(row)===(filters.status===1)) &&
      row.join(' ').toLowerCase().includes(q))
    $('#questOptions').innerHTML='<small>'+tr('Тип|Type')+'</small>'+
      segments('type','Тип|Type',['Все|All','Основные|Main','Дополнительные|Side'],filters.type)+
      '<small>'+tr('Статус|Status')+'</small>'+
      segments('status','Статус|Status',['Все|All','Выполненные|Completed','Невыполненные|Incomplete'],filters.status)
    $('#qcount').textContent=tr('Показано |Showing ')+matches.length+' / '+quests.length+
      tr(' · Выполнено | · Completed ')+matches.filter(marked).length
    const list=$('#qrows')
    list.innerHTML=matches.map(row=>'<div class="row'+(marked(row)?' sel':'')+'"><span class="accent">'+
      (marked(row)?'✓':'○')+'</span><span>'+esc(row[db.en?2:1])+'</span></div>').join('') ||
      '<p>'+tr('Нет заданий по этим условиям. Измените поиск или сбросьте фильтры.|No matching quests. Change the search or reset the filters.')+'</p>'
    list.scrollTop=0
  }
  const originalRefresh=refresh
  refresh=()=>{
    originalRefresh()
    const select=$('#mode')
    if(!select)return
    const group=document.createElement('div')
    group.id='mapOptions'
    const all=P.mode===0||P.mode===2
    group.innerHTML=segments('visibility','Объекты|Objects',['Все|All','Ненайденные|Not found','Найденные|Found'],all?0:P.mode===1?1:2)+
      (all?'<button id="dimFound" role="switch" aria-checked="'+(P.mode===2)+'">'+tr('Приглушить найденные|Dim found')+'<span></span></button>':'')
    group.onclick=e=>{
      const b=e.target.closest('button')
      if (!b) return
      if(b.id==='dimFound')P.mode=P.mode===2?0:2
      else if(b.getAttribute('aria-pressed')==='true')return
      else P.mode=[0,1,3][Number(b.dataset.visibility)]
      save()
      refresh()
    }
    select.replaceWith(group)
  }
  refresh()
})()
;(() => {
  const desktopSettings=settings
  settings=()=>{
    desktopSettings()
    const open=document.createElement('button')
    open.className='primary fill'
    open.textContent=tr('Центр обновлений|Update center')
    open.onclick=()=>AtlasUpdates.screen(true)
    const edit=document.createElement('button')
    edit.className='fill'
    edit.textContent=tr('Оформить профиль|Edit profile')+' · '+P.name
    edit.onclick=()=>AtlasUpdates.edit()
    dlg.querySelector('h2').after(edit,open)
  }
  window.updateNotice=message=>toast(message)
  const notice=JSON.parse(AtlasUpdates.info()).notice
  if(notice)toast(notice)
  const original=action
  action=value=>{
    if(!records.length && ['journal','stats'].includes(value)){
      toast(tr('Загрузите объекты в центре обновлений|Get the object data in Update center'))
      return
    }
    original(value)
  }
})()

