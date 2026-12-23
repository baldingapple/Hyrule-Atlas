const scenario=location.search.slice(1)
const old={v:1,en:false,index:0,profiles:[{name:'Лина',avatar:'leaf',syncId:'sample-id',done:{demo:true},x:23,y:24,z:.7}],remote:{id:'fixture',source:'sample'},font:17}
localStorage.clear()
if(['old','skip','edit','again'].includes(scenario))localStorage.setItem('atlas',JSON.stringify(old))
if(scenario==='again')localStorage.setItem('intro-v3','1')
window.AtlasUpdates={info:()=>JSON.stringify({installed:{},catalog:fixtureCatalog,version:'0.3.0',partial:{},ready:false}),metered:()=>false,screen:()=>{},data:()=>''}
window.AtlasPc={paired:()=>false}
