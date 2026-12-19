// Physical badge on the hub: 0 activities today = red, 1 = yellow (half ring), 2+ = green (full ring).
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const td=dk(new Date()),yd=dk(new Date(Date.now()-864e5));
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const tick=()=>new Promise(r=>setTimeout(r,20));
async function run(m,ydM){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};
 const days={};if(m)days[td]={m};if(ydM)days[yd]={m:ydM};
 w.localStorage.setItem('star-tracker-v3',JSON.stringify({v:3,days,tests:[],results:[],photos:[],start:yd,cfg:{xp:100,goals:{morning:3,walk:5,swim:3},ranks:[0,300,900,2000,4000,8000]}}));}});
 await tick();const d=dom.window.document;const b=[...d.querySelectorAll('.bw')].find(x=>/Физика|Physical/.test(x.textContent)).querySelector('button');
 const bg=b.getAttribute('style')||'';dom.window.close();return bg}
(async()=>{
let bg=await run(null,{morning:30,walk:30,swim:30});ok(/--bad\) 360deg/.test(bg),'0 today (even with 3 yesterday) -> red full: '+bg);
bg=await run({swim:40});ok(/--xp\) 180deg/.test(bg),'1 today -> yellow half: '+bg);
bg=await run({swim:40,walk:20});ok(/--ok\) 360deg/.test(bg),'2 today -> green full: '+bg);
bg=await run({swim:40,walk:20,home:10});ok(/--ok\) 360deg/.test(bg),'3 today -> green full');
process.exitCode=fails?1:0})();
