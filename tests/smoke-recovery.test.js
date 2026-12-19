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
const ad=w=>{const m=app(w).match(/открыто, \+(\d+)/);return m?+m[1]:NaN};
const store=w=>JSON.parse(w.localStorage.getItem('star-tracker-v3'));
async function open(dom){const w=dom.window,d=w.document;await tick();
 [...d.querySelectorAll('.bw')].find(x=>x.textContent.includes('Здоровье')).querySelector('button').click();await tick();
 [...d.querySelectorAll('.bgrid .bw')].find(x=>x.textContent.includes('Без курения')).querySelector('button').click();await tick();return app(w)}
(async()=>{
 // 1. Quit 5 hours ago with exact time: 20-minute stage done, next is 12 hours.
 let t5=Date.now()-5*36e5,q=dk(new Date(t5));
 let dom=boot(Object.assign({},base,{quit:q,quitTs:t5}));let w=dom.window,errs=[];w.addEventListener('error',e=>errs.push(e.message));
 let tx=await open(dom);
 if(q===dk(new Date())){
  ok(/Восстановление организма/.test(tx),'recovery card shown');
  ok(/Без курения уже 5 ч/.test(tx),'elapsed time from exact start: '+(tx.match(/Без курения уже [^·]*/)||[''])[0]);
  ok(/этапов пройдено: 5 из 49/.test(tx),'5 hourly stages passed');
  ok(/Через ([0-9]+ мин|1 ч): 6 часов/.test(tx),'next stage countdown: '+(tx.match(/Через [^:]*: [^.]*/)||[''])[0]);
  ok(/6-й час · сейчас/.test(tx)&&/Что происходит в организме: Никотина в крови около восьмой/.test(tx)&&/Эмоции, мысли:/.test(tx)&&/Самочувствие:/.test(tx),'hour 6 calendar in three blocks');
  ok(ad(w)===25,'points: 5 hours x 5 = 25, got '+ad(w));
 } else console.log('skip exact-time checks (crossed midnight)');
 ok(!/[A-Za-z]{4,}/.test(tx.replace(/VND|Google|Client ID|XP/g,'')),'no untranslated English on the screen: '+(tx.match(/[A-Za-z]{4,}[^.]{0,40}/)||[''])[0]);
 ok(errs.length===0,'no script errors '+errs.join(';'));

 // 2. Quit 40 days ago, no slips: stages up to one month unlocked.
 dom=boot(Object.assign({},base,{quit:old}));w=dom.window;tx=await open(dom);
 const exp=24*5+[2,3,4,5,6,7,8,9,10,11,12,13,14].reduce((a,d)=>a+10*d,0)+100;
 ok(ad(w)===exp,'40 days: stage points '+ad(w)+' = '+exp);
 ok(/Через [^:]*: 2 месяца/.test(tx),'next stage is 2 months');
 // 3. Slip now: stages and their points reset.
 const sb=[...w.document.querySelectorAll('#app button')].find(b=>/Я курил/.test(b.textContent));sb.click();sb.click();await tick();
 ok(store(w).smoke.slips.length===1&&typeof store(w).smoke.slips[0].ts==='number','slip saved with time');
 ok(ad(w)===0,'after slip stage points reset to 0, got '+ad(w));
 tx=app(w);
 ok(/Этапы восстановления и их очки начинаются заново/.test(tx),'slip message mentions reset');

 // 4. Old data: slip without ts (id holds the time) and quit without quitTs still work.
 const sl=Date.now()-2*36e5;dom=boot(Object.assign({},base,{quit:old,slips:[{id:'x'+sl,day:dk(new Date(sl))}]}));w=dom.window;tx=await open(dom);
 ok(/Без курения уже (1|2) ч/.test(tx),'old slip format: time taken from id: '+(tx.match(/Без курения уже [^·]*/)||[''])[0]);

 // 5. Privacy mode hides the card details.
 dom=boot(Object.assign({},base,{quit:old}),'ru',true);w=dom.window;tx=await open(dom);
 ok(/Восстановление организма•••/.test(tx),'privacy hides recovery details');

 // 6. "I quit today" stores the exact time.
 dom=boot(null);w=dom.window;await open(dom);
 [...w.document.querySelectorAll('#app button')].find(b=>/Я бросаю сегодня/.test(b.textContent)).click();await tick();
 ok(Math.abs(store(w).smoke.quitTs-Date.now())<5000,'quit time stored');
 ok(ad(w)===0,'just quit: 0 points yet, got '+ad(w));
 // 7. Calendar: day 40 shows month 2; arrows browse and return.
 dom=boot(Object.assign({},base,{quit:old}));w=dom.window;tx=await open(dom);
 ok(/Месяц 2 · сейчас/.test(tx),'40 days -> month 2: '+(tx.match(/(День|Месяц) \d+[^Ч]{0,12}/)||[''])[0]);
 const nb=()=>[...w.document.querySelectorAll('#app button')];
 nb().find(b=>b.textContent==='›').click();await tick();tx=app(w);
 ok(/Месяц 3/.test(tx)&&/К текущему моменту/.test(tx),'next arrow shows month 3');
 nb().find(b=>/К текущему моменту/.test(b.textContent)).click();await tick();
 ok(/Месяц 2 · сейчас/.test(app(w)),'back to current');
 // 8. Achievements grouped; group with the next stage is open.
 dom=boot(Object.assign({},base,{quit:old}));w=dom.window;await open(dom);
 const ds=[...w.document.querySelectorAll('#app details')].filter(x=>/Первые сутки|Дни 2–14|Месяцы 1–12/.test(x.querySelector('summary').textContent));
 ok(ds.length===3&&/24\/24/.test(ds[0].textContent)&&ds[2].open&&!ds[0].open,'3 groups, months open: '+ds.map(x=>x.querySelector('summary').textContent).join(' | '));
 if(!process.exitCode)console.log('all passed');
 process.exit(); // the live smoke-free timer keeps jsdom running
})();
