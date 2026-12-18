const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(''+require('path').join(__dirname,'..','index.html')+'','utf8');
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.scrollTo=()=>{};}});
const w=dom.window,d=w.document;const errs=[];w.addEventListener('error',e=>errs.push(e.message));
const tick=()=>new Promise(r=>setTimeout(r,20));
const top=()=>d.getElementById('ttl').textContent+' | navL:'+d.getElementById('navL').textContent+' | right:'+d.getElementById('lang').textContent;
const lbl=()=>[...d.querySelectorAll('.bl')].map(x=>x.textContent).join(',');
(async()=>{await tick();
[...d.querySelectorAll('#app button')].find(b=>/Начать игру/.test(b.textContent)).click();await tick();
console.log('hub:',top(),'| tabs shown:',d.getElementById('tabs').style.display,'| badges:',lbl());
console.log('rings:',[...d.querySelectorAll('.bdg')].map(b=>b.style.background.slice(0,28)).slice(0,5));
const names=['Физика','Потребности','Дом','Здоровье','Финансы'];
for(const n of names){
 const b=[...d.querySelectorAll('.bw')].find(x=>x.textContent.includes(n)).querySelector('button');b.click();await tick();
 console.log(n,'=>',top(),'|',d.getElementById('app').textContent.slice(0,50));
 if(n==='Физика'){console.log(' phys badges:',lbl());
   [...d.querySelectorAll('.bw')][0].querySelector('button').click();await tick();console.log(' sub=>',top());
   [...d.querySelectorAll('#navL button')][0].click();await tick();console.log(' back=>',top());}
 [...d.querySelectorAll('#navL button')][0].click();await tick();
 console.log(' back=>',top());
}
d.querySelector('.pbtn').click();await tick();console.log('profile:',top(),'|',d.getElementById('app').textContent.slice(0,40));
[...d.querySelectorAll('#app button')].find(b=>b.textContent==='English').click();await tick();console.log('EN:',top());
w.dispatchEvent(new w.PopStateEvent('popstate'));await tick();console.log('popstate=>',top());
console.log('errors',errs);})();
