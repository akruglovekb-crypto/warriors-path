// Кузя mailbox: {t:"quit"} sets the exact quit moment; undo brings back the previous state.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const tick=(ms=30)=>new Promise(r=>setTimeout(r,ms));
const k=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function boot(){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};
 w.localStorage.setItem('star-tracker-v3',JSON.stringify({v:3,days:{},tests:[],results:[],photos:[],start:k(new Date()),cfg:{xp:100,goals:{},ranks:[0,300,900,2000,4000,8000],lang:'ru'},
  smoke:{quit:null,cigs:20,price:36000,pack:20,cravings:[],slips:[],flags:{},reasons:''}}))}});
 const w=dom.window;w.errs=[];w.addEventListener('error',e=>w.errs.push(e.message));return w}
(async()=>{
 const w=boot();await tick();const S=()=>w.WPSYNC.st().smoke;
 const t=Date.now()-3*36e5;
 ok(w.WPSYNC.kzApply([{id:'q1',t:'quit',ts:t,s:'бросил курить'}])===1,'quit entry applied');
 ok(S().quit===k(new Date(t))&&S().quitTs===t,'quit day and exact time set');
 const D=w.WPSYNC.st().kz.done;ok(D.q1&&!D.q1.bad,'not marked bad');
 ok(w.WPSYNC.kzApply([{id:'q1',t:'quit',ts:t}])===0,'same id not applied twice');
 ok(w.WPSYNC.kzApply([{id:'q2',t:'quit',ts:Date.now()+36e5*5}])===0&&w.WPSYNC.st().kz.done.q2.bad,'quit in the future by ts is rejected');
 ok(w.WPSYNC.kzApply([{id:'u1',t:'undo',ref:'q1'}])===1&&S().quit===null&&S().quitTs===undefined,'undo restores no quit day');
 const fut=k(new Date(Date.now()+3*864e5));
 ok(w.WPSYNC.kzApply([{id:'q3',t:'quit',day:fut}])===1&&S().quit===fut&&S().quitTs===undefined,'future quit day planned by day');
 ok(w.errs.length===0,'no script errors '+w.errs.join(';'));
 if(fails)process.exitCode=1})();
