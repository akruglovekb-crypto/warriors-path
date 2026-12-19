// Кузя mailbox: entries from the description of Kuzya's Drive file are applied once, undo works, sync dedups, no-access shows the connect button.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const tick=(ms=20)=>new Promise(r=>setTimeout(r,ms));
const CID='123-abc.apps.googleusercontent.com',KZF='1GKIFn8KsFPF8A5ub-z7_aLdMpBjzcOfG';
const drive={file:null,version:0,folder:null,inbox:{app:'kuzya-inbox',v:1,e:[]},granted:false,picked:0};
function fakeFetch(url,o={}){const u=new URL(url),m=(o.method||'GET');
 const res=(code,body)=>Promise.resolve({ok:code<300,status:code,json:()=>Promise.resolve(typeof body==='string'?JSON.parse(body):body)});
 if(!/^Bearer tok/.test(o.headers&&o.headers.Authorization||''))return res(401,{});
 if(u.pathname==='/drive/v3/files/'+KZF)return drive.granted?res(200,{description:JSON.stringify(drive.inbox)}):res(404,{});
 if(u.pathname==='/drive/v3/files'&&m==='GET'){const q=u.searchParams.get('q');
  if(/folder/.test(q))return res(200,{files:drive.folder?[{id:drive.folder}]:[]});
  return res(200,{files:drive.file?[{id:'f1',version:String(drive.version)}]:[]})}
 if(u.pathname==='/drive/v3/files'&&m==='POST'){drive.folder='d1';return res(200,{id:'d1'})}
 if(u.pathname==='/drive/v3/files/f1'&&u.searchParams.get('alt')==='media')return res(200,drive.file);
 if(u.pathname==='/drive/v3/files/f1')return res(200,{id:'f1',version:String(drive.version)});
 if(u.pathname==='/upload/drive/v3/files'&&m==='POST'){const parts=o.body.split(/\r\n--wpsync\d+/);drive.file=parts[1].split('\r\n\r\n')[1];drive.version++;return res(200,{id:'f1'})}
 if(u.pathname==='/upload/drive/v3/files/f1'&&m==='PATCH'){drive.file=o.body;drive.version++;return res(200,{id:'f1'})}
 return res(404,{})}
function device(seed){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
 w.scrollTo=()=>{};w.confirm=()=>true;w.fetch=fakeFetch;
 const P={ViewId:{DOCS:'docs'},Action:{PICKED:'picked'},Response:{ACTION:'action'}};
 function DocsView(){this.ids=null}DocsView.prototype.setFileIds=function(x){this.ids=x;return this};DocsView.prototype.setMimeTypes=function(){return this};P.DocsView=DocsView;
 function PB(){this.c={}}['addView','setOAuthToken','setDeveloperKey','setAppId','setLocale','setTitle','setCallback'].forEach(k=>PB.prototype[k]=function(v){this.c[k]=v;return this});
 PB.prototype.build=function(){const c=this.c;return{setVisible:()=>{drive.picked++;drive.lastPick=c;setTimeout(()=>{drive.granted=true;c.setCallback({action:'picked',docs:[{id:KZF}]})},5)}}};P.PickerBuilder=PB;
 w.google={picker:P,accounts:{oauth2:{initTokenClient:(c)=>({requestAccessToken:()=>setTimeout(()=>c.callback({access_token:'tok',expires_in:3600}),5)})}}};
 if(seed)w.localStorage.setItem('star-tracker-v3',JSON.stringify(seed));w.localStorage.setItem('wp-sync',JSON.stringify({cid:CID}))}});
 const w=dom.window;w.errs=[];w.addEventListener('error',e=>w.errs.push(e.message));return w}
const btn=(w,t)=>[...w.document.querySelectorAll('button')].find(b=>b.textContent.trim()===t);
const app=w=>w.document.getElementById('app').textContent;
const k=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=k(new Date()),yest=k(new Date(Date.now()-864e5));
(async()=>{
const w0=device();await tick();
const seed=JSON.parse(JSON.stringify(w0.WPSYNC.st()));seed.start=yest;seed.cfg.lang='ru';seed.days={[today]:{m:{walk:20},energy:'',mood:'',intensity:'',note:''}};
const phone=device(seed);await tick();
await phone.WPSYNC.syncNow(true);await tick(50);
ok(phone.WPSYNC.sy().kz===0,'no access to Kuzya file yet: remembered as not connected');
// open profile and find the connect button
phone.WPSYNC.st();phone.document.querySelector('.pbtn').click();await tick();
const cb=btn(phone,'🐱 Подключить Кузю');ok(!!cb,'profile shows "🐱 Подключить Кузю"');
drive.inbox.e=[
 {id:'a1',t:'test',test:'Отжимания',v:30,day:today,s:'отжимания 30'},
 {id:'a2',t:'act',a:'walk',min:40,day:today,s:'прогулка 40 мин'},
 {id:'a3',t:'water',ml:500,s:'вода 500 мл'},
 {id:'a4',t:'sleep',h:7.5,day:today},
 {id:'a5',t:'mood',v:4},
 {id:'a6',t:'weight',kg:82.4,day:yest},
 {id:'a7',t:'meal',slot:'Lunch',type:'cooked',q:'full'},
 {id:'a8',t:'craving'},
 {id:'a9',t:'act',a:'unknown-skill',min:10},
 {id:'a10',t:'note',text:'Кузя: хороший день'}];
cb.click();await tick(120);
ok(drive.picked===1&&drive.lastPick.addView.ids===KZF,'picker opened on Kuzya file with app id and key: '+JSON.stringify([drive.lastPick.setAppId,!!drive.lastPick.setDeveloperKey]));
const S=phone.WPSYNC.st();
ok(phone.WPSYNC.sy().kz===1,'after picking, Kuzya is connected');
ok(S.results.some(r=>r.id==='kza1'&&r.testId==='t1'&&r.value===30&&r.day===today),'push-ups result added');
ok(S.days[today].m.walk===60,'walk minutes added to existing 20: '+S.days[today].m.walk);
ok(S.needs.water.some(x=>x.id==='kza3'&&x.ml===500),'water added');
ok(S.needs.sleep.some(x=>x.day===today&&x.hours===7.5),'sleep logged');
ok(S.days[today].mood==='4','mood set');
ok(S.weights.some(x=>x.id==='kza6'&&x.amount===82.4&&x.day===yest),'weight for yesterday');
ok(S.needs.meals.some(x=>x.id==='kza7'&&x.q==='full'&&x.type==='cooked'),'meal added');
ok(S.smoke.cravings.some(x=>x.id==='kza8'),'craving added');
ok(S.kz.done.a9&&S.kz.done.a9.bad===1,'unknown activity marked bad, not applied');
ok(/хороший день/.test(S.days[today].note),'note added');
ok(/Кузя: отжимания 30, прогулка 40 мин/.test(phone.document.getElementById('pop').textContent),'toast shows what Kuzya added: '+phone.document.getElementById('pop').textContent);
ok(/Кузя подключён/.test(app(phone)),'profile says Kuzya is connected');
// pulling again changes nothing
let n=await phone.WPSYNC.kzPull('tok');ok(n===0&&S.days[today].m.walk===60&&S.results.filter(r=>r.id==='kza1').length===1,'second pull applies nothing twice');
// sync to Drive, then computer joins: gets data, does not re-apply
await phone.WPSYNC.syncNow(false);await tick(60);
const pc=device();await tick();await pc.WPSYNC.syncNow(true);await tick(100);
const C=pc.WPSYNC.st();
ok(C.days[today]&&C.days[today].m.walk===60,'computer gets entries via sync and does not add walk twice: '+(C.days[today]&&C.days[today].m.walk));
ok(C.results.filter(r=>r.id==='kza1').length===1,'computer has one push-ups result');
ok(pc.WPSYNC.sy().kz===1,'computer is connected without picking again');
// undo + new entry, applied on computer
drive.inbox.e.push({id:'b1',t:'undo',ref:'a2',s:'отмена прогулки'},{id:'b2',t:'undo',ref:'a1'},{id:'b3',t:'undo',ref:'a4'},{id:'b4',t:'water',ml:250});
n=await pc.WPSYNC.kzPull('tok');
ok(n===4,'undo entries applied: '+n);
ok(C.days[today].m.walk===20,'walk undo back to 20');
ok(!C.results.some(r=>r.id==='kza1'),'push-ups result removed');
ok(!C.needs.sleep.some(x=>x.day===today),'sleep undo removes the night');
await pc.WPSYNC.syncNow(false);await tick(60);await phone.WPSYNC.syncNow(false);await tick(100);
const S2=phone.WPSYNC.st();
ok(S2.days[today].m.walk===20&&!S2.results.some(r=>r.id==='kza1'),'phone gets the undo through sync');
ok(S2.needs.water.filter(x=>x.id==='kzb4').length===1,'phone has the new water once');
// undo of an entry that never arrived: the entry is then skipped
n=phone.WPSYNC.kzApply([{id:'c1',t:'undo',ref:'c0'},{id:'c0',t:'water',ml:999}]);
ok(!S2.needs.water.some(x=>x.ml===999),'cancelled before arrival: not applied');
// garbage is ignored
n=phone.WPSYNC.kzApply([null,5,{t:'water',ml:100},{id:'',t:'water'},{id:'z',t:'water',ml:-5}]);ok(n===0,'bad entries ignored');
[w0,phone,pc].forEach(w=>ok(w.errs.length===0,'no script errors '+w.errs.join('|')));
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0)})();
