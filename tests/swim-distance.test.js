// Swim test is a distance (meters, more = better); old "100 m swim" time test t3 is migrated once.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const tick=()=>new Promise(r=>setTimeout(r,20));
const OLD=[{id:"t1",name:"Push-ups",unit:"reps",dir:"max",start:4,marks:[5,7,10,15,20,30]},{id:"t2",name:"Pull-ups",unit:"reps",dir:"max",start:0,marks:[1,3,5,8,10,15]},{id:"t3",name:"100 m swim",unit:"sec",dir:"min",start:null,marks:[240,200,170,150,130]}];
function open(state){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};if(state)w.localStorage.setItem('star-tracker-v3',JSON.stringify(state));}});
const errs=[];dom.window.addEventListener('error',e=>errs.push(e.message));return {w:dom.window,errs}}
(async()=>{
// fresh install
let {w,errs}=open(null);await tick();
let s=w.WPSYNC.st();ok(s.tests.map(t=>t.id).join()==='t1,t2,t4','fresh: tests t1,t2,t4');
const t4=s.tests[2];ok(t4.unit==='meters'&&t4.dir==='max'&&t4.marks.join()===Array.from({length:20},(_,i)=>50*(i+1)).join(),'t4 meters, higher better, marks');
ok(w.WPSYNC.T('Swim distance')==='Плавание: дистанция'&&w.WPSYNC.T('best: 300 meters')==='лучшее: 300 м','RU name and unit');
// old device data, no swim results -> t3 replaced in place
const base=JSON.parse(JSON.stringify(s));base.tests=JSON.parse(JSON.stringify(OLD));delete base.mg;base.results=[{id:'r1',testId:'t1',value:7,day:'2026-12-19'}];
({w,errs}=open(base));await tick();s=w.WPSYNC.st();
ok(s.tests.map(t=>t.id).join()==='t1,t2,t4','old data: t3 replaced by t4');
ok(s.results.length===1&&s.mg.swim===1,'results kept, flag set');
// old data WITH a swim result -> t3 kept, t4 added
const b2=JSON.parse(JSON.stringify(base));b2.results.push({id:'r2',testId:'t3',value:200,day:'2026-12-18'});
({w,errs}=open(b2));await tick();s=w.WPSYNC.st();
ok(s.tests.map(t=>t.id).join()==='t1,t2,t3,t4','swim result exists: t3 kept, t4 added');
// device already on 50-300 marks -> upgraded to 1000 once; edited marks left alone
const b4=JSON.parse(JSON.stringify(s));b4.mg={swim:1};b4.tests.find(t=>t.id==='t4').marks=[50,100,150,200,250,300];
({w,errs}=open(b4));await tick();ok(w.WPSYNC.st().tests.find(t=>t.id==='t4').marks.length===20,'50-300 marks upgraded to 20 marks');
b4.tests.find(t=>t.id==='t4').marks=[50,100,200];({w,errs}=open(b4));await tick();ok(w.WPSYNC.st().tests.find(t=>t.id==='t4').marks.join()==='50,100,200','edited marks kept');
// user deleted t4 after migration -> not re-added
const b3=JSON.parse(JSON.stringify(s));b3.tests=b3.tests.filter(t=>t.id!=='t4');
({w,errs}=open(b3));await tick();ok(!w.WPSYNC.st().tests.some(t=>t.id==='t4'),'runs once: deleted t4 not re-added');
// sync merge: migrated device vs old Drive copy -> t3 gone, t4 present
({w,errs}=open(base));await tick();
const cur=JSON.parse(JSON.stringify(w.WPSYNC.st())),ob=JSON.parse(JSON.stringify(cur));ob.tests=JSON.parse(JSON.stringify(OLD));delete ob.mg;
const r=w.WPSYNC.mrg(ob,cur,JSON.parse(JSON.stringify(ob)),'r');
ok(r.tests.map(t=>t.id).join()==='t1,t2,t4'&&r.mg.swim===1,'sync merge keeps migration: '+r.tests.map(t=>t.id));
// Kuzya mailbox finds the test by id and by Russian name
ok(w.WPSYNC.kzTest('t4').id==='t4'&&w.WPSYNC.kzTest('Плавание: дистанция').id==='t4'&&w.WPSYNC.kzTest('swim distance').id==='t4','kzTest by id / RU / EN name');
ok(!errs.length,'no errors '+errs.join('|'));
console.log(fails?fails+' FAILED':'all ok');process.exit(fails?1:0)})();
