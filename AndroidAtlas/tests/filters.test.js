try {
  function verify(v,m){if(!v)throw Error(m)}
  const press=(k,i)=>document.querySelector('[data-'+k+'="'+i+'"]').click()
  function width(){for(const b of document.querySelectorAll('.segments button'))verify(b.scrollWidth<=b.clientWidth+1,b.textContent)}
  for(const en of [false,true]){
    init({...defaults(),en})
    P.done.qMainChallenge=true
    P.done.qAisyaRescue=true
    action('journal')
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      press('type',i);press('status',j)
      const n=[[253,2,251],[23,1,22],[230,1,229]][i][j]
      verify(document.querySelectorAll('#qrows .row').length===n,'count '+i+j)
      width()
    }
    $('#qfind').value='AisyaRescue';listQuests()
    verify(!$('#qrows .row'),'empty')
    delete P.done.qAisyaRescue;listQuests()
    verify($('#qrows .row')&&$('#qcount').textContent.includes('1 / 253'),'update')
    $('#qreset').click()
    verify(document.querySelectorAll('#qrows .row').length===253,'reset')
    dlg.close()
    $('#side').hidden=false
    action('filter')
    for(const mode of [0,1,2,3]){
      P.mode=mode;refresh();width()
      verify(!!$('#dimFound')===(mode===0||mode===2),'switch')
      verify($('#mapOptions [aria-pressed=true]').dataset.visibility===String([0,1,0,2][mode]),'selected')
    }
    press('visibility',0);$('#dimFound').click();verify(P.mode===2,'dim')
    press('visibility',1);verify(P.mode===1,'unfound')
    press('visibility',2);verify(P.mode===3,'found')
  }
  document.body.dataset.result+=' FILTERS_OK'
} catch(e){document.body.dataset.result+=' FAIL '+e.message}

