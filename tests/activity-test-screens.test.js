const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(''+require('path').join(__dirname,'..','index.html')+'','utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};}});
const w=dom.window,d=w.document;const errs=[];w.addEventListener('error',e=>errs.push(e.message));
const tick=()=>new Promise(r=>setTimeout(r,20));
const A=()=>d.getElementById('app').textContent.replace(/\s+/g,' ').slice(0,200);
const T=()=>d.getElementById('ttl').textContent;
const btn=t=>[...d.querySelectorAll('button')].find(b=>b.textContent.includes(t));
(async()=>{await tick();btn('Начать игру').click();await tick();
[...d.querySelectorAll('.bw')].find(x=>x.textContent.includes('Здоровье')).querySelector('button').click();await tick();
// activity: Walking (2nd badge)
d.querySelectorAll('.bgrid .bw button')[1].click();await tick();console.log('act:',T(),'|',A());
const inp=d.querySelector('#app input[type=number]');inp.value='40';btn('Сохранить запись').click();await tick();console.log('saved:',d.getElementById('pop').textContent,'|',A().slice(0,120));
console.log('stored:',JSON.stringify(JSON.parse(w.localStorage.getItem('star-tracker-v3')).days));
btn('Убрать').click();await tick();console.log('removed:',d.getElementById('pop').textContent);
btn('← Назад').click();await tick();
const gl=[...d.querySelectorAll('.bgrid .bl')].map(x=>x.textContent);console.log('phys grid:',gl.join(','));
if(gl.some(x=>/Отжимания|Подтягивания|дистанция/.test(x)))throw new Error('tests must not be in the activity grid');
if(!/Отжимания/.test(A()+d.getElementById('app').textContent))throw new Error('tests section missing');
btn('Тесты').click();await tick();console.log('tests tab:',T());btn('← Назад').click();await tick();
// open a test screen from My stats (Log result)
btn('← Назад').click();await tick();d.querySelector('.hold.tap').click();await tick();
[...d.querySelectorAll('#app button')].find(b=>b.textContent==='Записать результат').click();await tick();console.log('test:',T(),'|',A());
const ti=d.querySelector('#app input[type=number]');ti.value='8';btn('Записать результат').click();await tick();console.log('logged:',d.getElementById('pop').textContent,'|',A().slice(0,200));
btn('Удалить').click();await tick();console.log('del:',d.getElementById('pop').textContent);
btn('← Назад').click();await tick();btn('← Назад').click();await tick();[...d.querySelectorAll('.bw')].find(x=>x.textContent.includes('Здоровье')).querySelector('button').click();await tick();btn('Весь день целиком').click();await tick();console.log('full:',T());
console.log('errors',errs);})();
