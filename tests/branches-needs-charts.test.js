const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(''+require('path').join(__dirname,'..','index.html')+'','utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};w.confirm=()=>true}});
const w=dom.window,d=w.document;const errs=[];w.addEventListener('error',e=>errs.push(e.message));
const tick=()=>new Promise(r=>setTimeout(r,20));
const A=()=>d.getElementById('app').textContent.replace(/\s+/g,' ').slice(0,170);
const T=()=>d.getElementById('ttl').textContent;
const btn=t=>[...d.querySelectorAll('button')].find(b=>b.textContent.includes(t));
const bdg=n=>[...d.querySelectorAll('.bw')].find(x=>x.textContent.includes(n)).querySelector('button');
(async()=>{await tick();btn('Начать игру').click();await tick();
console.log('hub badges:',[...d.querySelectorAll('.bl')].map(x=>x.textContent).join(','));
for(const n of ['Дисциплина','Графики','Потребности']){bdg(n).click();await tick();console.log(n,'=>',T(),'|',A());
 if(n==='Потребности'){for(const m of ['Вода','Сон']){bdg(m).click();await tick();console.log('  ',m,'=>',T(),'|',A().slice(0,90));btn('← Назад').click();await tick();}}
 btn('← Назад').click();await tick();}
bdg('Интеллект').click();await tick();console.log('INT:',T(),'|',A());
const ni=d.querySelector('#app input[type=text]');ni.value='Английский';btn('Добавить').click();await tick();
console.log('after add:',d.getElementById('pop').textContent,'| badges',[...d.querySelectorAll('.bgrid .bl')].map(x=>x.textContent).join(','));
d.querySelector('.bgrid .bw button').click();await tick();console.log('skill:',T(),'|',A().slice(0,110));
d.querySelector('#app input[type=number]').value='25';btn('Сохранить запись').click();await tick();console.log('saved',d.getElementById('pop').textContent);
btn('← Назад').click();await tick();console.log('back to:',T());
btn('← Назад').click();await tick();console.log('hub:',T(),[...d.querySelectorAll('.bdg')].map(b=>b.style.background.slice(15,30)).join(' / '));
bdg('Здоровье').click();await tick();console.log('phys badges (no custom):',[...d.querySelectorAll('.bgrid .bl')].map(x=>x.textContent).join(','));
console.log('errors',errs);})();
