// Backup card, file load, weekly backup quest, PWA tags.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const old=dk(new Date(Date.now()-10*864e5));
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};
 w.localStorage.setItem('star-tracker-v3',JSON.stringify({v:3,days:{},tests:[],results:[],photos:[],start:old,cfg:{xp:100,goals:{},ranks:[0,300,900,2000,4000,8000]}}));
 w.URL.createObjectURL=()=>'blob:x';w.URL.revokeObjectURL=()=>{};}});
const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));
const tick=()=>new Promise(r=>setTimeout(r,30));const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)process.exitCode=1};
(async()=>{await tick();
ok(d.querySelector('link[rel=manifest]'),'manifest link');ok(d.querySelector('link[rel=apple-touch-icon]'),'apple icon');
const m=JSON.parse(fs.readFileSync(path.join(__dirname,'..','manifest.webmanifest'),'utf8'));ok(m.icons.length===3&&m.display==='standalone','manifest content');
for(const i of m.icons)ok(fs.existsSync(path.join(__dirname,'..',i.src)),'icon file '+i.src);
[...d.querySelectorAll('#app button')].find(b=>/^Миссии/.test(b.textContent)).click();await tick();
ok(/Сохранить резервную копию/.test(d.getElementById('app').textContent),'weekly backup quest shown after 10 days');
[...d.querySelectorAll('#navL button')][0].click();await tick();
d.querySelector('.pbtn').click();await tick();
const app=()=>d.getElementById('app').textContent;
ok(/Последняя копия: ещё не было/.test(app()),'backup card: never');
[...d.querySelectorAll('#app button')].find(b=>b.textContent==='Сохранить файл копии').click();await tick();
ok(/Последняя копия: сегодня/.test(app()),'backup date set');
const saved=JSON.parse(w.localStorage.getItem('star-tracker-v3'));ok(saved.cfg.bk===dk(new Date()),'bk stored');
// load a file
const fi=d.querySelector('#app input[type=file][accept^=".json"]');const bak=JSON.stringify(Object.assign({},saved,{cfg:Object.assign({},saved.cfg,{name:'КУЗЯ'})}));
Object.defineProperty(fi,'files',{value:[new w.File([bak],'b.json',{type:'application/json'})]});fi.dispatchEvent(new w.Event('change'));await new Promise(r=>setTimeout(r,100));
const lb=[...d.querySelectorAll('#app button')].find(b=>/Заменить данные/.test(b.textContent));ok(lb,'confirm button appears');lb.click();await tick();
ok(/КУЗЯ/.test(app())&&/Данные загружены/.test(d.getElementById('pop').textContent),'file loaded, back on hub');
ok(!/Сохранить резервную копию/.test(app()),'quest gone after backup');
// bad file
d.querySelector('.pbtn').click();await tick();const f2=d.querySelector('#app input[type=file][accept^=".json"]');
Object.defineProperty(f2,'files',{value:[new w.File(['hello'],'x.txt')]});f2.dispatchEvent(new w.Event('change'));await new Promise(r=>setTimeout(r,100));
ok(/Это не файл копии/.test(d.getElementById('pop').textContent),'bad file rejected');
const lat=(app().match(/[A-Za-z]{4,}/g)||[]).filter(x=>!/^(English|VND|XP|Google)$/.test(x));ok(!lat.length,'no English leftovers: '+lat.join(','));
console.log('errors',errs);})();
// install button appears on beforeinstallprompt
setTimeout(async()=>{let prompted=0;const ev=new w.Event('beforeinstallprompt');ev.prompt=()=>{prompted++};ev.userChoice=Promise.resolve({outcome:'accepted'});
[...d.querySelectorAll('#navL button')][0].click();await tick();w.dispatchEvent(ev);await tick();const b=[...d.querySelectorAll('#app button')].find(x=>/Установить приложение/.test(x.textContent));ok(b,'install button shown');
b.click();await tick();ok(prompted===1&&![...d.querySelectorAll('#app button')].some(x=>/Установить приложение/.test(x.textContent)),'install prompt called, button hidden');},800);
