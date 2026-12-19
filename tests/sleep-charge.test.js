// Sleep badge drains during the day: green in the afternoon, yellow from 20:00, red from 23:00 (bed time), red after midnight until sleep is logged.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const tick=(ms=20)=>new Promise(r=>setTimeout(r,ms));
const DAY='2026-12-20';
function device(seed,hh,mm){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
 w.scrollTo=()=>{};const RD=w.Date,T=new RD(2026,11,20,hh,mm||0).getTime(),off=T-RD.now();class FD extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}w.Date=FD;
 if(seed)w.localStorage.setItem('star-tracker-v3',JSON.stringify(seed))}});
 const w=dom.window;w.errs=[];w.addEventListener('error',e=>w.errs.push(e.message));return w}
const btn=(w,t)=>[...w.document.querySelectorAll('button')].find(b=>b.textContent.trim()===t);
const S=w=>JSON.parse(w.localStorage.getItem('star-tracker-v3'));
const A=w=>w.document.getElementById('app').textContent.replace(/\s+/g,' ');
async function badgeAt(seed,hh,mm){const w=device(seed,hh,mm);await tick();w.document.querySelector('button[aria-label="Потребности"]').click();await tick();
 const b=w.document.querySelector('button[aria-label="Сон"]'),bg=b.style.background,col=/--ok/.test(bg)?'green':/--xp/.test(bg)?'yellow':/--bad/.test(bg)?'red':'grey',deg=+(bg.match(/ (\d+)deg/)||[])[1];return{w,col,deg}}
(async()=>{
let w=device(null,9);await tick();btn(w,'Начать игру').click();await tick();
const base=S(w);base.profile.wake='';base.profile.bed='';
const good=JSON.parse(JSON.stringify(base));good.needs.sleep=[{day:DAY,hours:8}];
let r=await badgeAt(good,9);ok(r.col==='green'&&r.deg>=300,'9:00 after 8 h: green, nearly full ('+r.col+' '+r.deg+')');
r=await badgeAt(good,15);ok(r.col==='green'&&r.deg<300,'15:00: green, draining ('+r.deg+')');
r=await badgeAt(good,20,30);ok(r.col==='yellow','20:30: yellow ('+r.col+')');
r=await badgeAt(good,22,40);ok(r.col==='yellow','22:40: yellow ('+r.col+')');
r=await badgeAt(good,23,10);ok(r.col==='red'&&r.deg<20,'23:10: red, almost empty ('+r.col+' '+r.deg+')');
const an=[...r.w.document.querySelectorAll('button')].find(b=>/Все потребности|All needs/.test(b.textContent));an.click();await tick();ok(/Сон.{0,40}8 ч из 7.5 · пора спать/.test(A(r.w)),'all needs: sleep bar says time for bed: '+(A(r.w).match(/Сон.{0,60}/)||[''])[0]);
ok(r.w.errs.length===0,'no errors '+r.w.errs);
const bed22=JSON.parse(JSON.stringify(good));bed22.profile.bed='22:00';
r=await badgeAt(bed22,22,10);ok(r.col==='red','bed time 22:00 in profile: red at 22:10 ('+r.col+')');
const late=JSON.parse(JSON.stringify(good));late.profile.bed='01:00';
r=await badgeAt(late,23,30);ok(r.col==='red','bed time after midnight: still red by 23:00 ('+r.col+')');
const shortS=JSON.parse(JSON.stringify(base));shortS.needs.sleep=[{day:DAY,hours:5}];
r=await badgeAt(shortS,10);ok(r.col==='red','5 h sleep: red in the morning ('+r.col+')');
const none=JSON.parse(JSON.stringify(base));none.needs.sleep=[{day:'2026-12-19',hours:8}];
r=await badgeAt(none,0,30);ok(r.col==='red','00:30, new day, nothing logged: red ('+r.col+')');
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0)})();
