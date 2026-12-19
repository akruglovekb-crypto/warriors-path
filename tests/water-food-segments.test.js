// Water badge: 8 segments (250 ml each for 2 L), colour by time since the last glass (green <1 h, yellow 1-2 h, red 2 h+), paused at night, green once the goal is met.
// Food badge: 3 segments (breakfast, lunch, dinner), yellow 4 h after the last meal, red after 5 h, green after dinner until morning.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const tick=(ms=20)=>new Promise(r=>setTimeout(r,ms));
const DAY='2026-12-20',at=(hh,mm)=>new Date(2026,11,20,hh,mm||0).getTime();
function device(seed,hh,mm){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
 w.scrollTo=()=>{};const RD=w.Date,T=new RD(2026,11,20,hh,mm||0).getTime(),off=T-RD.now();class FD extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}w.Date=FD;
 if(seed)w.localStorage.setItem('star-tracker-v3',JSON.stringify(seed))}});
 const w=dom.window;w.errs=[];w.addEventListener('error',e=>w.errs.push(e.message));return w}
const btn=(w,t)=>[...w.document.querySelectorAll('button')].find(b=>b.textContent.trim()===t);
const S=w=>JSON.parse(w.localStorage.getItem('star-tracker-v3'));
const A=w=>w.document.getElementById('app').textContent.replace(/\s+/g,' ');
const Q=w=>{const b=[...w.document.querySelectorAll('button')].find(x=>/журнал заданий/.test(x.textContent));if(b)b.click();return A(w)};
const C=o=>JSON.parse(JSON.stringify(o));
function ring(b){const bg=b.style.background,segs=[...bg.matchAll(/(var\(--\w+\)) [\d.]+deg [\d.]+deg/g)].map(m=>m[1]);
 const lit=segs.filter(x=>x!=='var(--line)'),col=lit.length?(/ok/.test(lit[0])?'green':/xp/.test(lit[0])?'yellow':/bad/.test(lit[0])?'red':'grey'):'none';return{n:segs.length,lit:lit.length,col,segs}}
async function needs(seed,hh,mm){const w=device(seed,hh,mm);await tick();w.document.querySelector('button[aria-label="Потребности"]').click();await tick();
 return{w,water:ring(w.document.querySelector('button[aria-label="Вода"]')),food:ring(w.document.querySelector('button[aria-label="Еда"]'))}}
(async()=>{
let w=device(null,9);await tick();btn(w,'Начать игру').click();await tick();
const base=S(w);base.profile.wake='08:00';base.profile.bed='23:00';base.needs.water=[];base.needs.meals=[];base.cfg.water=null;
base.weights=[{id:'x',day:DAY,amount:90}];
const water=(...g)=>{const s=C(base);s.needs.water=g.map(([h,m],i)=>({id:'w'+i,day:DAY,ts:at(h,m),ml:250}));return s};
let r=await needs(base,8,30);ok(r.water.n===8&&r.water.lit===0,'8 segments, none filled at 8:30 ('+r.water.n+'/'+r.water.lit+')');
r=await needs(base,7,0);ok(r.water.col==='none'&&!/--bad/.test(r.w.document.querySelector('button[aria-label="Вода"]').style.background),'before wake: paused, no red');
r=await needs(base,9,30);ok(r.water.lit===0,'9:30 no glass: all segments dim');
const ww=r.w;ww.document.querySelector('button[aria-label="Вода"]').click();await tick();ok(/0 из 8 стаканов · 0 из 2000 мл/.test(A(ww)),'goal is 2 L even with weight 90 kg: '+(A(ww).match(/\d из 8 стаканов[^А-Я]{0,30}/)||[''])[0]);
btn(ww,'+250 мл').click();await tick();ok(/1 из 8 стаканов · 250 из 2000 мл/.test(A(ww)),'+250 fills one segment');ok(S(ww).needs.water.length===1,'glass saved');
r=await needs(water([10,0],[11,0]),11,30);ok(r.water.lit===2&&r.water.col==='green','2 glasses, 30 min ago: 2 green ('+r.water.lit+' '+r.water.col+')');
r=await needs(water([10,0],[11,0]),12,20);ok(r.water.col==='yellow','80 min ago: yellow ('+r.water.col+')');
r=await needs(water([10,0],[11,0]),13,10);ok(r.water.col==='red','2 h 10 min ago: red ('+r.water.col+')');
r=await needs(base,10,30);ok(r.water.col==='none','no glass 2.5 h after wake: no segments lit');
r.w.document.querySelector('button[aria-label="Вода"]').click();await tick();ok(/сегодня ещё не пил/.test(A(r.w)),'card says no glass yet');
r=await needs(water(...Array.from({length:8},(_,i)=>[9+i,0])),21,0);ok(r.water.lit===8&&r.water.col==='green','goal met: all 8 green late evening ('+r.water.lit+' '+r.water.col+')');
r=await needs(water([10,0]),23,30);ok(r.water.col==='grey'||r.water.col==='none','after bed time: paused grey ('+r.water.col+')');
// quest
w=device(water([10,0]),13,0);await tick();ok(/Выпить воды/.test(Q(w)),'quest «Выпить воды» shows when red');
w=device(water([12,40]),13,0);await tick();ok(!/Выпить воды/.test(Q(w)),'no quest right after a glass');
// food: windows 9-11, 14-17, 21-23 by default; quality fills segments
const food=(...g)=>{const s=C(base);s.needs.meals=g.map(([sl,h,q,mm],i)=>({id:'m'+i,day:DAY,ts:at(h,mm),slot:sl,type:'cooked',q:q||'full'}));return s};
const fbg=r=>r.w.document.querySelector('button[aria-label="Еда"]').style.background;
r=await needs(food(),8,30);ok(r.food.n===3&&r.food.lit===0&&r.food.col==='none'&&!/--bad|--xp/.test(fbg(r)),'8:30 before breakfast window: nothing red or yellow');
let w2=device(food(),9,30);await tick();ok(/Пора завтракать/.test(Q(w2)),'9:30 no breakfast: quest «Пора завтракать» (yellow)');
r=await needs(food(),11,30);w2=device(food(),11,30);await tick();ok(/Завтрак пропущен/.test(Q(w2)),'11:30 no breakfast: missed (red) quest');
r=await needs(food(['Breakfast',10]),12);ok(r.food.lit===1&&r.food.col==='green','full breakfast: 1 of 3 green ('+r.food.lit+' '+r.food.col+')');
r=await needs(food(['Breakfast',10]),15);w2=device(food(['Breakfast',10]),15);await tick();ok(/Пора обедать/.test(Q(w2)),'15:00 lunch window open, no lunch: yellow quest');
r=await needs(food(['Breakfast',10]),17,30);ok(r.food.col==='red','17:30 lunch missed: red ('+r.food.col+')');
r=await needs(food(['Breakfast',10],['Lunch',15,'mid']),16);ok(r.food.col==='green'&&r.food.segs.length===4,'half lunch: half segment, green right after ('+r.food.col+' '+r.food.segs.length+')');
r=await needs(food(['Breakfast',10],['Lunch',15,'mid']),17,30);ok(r.food.col==='yellow','half lunch 2.5 h ago: yellow ('+r.food.col+')');
r=await needs(food(['Breakfast',10],['Lunch',15,'empty']),16);ok(r.food.col==='yellow','empty lunch counts as not eaten: yellow in window ('+r.food.col+')');
r=await needs(food(['Breakfast',10],['Snack',15]),15,30);ok(r.food.col==='green','snack in lunch window = half lunch ('+r.food.col+')');
r=await needs(food(['Breakfast',10],['Lunch',15],['Dinner',22]),23,50);ok(r.food.lit===3&&r.food.col==='green','dinner eaten: all 3 green ('+r.food.col+')');
r.w.document.querySelector('button[aria-label="Еда"]').click();await tick();ok(/ужин съеден/.test(A(r.w))&&/✓ Завтрак · ✓ Обед · ✓ Ужин/.test(A(r.w)),'card says dinner done');
const sk=food(['Breakfast',10]);sk.needs.meals.push({id:'s',day:DAY,ts:at(15),slot:'Lunch',type:'skipped',q:null});
r=await needs(sk,17,30);ok(r.food.lit===1&&r.food.col==='red','skipped lunch: red after window ('+r.food.lit+' '+r.food.col+')');
const pw=food();pw.profile.meals={b:'07:00',l:'12:00',d:'18:00'};pw.profile.mealsTo={b:'08:00',l:'13:00',d:'19:00'};
w2=device(pw,8,30);await tick();ok(/Завтрак пропущен/.test(Q(w2)),'custom windows from profile are used');
const old=food();old.profile.meals={b:'07:00',l:'',d:''};w2=device(old,8,30);await tick();ok(!/Пора завтракать|Завтрак пропущен/.test(Q(w2)),'old single meal time without end: default windows');
ok(r.w.errs.length===0&&w.errs.length===0,'no errors');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0)})();
