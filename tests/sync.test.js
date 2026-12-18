// Google Drive sync: three-way merge and a full phone <-> computer round trip with a fake Drive.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const tick=(ms=20)=>new Promise(r=>setTimeout(r,ms));
const CID='123-abc.apps.googleusercontent.com';

// Fake Drive (only files this app created) shared by both "devices".
const drive={file:null,version:0,folder:null,calls:0};
function fakeFetch(url,o={}){drive.calls++;const u=new URL(url),m=(o.method||'GET');
 const res=(code,body)=>Promise.resolve({ok:code<300,status:code,json:()=>Promise.resolve(typeof body==='string'?JSON.parse(body):body)});
 if(!/^Bearer tok/.test(o.headers&&o.headers.Authorization||''))return res(401,{});
 if(u.pathname==='/drive/v3/files'&&m==='GET'){const q=u.searchParams.get('q');
  if(/folder/.test(q))return res(200,{files:drive.folder?[{id:drive.folder}]:[]});
  return res(200,{files:drive.file?[{id:'f1',version:String(drive.version)}]:[]})}
 if(u.pathname==='/drive/v3/files'&&m==='POST'){const b=JSON.parse(o.body);if(b.name!=='Путь воина')return res(400,{});drive.folder='d1';return res(200,{id:'d1'})}
 if(u.pathname==='/drive/v3/files/f1'&&u.searchParams.get('alt')==='media')return res(200,drive.file);
 if(u.pathname==='/drive/v3/files/f1')return res(200,{id:'f1',version:String(drive.version)});
 if(u.pathname==='/upload/drive/v3/files'&&m==='POST'){const b=o.body;const parts=b.split(/\r\n--wpsync\d+/);const meta=JSON.parse(parts[0].split('\r\n\r\n')[1]);
  if(meta.parents[0]!==drive.folder)return res(400,{});drive.file=parts[1].split('\r\n\r\n')[1];drive.version++;return res(200,{id:'f1'})}
 if(u.pathname==='/upload/drive/v3/files/f1'&&m==='PATCH'){drive.file=o.body;drive.version++;return res(200,{id:'f1'})}
 return res(404,{})}

function device(seed){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
 w.scrollTo=()=>{};w.confirm=()=>true;w.fetch=fakeFetch;
 w.google={accounts:{oauth2:{initTokenClient:(c)=>({requestAccessToken:()=>setTimeout(()=>c.callback({access_token:'tok',expires_in:3600}),5)})}}};
 if(seed)w.localStorage.setItem('star-tracker-v3',JSON.stringify(seed));}});
 const w=dom.window;w.errs=[];w.addEventListener('error',e=>w.errs.push(e.message));return w}
const btn=(w,t)=>[...w.document.querySelectorAll('button')].find(b=>b.textContent.trim()===t);
const app=w=>w.document.getElementById('app').textContent;

(async()=>{
// ---- merge unit checks ----
const w0=device();const S=w0.WPSYNC;
let b={a:[{id:1,v:1},{id:2,v:1}],x:1},l={a:[{id:1,v:1},{id:2,v:1},{id:3,v:1}],x:1},r={a:[{id:2,v:1},{id:4,v:1}],x:2};
let m=S.mrg(b,l,r,'l');
ok(JSON.stringify(m.a.map(x=>x.id))==='[2,3,4]','adds from both sides kept, delete on one side wins: '+JSON.stringify(m.a.map(x=>x.id)));
ok(m.x===2,'field changed on one side only is taken');
m=S.mrg({d:{'2026-01-01':{mood:3}}},{d:{'2026-01-01':{mood:4},'2026-01-02':{mood:1}}},{d:{'2026-01-01':{mood:5},'2026-01-03':{mood:2}}},'r');
ok(Object.keys(m.d).length===3&&m.d['2026-01-01'].mood===5,'days union; same day edited on both -> newer side');
m=S.mrg(undefined,{sleep:[{day:'a',hours:7}]},{sleep:[{day:'b',hours:8}]},'r');
ok(m.sleep.length===2,'sleep entries keyed by day merge without base');
const big='data:image/jpeg;base64,'+'A'.repeat(5000);
b=S.slim({photos:[{id:'p1',ts:1,data:big}]});
ok(b.photos[0].data.length<40,'base copy stores photos as short fingerprints');
m=S.mrg(b,{photos:[]},{photos:[{id:'p1',ts:1,data:big}]},'r');
ok(m.photos.length===0,'photo deleted on this device is not brought back');
m=S.mrg(undefined,{w:[{id:'a',ts:5},{id:'b',ts:1}]},{w:[{id:'c',ts:3}]},'l');
ok(m.w.map(x=>x.id).join()==='b,c,a','records with time stamps stay in time order');

// ---- end to end ----
const k=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=k(new Date()),yest=k(new Date(Date.now()-864e5));
const phoneSeed=JSON.parse(w0.localStorage.getItem('star-tracker-v3')||'null')||JSON.parse(JSON.stringify(S.st()));
phoneSeed.start=yest;phoneSeed.days={[yest]:{m:{walk:30},energy:'4',mood:'4',intensity:'',note:'phone'}};phoneSeed.cfg.lang='ru';
phoneSeed.photos=[{id:'p1',ts:1,data:big,bests:{},mins:{}}];
const phone=device(phoneSeed);await tick();
phone.WPSYNC.sy().cid=CID;phone.localStorage.setItem('wp-sync',JSON.stringify({cid:CID}));
// Profile shows the sync card with the sign-in button (translated)
const pd=device(phoneSeed);pd.localStorage.setItem('wp-sync',JSON.stringify({cid:CID}));
phone.WPSYNC.sy().cid=CID;
let r1=await phone.WPSYNC.syncNow(true);
ok(drive.folder==='d1','folder «Путь воина» created on Drive');
ok(r1&&drive.file&&JSON.parse(drive.file).data.days[yest].note==='phone','phone uploads its data on first sign-in');

const pc=device();await tick();
pc.WPSYNC.sy().cid=CID;pc.document.querySelector('button');
// fresh computer: start screen offers sign-in
const pc2=device();pc2.localStorage.setItem('wp-sync',JSON.stringify({cid:CID}));
const pc3=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};w.fetch=fakeFetch;w.localStorage.setItem('wp-sync',JSON.stringify({cid:CID}));
 w.google={accounts:{oauth2:{initTokenClient:(c)=>({requestAccessToken:()=>setTimeout(()=>c.callback({access_token:'tok',expires_in:3600}),5)})}}}}}).window;
pc3.errs=[];pc3.addEventListener('error',e=>pc3.errs.push(e.message));
await tick();
const sb=btn(pc3,'Войти через Google');ok(!!sb,'fresh computer start screen shows "Войти через Google"');
sb.click();await tick(200);
ok(pc3.WPSYNC.st().start===yest&&pc3.WPSYNC.st().photos.length===1,'computer receives phone data (start date and photo)');
ok(/День 2/.test(app(pc3)),'computer shows the hero screen after sync: '+app(pc3).slice(0,60));

// computer logs today, phone logs weight; both end up with both
pc3.WPSYNC.st().days[today]={m:{swim:45},energy:'',mood:'',intensity:'',note:'pc'};
pc3.eval('void 0');
await pc3.WPSYNC.syncNow(false);
phone.WPSYNC.st().weights=(phone.WPSYNC.st().weights||[]).concat([{id:'w1',day:today,amount:81}]);
phone.WPSYNC.sy().mt=Date.now();
await phone.WPSYNC.syncNow(false);
ok(phone.WPSYNC.st().days[today]&&phone.WPSYNC.st().days[today].note==='pc','phone gets the computer entry');
await pc3.WPSYNC.syncNow(false);
ok((pc3.WPSYNC.st().weights||[]).some(x=>x.id==='w1'),'computer gets the phone weight');
ok(JSON.parse(phone.localStorage.getItem('star-tracker-v3')).days[today].note==='pc','merged data is saved on the phone');

// expired sign-in: auto sync does not open a popup, shows the tap-to-sync hint
const s=pc3.WPSYNC.sy();s.tok=null;s.exp=0;
const r2=await pc3.WPSYNC.syncNow(false);ok(r2===false,'expired sign-in: background sync waits for a tap');
pc3.document.querySelector('.pbtn')&&0;
// re-render overview
const back=[...pc3.document.querySelectorAll('button')];
pc3.WPSYNC.st();pc3.dispatchEvent(new pc3.PopStateEvent('popstate'));await tick();
ok(!!btn(pc3,'☁ Нажми, чтобы синхронизировать'),'overview shows the tap-to-sync button');

// computer signs in first with an empty tracker, phone joins later: phone data must win
drive.file=null;drive.folder=null;
const pcA=device();await tick();pcA.WPSYNC.sy().cid=CID;await pcA.WPSYNC.syncNow(true);
const ph2=device(phoneSeed);await tick();ph2.WPSYNC.sy().cid=CID;await ph2.WPSYNC.syncNow(true);
ok(ph2.WPSYNC.st().start===yest&&ph2.WPSYNC.st().cfg.lang==='ru'&&JSON.parse(drive.file).data.start===yest,'empty computer first, then phone: phone settings and start date kept');
await pcA.WPSYNC.syncNow(false);ok(pcA.WPSYNC.st().start===yest,'computer then gets the phone data');
[w0,phone,pc,pc2,pc3,pcA,ph2].forEach(w=>ok(w.errs.length===0,'no script errors '+w.errs.join('|')));
console.log(fails?fails+' FAILED':'all passed');process.exit(fails?1:0)})();
