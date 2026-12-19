// Smoke-free: badges Recovery, Diary, Settings; slip hidden in Settings; smooth "not smoked" and "saved"; fun stats card.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const tick=(ms=30)=>new Promise(r=>setTimeout(r,ms));
const k=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function boot(smoke,extra){const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};
 const s=Object.assign({v:3,days:{},tests:[],results:[],photos:[],start:k(new Date(Date.now()-10*864e5)),cfg:{xp:100,goals:{},ranks:[0,300,900,2000,4000,8000],lang:'ru'},smoke},extra||{});
 w.localStorage.setItem('star-tracker-v3',JSON.stringify(s))}});const w=dom.window;w.errs=[];w.addEventListener('error',e=>w.errs.push(e.message));return w}
const app=w=>w.document.getElementById('app').textContent;
const store=w=>JSON.parse(w.localStorage.getItem('star-tracker-v3'));
async function open(w){await tick();const d=w.document;
 [...d.querySelectorAll('.bw')].find(x=>x.textContent.includes('Здоровье')).querySelector('button').click();await tick();
 [...d.querySelectorAll('.bgrid .bw')].find(x=>x.textContent.includes('Без курения')).querySelector('button').click();await tick()}
(async()=>{
 const base={cigs:20,price:36000,pack:20,cravings:[],slips:[],flags:{},reasons:'',diary:[]};
 // 1 h 30 min after quitting: 1 cigarette not smoked (72 min each), not 20
 let q=Date.now()-90*6e4,w=boot(Object.assign({},base,{quit:k(new Date(q)),quitTs:q}));await open(w);
 let a=app(w);
 ok(/не выкурено сигарет: 1(?!\d)/.test(a),'smooth count after 1.5 h: '+(a.match(/не выкурено сигарет: \d+/)||[])[0]);
 ok(/сэкономлено: 1[\s ]800 VND/.test(a)&&!/накоплено/.test(a),'saved, not накоплено: '+(a.match(/сэкономлено: [^V]*VND/)||[])[0]);
 ok(!/Я курил|Я сорвался/.test(a),'no slip button on the main screen');
 const lbs=[...w.document.querySelectorAll('#app .bgrid .bdg')].map(b=>b.getAttribute('aria-label'));
 ok(lbs.length===3&&lbs[0]==='Восстановление организма'&&/^Дневник/.test(lbs[1])&&lbs[2]==='Настройки','badges in order: '+lbs.join(' | '));
 ok(/Смешная статистика/.test(a)&&/Не выкуренные сигареты в ряд/.test(a),'fun stats card shown');
 ok(!w.document.querySelector('#app details'),'old settings fold removed');
 ok(/Копим на первый cà phê sữa đá/.test(a)&&!/0 кофе|0 сникерс/.test(a),'early: saving up for the first coffee, no zero counts');
 // 2.5 days: 50 cigarettes = 4.2 m, longer than a house; money lines
 q=Date.now()-60*36e5;w=boot(Object.assign({},base,{quit:k(new Date(q)),quitTs:q}));await open(w);a=app(w);
 ok(/не выкурено сигарет: 50(?!\d)/.test(a),'50 after 2.5 days');
 ok(/4,2 м: длиннее, чем одноэтажный дом/.test(a),'length vs house: '+(a.match(/в ряд — [^д]*д[^ ]*/)||[])[0]);
 ok(/дальше: городской автобус 🚌 \(12 м\) — через 5 дней/.test(a),'next landmark with days: '+(a.match(/дальше: город[^)]*\) — через [^ ]+ [^ ]+/)||[])[0]);
 ok(/Хватит на 3 кофе cà phê sữa đá или 1 тарелку фо/.test(a),'coffee and pho (90 000 VND)');
 ok(/2 сникерса/.test(a)&&/3 кг манго/.test(a)&&/7 кокосов/.test(a),'snickers, mango, coconuts');
 ok(/Уже можно позволить: билет в кино CGV/.test(a)&&/дальше: книга/.test(a),'big item reached and next');
 ok(/Не потрачено на курение: 4 ч 10 мин — это 2 фильма/.test(a),'time not spent');
 ok(/Возвращено жизни: ≈17 часов/.test(a),'life back');
 ok(/Не сожжено табака: 50 г — тяжелее, чем куриное яйцо/.test(a),'tobacco weight');
 // timer tick keeps the numbers live
 await tick(1100);ok(/не выкурено сигарет: 50/.test(app(w)),'still correct after a tick');
 // Settings screen: fields + slip with confirmation
 [...w.document.querySelectorAll('#app .bdg')].find(b=>b.getAttribute('aria-label')==='Настройки').click();await tick();
 a=app(w);ok(w.document.getElementById('ttl').textContent==='Без курения: настройки','settings screen title');
 ok(/Сигарет в день/.test(a)&&/Цена пачки/.test(a)&&/Сорвался/.test(a),'settings fields and slip section');
 const sb=[...w.document.querySelectorAll('#app button')].find(b=>/Я сорвался/.test(b.textContent));sb.click();await tick();
 ok(store(w).smoke.slips.length===0,'one tap does not reset');sb.click();await tick();
 ok(store(w).smoke.slips.length===1&&w.document.getElementById('ttl').textContent==='Без курения','second tap logs slip and returns');
 ok(/Срыв — не конец/.test(app(w)),'slip tip shown');
 // other currency: no money comparisons; privacy hides fun stats
 w=boot(Object.assign({},base,{quit:k(new Date(q)),quitTs:q}),{fin:{cur:'USD',loan:{start:null,entries:[]},sav:{goal:null,entries:[]}}});await open(w);a=app(w);
 ok(!/cà phê/.test(a)&&/Не выкуренные сигареты/.test(a),'no VND items for other currency');
 w=boot(Object.assign({},base,{quit:k(new Date(q)),quitTs:q}),{profile:{priv:true}});await open(w);a=app(w);
 ok(/Скрыто в режиме приватности/.test(a)&&!/кофе/.test(a),'privacy hides fun stats');
 // no cigs set
 w=boot(Object.assign({},base,{cigs:null,quit:k(new Date(q)),quitTs:q}));await open(w);ok(/Укажи в настройках/.test(app(w)),'hint without numbers');
 ok(!w.errs.length,'no script errors '+w.errs.join(';'));
 console.log(fails?fails+' FAILED':'all ok');process.exit(fails?1:0)})();
