const {chromium}=require('playwright');const {sleep,OUT,load,shot,warm}=require('./common');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})).newPage();
await load(p);
const res={};
res.html=await p.evaluate(()=>document.querySelector('nav._1us5cvn2').outerHTML.slice(0,3000));
res.rules=await p.evaluate(()=>{const out=[];for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules}catch(e){out.push('XO '+sh.href);continue}
 const walk=rs=>{for(const r of rs){if(r.cssText&&/_1us5cvn/.test(r.cssText))out.push(r.cssText.slice(0,500));if(r.cssRules&&!r.selectorText)walk(r.cssRules)}};walk(rs)}return out});
const snap=()=>p.evaluate(()=>{const n=document.querySelector('nav._1us5cvn2');return [...n.querySelectorAll('*')].map(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {tag:e.tagName,cls:String(e.className.baseVal??e.className),rect:[r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10),bg:s.backgroundColor,op:s.opacity,tr:s.transform,transition:s.transition,txt:(e.innerText||'').slice(0,30),inline:e.getAttribute('style'),fs:s.fontSize,fw:s.fontWeight,color:s.color}})});
res.top=await snap();
await shot(p,'desktop/indicator-top.jpg',{clip:{x:0,y:360,width:240,height:180}});
await p.mouse.move(31,450);await sleep(800);res.hover=await snap();await shot(p,'desktop/indicator-hover.jpg',{clip:{x:0,y:300,width:400,height:300}});
await p.mouse.move(700,700);await sleep(500);
await p.evaluate(()=>scrollTo(0,8640));await sleep(1200);res.at8640=await snap();await shot(p,'desktop/indicator-light.jpg',{clip:{x:0,y:360,width:240,height:180}});
await p.mouse.move(31,450);await sleep(800);res.hover8640=await snap();await shot(p,'desktop/indicator-hover-light.jpg',{clip:{x:0,y:300,width:400,height:300}});
await p.mouse.move(700,700);
await p.evaluate(()=>scrollTo(0,34560));await sleep(1200);res.at34560=await snap();await shot(p,'desktop/indicator-dark.jpg',{clip:{x:0,y:360,width:240,height:180}});
// timeline of active switch: sample over a scroll across a boundary
await p.evaluate(()=>scrollTo(0,8000));await sleep(1000);
await p.evaluate(()=>{window.__l=[];const t0=performance.now();const f=()=>{const n=document.querySelector('nav._1us5cvn2');window.__l.push({t:Math.round(performance.now()-t0),y:Math.round(scrollY),items:[...n.querySelectorAll('*')].filter(e=>!e.children.length).slice(0,6).map(e=>{const r=e.getBoundingClientRect();return Math.round(r.width*10)/10+'|'+getComputedStyle(e).backgroundColor+'|'+getComputedStyle(e).transform})});if(performance.now()-t0<2500)requestAnimationFrame(f)};requestAnimationFrame(f)});
for(let i=0;i<6;i++){await p.mouse.wheel(0,300);await sleep(150);} await sleep(1800);
const l=await p.evaluate(()=>window.__l);const c=[];let pv='';for(const e of l){const k=JSON.stringify(e.items);if(k!==pv){c.push(e);pv=k}} res.switchTimeline=c;
// click test
fs.writeFileSync(OUT+'/data/desktop-indicator.json',JSON.stringify(res,null,1));
await b.close();})();
