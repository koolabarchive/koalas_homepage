const {chromium}=require('playwright');const {sleep,OUT,load,shot,warm}=require('./common');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})).newPage();
const log={};
async function frames(name,startFn){const t=[];const t0=Date.now();await startFn();
 for(let k=0;k<6;k++){const target=t0+150*k;const now=Date.now();if(target>now)await sleep(target-now);
  const st=await p.evaluate(()=>({y:Math.round(scrollY)}));t.push({k,ms:Date.now()-t0,scrollY:st.y});await shot(p,`desktop/anim-${name}-${k}.jpg`);}
 log[name]=t;}
// hero: from navigation start
await frames('hero',async()=>{await p.goto('https://toss.im',{waitUntil:'domcontentloaded'});});
await sleep(3000);await p.waitForLoadState('networkidle').catch(()=>{});
await warm(p);
await p.mouse.move(720,600);
// hero exit (first scroll)
await p.evaluate(()=>scrollTo(0,0));await sleep(1200);
await frames('hero-scroll',async()=>{await p.mouse.wheel(0,500);});
for(const [name,sel] of [['transfer','.xpfnii4'],['asset','.xpfnii5']]){
 const top=await p.evaluate(sel=>document.querySelector(sel).getBoundingClientRect().top+scrollY,sel);
 await p.evaluate(y=>scrollTo(0,y),Math.round(top-900));await sleep(1200);
 await frames(name,async()=>{await p.mouse.wheel(0,700);});
 await sleep(1500);
 log[name+'_meta']={sectionTop:Math.round(top),startScroll:Math.round(top-900),wheel:700};
}
// footer
const ft=await p.evaluate(()=>{const f=document.querySelector('footer');return {top:Math.round(f.getBoundingClientRect().top+scrollY),h:f.offsetHeight,H:document.documentElement.scrollHeight}});
await p.evaluate(y=>scrollTo(0,y),ft.top);await sleep(1200);await shot(p,'desktop/footer-1.jpg');
await p.evaluate(y=>scrollTo(0,y),ft.top+700);await sleep(1200);await shot(p,'desktop/footer-2.jpg');
await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await sleep(1500);await shot(p,'desktop/footer-3.jpg');
log.footer=ft;
log.footerStyles=await p.evaluate(()=>{const f=document.querySelector('footer');const cs=getComputedStyle;const pick=e=>{const s=cs(e),r=e.getBoundingClientRect();return {tag:e.tagName,cls:String(e.className.baseVal??e.className).slice(0,40),text:(e.innerText||'').slice(0,40).replace(/\n/g,' / '),rect:[r.x,r.y,r.width,r.height].map(Math.round),fs:s.fontSize,fw:s.fontWeight,lh:s.lineHeight,ls:s.letterSpacing,color:s.color,bg:s.backgroundColor,bgi:s.backgroundImage.slice(0,300)}};
 const anc=[];let a=f;for(let i=0;i<5&&a;i++){anc.push(pick(a));a=a.parentElement}
 const sib=[...f.parentElement.parentElement.querySelectorAll('*')].filter(e=>cs(e).backgroundImage!='none').slice(0,5).map(pick);
 return {ancestors:anc,gradientEls:sib,parts:[...f.querySelectorAll('p,a,button,h2,h3,span,svg')].filter(e=>e.getBoundingClientRect().width>0).slice(0,60).map(pick)}});
fs.writeFileSync(OUT+'/data/desktop-anim-footer.json',JSON.stringify(log,null,1));
await b.close();})();
