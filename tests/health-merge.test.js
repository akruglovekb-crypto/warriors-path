// Health (former Physical) holds the activities plus a Smoke-free badge; old Health tab is gone from the hub; craving section removed, old craving data kept.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const tick=()=>new Promise(r=>setTimeout(r,20));
(async()=>{
const q=dk(new Date(Date.now()-3*864e5)),t0=Date.now()-3*864e5-2*36e5;
const smoke={quit:q,quitTs:t0,cigs:20,price:30000,pack:20,cravings:[{id:'c1',ts:1},{id:'c2',ts:2}],slips:[],flags:{},reasons:''};
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};
 w.localStorage.setItem('star-tracker-v3',JSON.stringify({v:3,days:{},tests:[],results:[],photos:[],start:q,smoke,cfg:{xp:100,goals:{morning:3},ranks:[0,300,900,2000,4000,8000]}}))}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));await tick();
const hub=[...d.querySelectorAll('.bl')].map(x=>x.textContent);
ok(hub.filter(x=>x==='Здоровье').length===1,'hub has one Здоровье: '+hub.join(','));
ok(!hub.includes('Физика'),'no Физика on hub');ok(hub.includes('Потребности'),'Потребности stay on hub');
[...d.querySelectorAll('.bw')].find(x=>x.textContent.includes('Здоровье')).querySelector('button').click();await tick();
ok(d.getElementById('ttl').textContent==='Здоровье','Health screen title');
const sb=[...d.querySelectorAll('.bgrid .bw')].find(x=>x.textContent.includes('Без курения'));
ok(!!sb,'Smoke-free badge on Health screen');
ok(sb.querySelector('.bi').textContent==='3','badge shows 3 days: '+sb.querySelector('.bi').textContent);
ok(/var\(--ok\)/.test(sb.querySelector('button').getAttribute('style')),'green ring');
sb.querySelector('button').click();await tick();
const a=d.getElementById('app').textContent;
ok(d.getElementById('ttl').textContent==='Без курения','opens smoke-free screen');
ok(!/Я курил/.test(a)&&/Настройки/.test(a),'slip moved into Settings badge');
ok(!/Тяга — я держусь/.test(a),'craving button removed');ok(!/Набор против тяги/.test(a),'craving toolbox removed');
d.querySelector('#navL button').click();await tick();ok(d.getElementById('ttl').textContent==='Здоровье','back goes to Health');
const s=JSON.parse(w.localStorage.getItem('star-tracker-v3')||'{}');ok(!s.smoke||s.smoke.cravings.length===2,'old cravings kept');
// "All needs" from Needs still opens the needs list, without the old switch
d.querySelector('#navL button').click();await tick();
[...d.querySelectorAll('.bw')].find(x=>x.textContent.includes('Потребности')).querySelector('button').click();await tick();
[...d.querySelectorAll('#app button')].find(b=>/Все потребности/.test(b.textContent)).click();await tick();
const n=d.getElementById('app').textContent;ok(!/^Потребности\s*Без курения/.test(n)&&![...d.querySelectorAll('#app button')].some(b=>b.textContent==='Без курения'),'no Needs/Smoke-free switch');
ok(d.getElementById('ttl').textContent==='Потребности','All needs title');
ok(!errs.length,'no errors '+errs.join(';'));
process.exitCode=fails?1:0})();
