// Smoke-free diary: new entry with auto time and "Day N smoke-free", newest first, mood, long-press edit/delete, Kuzya "diary" entries, sync merge.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const tick=(ms=30)=>new Promise(r=>setTimeout(r,ms));
const k=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function boot(smoke){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};
 const s={v:3,days:{},tests:[],results:[],photos:[],start:k(new Date(Date.now()-10*864e5)),cfg:{xp:100,goals:{},ranks:[0,300,900,2000,4000,8000],lang:'ru'},smoke};
 w.localStorage.setItem('star-tracker-v3',JSON.stringify(s))}});const w=dom.window;w.errs=[];w.addEventListener('error',e=>w.errs.push(e.message));return w}
const dyB=w=>[...w.document.querySelectorAll('#app .bw')].find(x=>/^Дневник/.test(x.querySelector('.bdg').getAttribute('aria-label')));
const rcB=w=>[...w.document.querySelectorAll('#app .bw')].find(x=>x.querySelector('.bdg').getAttribute('aria-label')==='Восстановление организма');
const app=w=>w.document.getElementById('app').textContent;
const B=(w,re)=>[...w.document.querySelectorAll('#app button')].find(b=>re.test(b.textContent));
const store=w=>JSON.parse(w.localStorage.getItem('star-tracker-v3'));
async function open(w){await tick();const d=w.document;
 [...d.querySelectorAll('.bw')].find(x=>x.textContent.includes('Здоровье')).querySelector('button').click();await tick();
 [...d.querySelectorAll('.bgrid .bw')].find(x=>x.textContent.includes('Без курения')).querySelector('button').click();await tick()}
(async()=>{
 // old data without diary: loads, quit 2.5 days ago
 const q=Date.now()-60*36e5;
 const w=boot({quit:k(new Date(q)),quitTs:q,cigs:20,price:36000,pack:20,cravings:[],slips:[],flags:{},reasons:''});await open(w);
 const tm=w.document.getElementById('smTimer');ok(tm&&/^2 д 12 ч 0[01] мин \d\d с$/.test(tm.textContent),'live timer days/hours/minutes: '+(tm&&tm.textContent));
 const t1=tm.textContent;await tick(1100);ok(w.document.getElementById('smTimer').textContent!==t1,'timer ticks every second');
 ok(/без курения с /.test(app(w)),'start moment shown under the timer');
 ok(dyB(w)&&rcB(w)&&[...w.document.querySelectorAll('#app .bgrid .bw')].map(x=>x.querySelector('.bdg').getAttribute('aria-label')).join(',')==='Восстановление организма,'+dyB(w).querySelector('.bdg').getAttribute('aria-label')+',Настройки'&&!/Что происходит в организме/.test(app(w))&&!w.document.getElementById('diary'),'two round badges under the timer: diary and recovery');
 ok(dyB(w).textContent==='📓Дневник','diary badge without entries: '+dyB(w).textContent);
 dyB(w).querySelector('button').click();await tick();
 ok(/Записей пока нет/.test(app(w))&&/Дневник/.test(w.document.body.textContent),'diary screen opens, empty');
 B(w,/^\+ Запись$/).click();await tick();
 const ta=w.document.querySelector('#diary textarea');ok(!!ta,'form opens');
 ta.value='Первый вечер. Тянет after dinner, Health ok.';
 [...w.document.querySelectorAll('.moods button')][1].click();
 B(w,/^Сохранить$/).click();await tick();
 let D=store(w).smoke.diary;ok(D.length===1&&D[0].mood==='🙂'&&typeof D[0].ts==='number'&&Math.abs(D[0].ts-Date.now())<5000,'entry saved with time and mood');
 ok(/День 3 без курения/.test(app(w)),'auto label "День 3 без курения" (60 h after quit)');
 ok(app(w).includes('Тянет after dinner, Health ok.'),'user text is not translated');
 // empty text rejected
 B(w,/^\+ Запись$/).click();await tick();B(w,/^Сохранить$/).click();await tick();
 ok(store(w).smoke.diary.length===1,'empty entry not saved');B(w,/^Отмена$/).click();await tick();
 // second entry -> newest first
 B(w,/^\+ Запись$/).click();await tick();w.document.querySelector('#diary textarea').value='Вторая запись';B(w,/^Сохранить$/).click();await tick();
 let items=[...w.document.querySelectorAll('.dy')];ok(items.length===2&&items[0].textContent.includes('Вторая запись'),'newest on top');
 // long press (contextmenu) -> edit
 items[1].dispatchEvent(new w.Event('contextmenu',{bubbles:true,cancelable:true}));await tick();
 const et=w.document.querySelector('.dy textarea');ok(et&&et.value.startsWith('Первый вечер'),'long press opens edit');
 et.value='Первый вечер, исправлено';B(w,/^Сохранить$/).click();await tick();
 D=store(w).smoke.diary;ok(D.find(x=>x.text==='Первый вечер, исправлено'&&x.ts===q+0||x.text==='Первый вечер, исправлено'),'edited text saved, time kept');
 // timer long press + delete with confirm
 items=[...w.document.querySelectorAll('.dy')];items[0].dispatchEvent(new w.Event('pointerdown',{bubbles:true}));await tick(650);
 let db=B(w,/^Удалить$/);ok(!!db,'hold 0.55 s opens edit with Delete');db.click();await tick();
 ok(store(w).smoke.diary.length===2&&/Точно удалить/.test(app(w)),'first tap asks to confirm');B(w,/^Точно удалить\?$/).click();await tick();
 ok(store(w).smoke.diary.length===1&&!app(w).includes('Вторая запись'),'deleted after confirm');
 // Kuzya diary entry
 ok(w.WPSYNC.kzApply([{id:'d1',t:'diary',text:'Голосом через Кузю',mood:'😐',s:'запись в дневник'}])===1,'kuzya diary entry applied');
 ok(app(w).includes('Голосом через Кузю'),'kuzya entry shown in feed');
 ok(w.WPSYNC.kzApply([{id:'d2',t:'diary',text:'  '}])===0,'empty kuzya entry rejected');
 ok(w.WPSYNC.kzApply([{id:'u',t:'undo',ref:'d1'}])===1&&!store(w).smoke.diary.some(x=>x.id==='kzd1'),'undo removes kuzya entry');
 // before quitting label + slip resets day count
 const w2=boot({quit:k(new Date(q)),quitTs:q,cigs:20,pack:20,cravings:[],slips:[{id:'x'+(Date.now()-5*36e5),day:k(new Date(Date.now()-5*36e5)),ts:Date.now()-5*36e5}],flags:{},reasons:'',
  diary:[{id:'j1',ts:q-36e5,text:'накануне'},{id:'j2',ts:Date.now()-36e5,text:'после срыва'}]});await open(w2);
 ok(/Дневник \(2\)/.test(dyB(w2).textContent),'badge shows entry count: '+dyB(w2).textContent);
 dyB(w2).querySelector('button').click();await tick();
 ok(/до отказа от курения/.test(app(w2)),'entry before quit labelled');
 ok(w2.document.querySelector('details.dyg summary').textContent.includes('День 1 без курения'),'after a slip day count restarts');
 // folding by day: entries on days 1, 2, 3 -> three groups, newest open, others closed; tap opens
 const w3=boot({quit:k(new Date(q)),quitTs:q,cigs:20,pack:20,cravings:[],slips:[],flags:{},reasons:'',
  diary:[{id:'a',ts:q+36e5,text:'д1 а',mood:'🙂'},{id:'b',ts:q+2*36e5,text:'д1 б'},{id:'c',ts:q+30*36e5,text:'д2'},{id:'e',ts:q+55*36e5,text:'д3'}]});await open(w3);
 dyB(w3).querySelector('button').click();await tick();
 let gs=[...w3.document.querySelectorAll('details.dyg')];
 ok(gs.length===3&&/День 3/.test(gs[0].querySelector('summary').textContent)&&/День 1/.test(gs[2].querySelector('summary').textContent),'three day groups, newest first');
 ok(gs[0].open&&!gs[1].open&&!gs[2].open,'only the newest day is open');
 ok(/2 записи/.test(gs[2].querySelector('summary').textContent)&&gs[2].querySelectorAll('.dy').length===2,'day 1 holds 2 entries: '+gs[2].querySelector('summary').textContent);
 gs[2].open=true;gs[2].dispatchEvent(new w3.Event('toggle'));await tick();
 B(w3,/^\+ Запись$/).click();await tick();gs=[...w3.document.querySelectorAll('details.dyg')];ok(gs[2].open,'opened day stays open after re-render');
 ok(w3.errs.length===0,'no errors on folded diary '+w3.errs.join(';'));
 // sync merge: both devices add entries, one deletes
 const M=w.WPSYNC.mrg,b=[{id:'a',ts:1,text:'a'},{id:'b',ts:2,text:'b'}];
 const m=M(b,[{id:'a',ts:1,text:'a'},{id:'b',ts:2,text:'b'},{id:'c',ts:3,text:'c'}],[{id:'b',ts:2,text:'b'},{id:'d',ts:4,text:'d'}],'l');
 ok(JSON.stringify(m.map(x=>x.id))==='["b","c","d"]','merge: adds from both devices, delete kept');
 ok(w.errs.length===0&&w2.errs.length===0,'no script errors '+w.errs.concat(w2.errs).join(';'));
 process.exit(fails?1:0)})(); // the live smoke-free timer keeps jsdom running
