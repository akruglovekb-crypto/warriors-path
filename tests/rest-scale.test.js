// Rest scale (replaced the "Recovery / mobility" activity): fills with rest minutes, drains 60 min a day, red after ~3 days; Кузя entries; old rec minutes kept.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const tick=(ms=20)=>new Promise(r=>setTimeout(r,ms));
const SHIFT=10*864e5; // run the app 10 days in the future so the scale (starts 20 Dec 2026 at the earliest) has time to drain
function device(seed){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
 w.scrollTo=()=>{};const RD=w.Date;class FD extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+SHIFT)}static now(){return RD.now()+SHIFT}}w.Date=FD;
 if(seed)w.localStorage.setItem('star-tracker-v3',JSON.stringify(seed))}});
 const w=dom.window;w.errs=[];w.addEventListener('error',e=>w.errs.push(e.message));return w}
const btn=(w,t)=>[...w.document.querySelectorAll('button')].find(b=>b.textContent.trim()===t);
const A=w=>w.document.getElementById('app').textContent.replace(/\s+/g,' ');
const S=w=>JSON.parse(w.localStorage.getItem('star-tracker-v3'));
const dk=n=>{const x=new Date(Date.now()+SHIFT-n*864e5);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
(async()=>{
// 1. fresh start: no Recovery activity, Rest in Needs, full scale
let w=device();await tick();btn(w,'Начать игру').click();await tick();
ok(!/Восстановление \/ мобильность/.test(A(w)),'no Recovery / mobility on overview');
let s=S(w);ok(s.cfg.goals.rec===undefined,'new data has no rec goal');ok(Array.isArray(s.needs.rest),'needs.rest list created');
[...w.document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Потребности').click();await tick();
const rb=[...w.document.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')==='Отдых');ok(!!rb,'Rest badge in Needs');
rb.click();await tick();ok(w.document.getElementById('ttl').textContent==='Отдых','Rest screen title');
const pc=+(A(w).match(/Отдых(\d+)% · до красного ~\d+ (ч|дн\.)/)||[])[1];ok(pc>=75&&pc<=100,'game started today: scale nearly full, red in days: '+A(w).slice(0,80));
ok(A(w).includes('Игра с котом Кузей')&&A(w).includes('Ленивый вечер без дел')&&A(w).includes('Свидание'),'all kinds listed');
ok(w.errs.length===0,'no errors '+w.errs);
// 2. game started 5 days ago, no rest: red, quest shown; old rec minutes kept on Daily save
const seed=S(w);seed.start=dk(5);seed.cfg.goals.rec=2;seed.days[dk(2)]={m:{swim:30,rec:20},energy:'',mood:'',intensity:'',note:''};
w=device(seed);await tick();
ok(/Шкала отдыха красная: пора отдохнуть/.test(A(w)),'red quest on overview');
ok(w.WPSYNC.st().needs.rest.length===0,'no rest yet');
w.document.querySelector('button[aria-label="Потребности"]').click();await tick();
w.document.querySelector('button[aria-label="Отдых"]').click();await tick();
ok(/0% · пора отдыхать/.test(A(w)),'scale empty: '+A(w).slice(0,120));
btn(w,'🎬 Фильм или сериал дома').click();await tick();btn(w,'+2 ч').click();await tick();
s=S(w);ok(s.needs.rest.length===1&&s.needs.rest[0].k==='movie'&&s.needs.rest[0].min===120,'movie 120 min saved');
ok(/50% · до красного ~2[34] ч/.test(A(w)),'50% after 2 h, red in ~1 day: '+A(w).slice(0,120));
ok(A(w).includes('Сегодня: 120 из 60 мин'),'today minutes');
btn(w,'🐱 Игра с котом Кузей').click();await tick();const mi=w.document.querySelector('input[aria-label="Минуты"]');mi.value='30';btn(w,'Добавить').click();await tick();
ok(S(w).needs.rest.length===2&&S(w).needs.rest[1].k==='cat','custom minutes for cat');
btn(w,'Отменить последнее').click();await tick();ok(S(w).needs.rest.length===1,'undo last');
// daily form: rec not an input, rec minutes survive saving the day
w.WPSYNC.st();w.document.querySelector('#navL button').click();await tick();
const st0=S(w);ok(st0.days[dk(2)].m.rec===20,'rec minutes kept in data');
// 3. Кузя entries
const n=w.WPSYNC.kzApply([{id:'k1',t:'rest',k:'movie',min:60,s:'фильм час'},{id:'k2',t:'act',a:'Свидание',min:90},{id:'k3',t:'rest',k:'walk',min:30},{id:'k4',t:'rest',k:'Видеоигры',min:45,day:dk(1)}]);
s=w.WPSYNC.st();ok(n===3,'3 Kuzya entries applied: '+n);ok(s.kz.done.k3.bad===1,'unknown rest kind rejected');
ok(s.needs.rest.some(x=>x.id==='kzk2'&&x.k==='date'&&x.min===90),'act with a rest name logged as rest');
ok(s.needs.rest.some(x=>x.id==='kzk4'&&x.day===dk(1)&&x.k==='games'),'past day entry');
w.WPSYNC.kzApply([{id:'k5',t:'undo',ref:'k1'}]);ok(!w.WPSYNC.st().needs.rest.some(x=>x.id==='kzk1'),'undo Kuzya rest');
// 4. sync merge of rest entries from two devices
const b={rest:[{id:'a',ts:1,k:'cat',min:10}]},l={rest:[{id:'a',ts:1,k:'cat',min:10},{id:'b',ts:3,k:'book',min:20}]},r={rest:[{id:'a',ts:1,k:'cat',min:10},{id:'c',ts:2,k:'lazy',min:60}]};
ok(w.WPSYNC.mrg(b,l,r,'l').rest.map(x=>x.id).join()==='a,c,b','rest entries from both devices merge');
// 5. EN
const se=S(w);se.cfg.lang='en';w=device(se);await tick();w.document.querySelector('button[aria-label="Needs"]').click();await tick();
ok(!!w.document.querySelector('button[aria-label="Rest"]'),'EN Rest badge');
ok(w.errs.length===0,'no errors '+w.errs);
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0)})();
