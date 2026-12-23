const vm=require('vm'),assert=require('assert'),els={},get=k=>els[k]??={dataset:{},setAttribute(){}}
let click,alerts=0,en=false,commands=[]
const state={installed:{},catalog:{map:{size:100},objects:{size:200},guides:{size:500}},partial:{},pending:['map','objects','guides']}
const ctx={document:{querySelector:get,querySelectorAll:()=>[],getElementById:k=>get('#'+k),addEventListener:(k,f)=>click=f},profileStore:{english:()=>en,tr:(a,b)=>en?b:a},localStorage:{getItem:()=>null},confirm:()=>++alerts,AtlasPc:{paired:()=>true},AtlasUpdates:{metered:()=>true,info:()=>JSON.stringify(state),command:(...args)=>{commands.push(args);state.busy=true}}}
ctx.window=ctx
vm.runInNewContext(require('fs').readFileSync('app/src/main/assets/updates.js','utf8'),ctx)
const press=dataset=>click({target:{dataset}}),all={action:'all',id:'manifest'}
assert.equal(get('#batch button').textContent,'Скачать всё')
press(all);press(all);assert.equal(alerts,1);assert.deepEqual(commands,[['all','manifest','github']])
Object.assign(state,{component:'map',step:1,count:3,received:50,total:100});ctx.refreshUpdates()
assert.match(get('#status').textContent,/1\/3.*50%/)
Object.assign(state,{busy:false,component:'',pending:['guides']});press({source:'pc'});press(all);assert.equal(commands[1][2],'pc')
state.busy=false;state.pending=[];ctx.refreshUpdates();assert(get('#batch button').disabled);assert.equal(get('#summary').textContent,'Всё установлено')
en=true;ctx.refreshUpdates();assert.equal(get('#batch button').textContent,'Download all')
press({source:'local'});assert(get('#batch').hidden)
console.log('PASS')
