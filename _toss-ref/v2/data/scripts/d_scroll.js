const {chromium}=require('playwright');const {sleep,OUT,load,shot,warm}=require('./common');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})).newPage();
await load(p);await warm(p);
const log=[];let i=1;
for(let y=0;;y+=720){
 await p.evaluate(y=>scrollTo(0,y),y);await sleep(900);
 const st=await p.evaluate(()=>{const n=document.querySelector('nav._1us5cvn2');const s=n&&getComputedStyle(n);
  return {scrollY:Math.round(scrollY),H:document.documentElement.scrollHeight,
   ind:n?{cls:n.className,opacity:s.opacity,visibility:s.visibility,items:[...n.querySelectorAll('*')].filter(e=>e.children.length==0).map(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),c.backgroundColor,c.opacity,e.className.baseVal??e.className]})}:null,
   header:(()=>{const h=document.querySelector('._1wyxn10');const c=getComputedStyle(h);return {cls:h.className,transform:c.transform,bg:c.backgroundColor,bf:c.backdropFilter}})()}});
 const f='desktop/'+String(i).padStart(2,'0')+'.jpg';await shot(p,f);log.push({file:f,...st});
 i++; if(y+900>=st.H) break;
}
fs.writeFileSync(OUT+'/data/desktop-scrollstops.json',JSON.stringify(log,null,1));
console.log('shots',i-1);await b.close();})();
