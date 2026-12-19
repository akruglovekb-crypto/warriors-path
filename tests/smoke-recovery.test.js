// Smoke-free: body recovery card, stage achievements by exact time, reset with points on a slip.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const old=dk(new Date(Date.now()-40*864e5));
function boot(smoke,lang,priv){return new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};
 const s={v:3,days:{},tests:[],results:[],photos:[],start:old,cfg:{xp:100,goals:{},ranks:[0,300,900,2000,4000,8000],lang:lang||'ru'}};if(smoke)s.smoke=smoke;if(priv)s.profile={bd:'',gender:'',height:null,goalKg:80,tol:2,wake:'',bed:'',meals:{b:'',l:'',d:''},cls:'',limits:'',priv:true};
 w.localStorage.setItem('star-tracker-v3',JSON.stringify(s));}})}
const tick=()=>new Promise(r=>setTimeout(r,30));const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)process.exitCode=1};
const base={cigs:20,price:30000,pack:20,cravings:[],slips:[],flags:{},reasons:''};
const app=w=>w.document.getElementById('app').textContent;
const store=w=>JSON.parse(w.localStorage.getItem('star-tracker-v3'));
async function rec(w){const b=[...w.document.querySelectorAll('#app .bdg')].find(x=>x.getAttribute('aria-label')==='Восстановление организма');b.click();await tick();return app(w)}
const row=(w,name)=>[...w.document.querySelectorAll('.rcrow')].find(x=>x.querySelector('.lv').textContent===name);
async function stage(w,name){row(w,name).click();await tick();return app(w)}
async function ad(w){await rec(w);const m=app(w).match(/открыто, \+(\d+)/);[...w.document.querySelectorAll('button')].find(b=>/Назад/.test(b.textContent)).click();await tick();return m?+m[1]:NaN}
async function open(dom){const w=dom.window,d=w.document;await tick();
 [...d.querySelectorAll('.bw')].find(x=>x.textContent.includes('Здоровье')).querySelector('button').click();await tick();
 [...d.querySelectorAll('.bgrid .bw')].find(x=>x.textContent.includes('Без курения')).querySelector('button').click();await tick();return app(w)}
(async()=>{
 // 1. Quit 5 hours ago with exact time: 20-minute stage done, next is 12 hours.
 let t5=Date.now()-5*36e5,q=dk(new Date(t5));
 let dom=boot(Object.assign({},base,{quit:q,quitTs:t5}));let w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message));
 let tx=await open(dom);
 if(q===dk(new Date())){
  ok(!/Что происходит в организме/.test(tx)&&/5\/49/.test(tx),'smoke-free screen: no long card, recovery badge 5/49');
  {const v=await ad(w);ok(v===25,'points: 5 hours x 5 = 25, got '+v)}
  let rx=await rec(w);
  ok(/Без курения уже 5 ч/.test(rx),'elapsed time from exact start');
  ok(/5 \/ 49/.test(rx),'5 of 49 stages passed');
  const cur=w.document.querySelector('.rcrow.cur');ok(cur&&cur.querySelector('.lv').textContent==='6 часов'&&cur.querySelector('.medal .pc').textContent==='83%'&&!cur.querySelector('.medal.on'),'current stage 6 hours: medal ring 83%: '+(cur&&cur.textContent.slice(0,30)));
  ok(w.document.querySelectorAll('.rcrow.done .medal.on').length===5&&!row(w,'1 час').querySelector('.pc'),'passed stages: bright medal without ring or %');
  ok(row(w,'7 часов').querySelector('.pc').textContent==='71%','future stage % counted from the quit moment');
  ok(/5 из 49 открыто, \+25 очк/.test(rx)&&!/Достижения/.test(await (async()=>{[...w.document.querySelectorAll('button')].find(b=>/Назад/.test(b.textContent)).click();await tick();const t=app(w);await rec(w);return t})()),'points on recovery screen, no Achievements on smoke-free screen');
  rx=await stage(w,'6 часов');
  ok(/6-й час · 6\/49/.test(rx)&&/83%/.test(rx)&&/Что происходит в организме: Никотина в крови около восьмой/.test(rx)&&/Эмоции, мысли:/.test(rx)&&/Самочувствие:/.test(rx),'stage screen: ring %, three text blocks');
  const cd=w.document.getElementById('rcCd');ok(cd&&/^0 дн\. · [01] ч · \d+ мин · \d+ сек$/.test(cd.textContent),'countdown: '+(cd&&cd.textContent));
  const c1=cd.textContent;await new Promise(r=>setTimeout(r,2100));ok(w.document.getElementById('rcCd').textContent!==c1,'countdown ticks: '+c1+' -> '+w.document.getElementById('rcCd').textContent);
 } else console.log('skip exact-time checks (crossed midnight)');
 ok(!/[A-Za-z]{4,}/.test(tx.replace(/VND|Google|Client ID|XP/g,'')),'no untranslated English on the screen: '+(tx.match(/[A-Za-z]{4,}[^.]{0,40}/)||[''])[0]);
 ok(errs.length===0,'no script errors '+errs.join(';'));

 // 2. Quit 40 days ago, no slips: stages up to one month unlocked.
 dom=boot(Object.assign({},base,{quit:old}));w=dom.window;tx=await open(dom);
 const exp=24*5+[2,3,4,5,6,7,8,9,10,11,12,13,14].reduce((a,d)=>a+10*d,0)+100;
 {const v=await ad(w);ok(v===exp,'40 days: stage points '+v+' = '+exp)}
 tx=await rec(w);ok(w.document.querySelector('.rcrow.cur .lv').textContent==='2 месяца','next stage is 2 months');
 const ms=[...w.document.querySelectorAll('#app details')];ok(ms.length===3&&ms[2].open&&!ms[0].open&&/24\/24/.test(ms[0].textContent),'stage groups: months open');
 [...w.document.querySelectorAll('button')].find(b=>/Назад/.test(b.textContent)).click();await tick();
 // 3. Slip now: stages and their points reset.
 [...w.document.querySelectorAll('#app .bdg')].find(b=>b.getAttribute('aria-label')==='Настройки').click();await tick();
 const sb=[...w.document.querySelectorAll('#app button')].find(b=>/Я сорвался/.test(b.textContent));sb.click();ok(store(w).smoke.slips.length===0&&/Точно сбросить счётчик|Reset the counter/.test(sb.textContent),'first tap only asks');sb.click();await tick();
 ok(store(w).smoke.slips.length===1&&typeof store(w).smoke.slips[0].ts==='number','slip saved with time');
 tx=app(w);
 {const v=await ad(w);ok(v===0,'after slip stage points reset to 0, got '+v)}
 ok(/Этапы восстановления и их очки начинаются заново/.test(tx),'slip message mentions reset');

 // 4. Old data: slip without ts (id holds the time) and quit without quitTs still work.
 const sl=Date.now()-2*36e5;dom=boot(Object.assign({},base,{quit:old,slips:[{id:'x'+sl,day:dk(new Date(sl))}]}));w=dom.window;tx=await open(dom);
 tx=await rec(w);ok(/Без курения уже (1|2) ч/.test(tx),'old slip format: time taken from id: '+(tx.match(/Без курения уже [^Каждая]*/)||[''])[0]);

 // 5. Privacy mode hides the card details.
 dom=boot(Object.assign({},base,{quit:old}),'ru',true);w=dom.window;tx=await open(dom);
 tx=await rec(w);ok(/Восстановление организма•••/.test(tx),'privacy hides recovery details');

 // 6. "I quit today" stores the exact time.
 dom=boot(null);w=dom.window;await open(dom);
 [...w.document.querySelectorAll('#app button')].find(b=>/Я бросаю сегодня/.test(b.textContent)).click();await tick();
 ok(Math.abs(store(w).smoke.quitTs-Date.now())<5000,'quit time stored');
 {const v=await ad(w);ok(v===0,'just quit: 0 points yet, got '+v)}
 // 7. Calendar: day 40 shows month 2; arrows browse and return.
 dom=boot(Object.assign({},base,{quit:old}));w=dom.window;tx=await open(dom);
 await rec(w);w.document.querySelector('.rcrow.cur').click();await tick();tx=app(w);
 ok(/Месяц 2 · 39\/49/.test(tx)&&w.document.getElementById('rcCd'),'40 days -> month 2 stage with countdown: '+tx.slice(0,40));
 const nb=()=>[...w.document.querySelectorAll('#app button')];
 nb().find(b=>b.textContent==='›').click();await tick();ok(/Месяц 3 · 40\/49/.test(app(w)),'next arrow shows month 3');
 nb().find(b=>b.textContent==='‹').click();await tick();nb().find(b=>b.textContent==='‹').click();await tick();ok(/Месяц 1 · 38\/49/.test(app(w))&&/Этап пройден/.test(app(w)),'passed stage says so');
 // 8. Achievements moved off the smoke-free screen (they live on the recovery screen).
 dom=boot(Object.assign({},base,{quit:old}));w=dom.window;await open(dom);
 const ds=[...w.document.querySelectorAll('#app details')].filter(x=>/Первые сутки|Дни 2–14|Месяцы 1–12/.test(x.querySelector('summary').textContent));
 ok(ds.length===0&&!/Достижения/.test(app(w)),'no achievement groups on the smoke-free screen');
 if(!process.exitCode)console.log('all passed');
 process.exit(); // the live smoke-free timer keeps jsdom running
})();
