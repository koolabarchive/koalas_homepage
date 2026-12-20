const {chromium}=require('playwright');const {sleep,OUT,load,shot}=require('./common');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,recordVideo:{dir:'vid',size:{width:1440,height:900}}});const p=await ctx.newPage();
await load(p);
await p.evaluate(()=>{window.__log=[];const t0=performance.now();window.__t0=t0;
 const f=()=>{const pn=document.querySelector('._1wyxn113');const lis=[...document.querySelectorAll('._1wyxn11f > li')];const cap=document.querySelector('._1wyxn11d');
  window.__log.push({t:Math.round(performance.now()-t0),panel:pn?{op:getComputedStyle(pn).opacity,h:Math.round(pn.getBoundingClientRect().height),inline:pn.getAttribute('style')}:null,
   li0:lis[0]?lis[0].getAttribute('style'):null,li5:lis[5]?lis[5].getAttribute('style'):null,liLast:lis.length?lis[lis.length-1].getAttribute('style'):null,nLis:lis.length,cap:cap?cap.parentElement.getAttribute('style'):null,
   blob:(()=>{const b=document.querySelector('._1wyxn117');return b?getComputedStyle(b).transform+' '+getComputedStyle(b).opacity:null})()});
  requestAnimationFrame(f)};requestAnimationFrame(f);});
const ev=[];const mark=async n=>ev.push({n,t:await p.evaluate(()=>Math.round(performance.now()-window.__t0))});
await sleep(500);
await mark('hover 서비스');await p.mouse.move(560,32,{steps:1});await sleep(1500);
await mark('hover 비즈니스');await p.mouse.move(639,32,{steps:1});await sleep(1500);
await mark('leave');await p.mouse.move(700,860,{steps:1});await sleep(1500);
const log=await p.evaluate(()=>window.__log);
// compress log: keep entries where something changed
const out=[];let prev='';for(const e of log){const k=JSON.stringify({...e,t:0});if(k!==prev){out.push(e);prev=k;}}
fs.writeFileSync(OUT+'/data/desktop-menu-timeline.json',JSON.stringify({events:ev,samples:out},null,1));
const v=p.video();await ctx.close();fs.copyFileSync(await v.path(),'menu.webm');console.log(JSON.stringify(ev));await b.close();})();
