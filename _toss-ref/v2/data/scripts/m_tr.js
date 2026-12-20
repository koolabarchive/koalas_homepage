const {chromium}=require('playwright');const {sleep,OUT,load,shot,warm}=require('./common');const {mctx}=require('./mcommon');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await (await mctx(b)).newPage();await load(p);await warm(p);
const h=await p.evaluate(()=>{const e=[...document.querySelectorAll('h1,h2,h3,p,div')].find(e=>e.children.length<4&&/몇 번만 누르면/.test(e.innerText||''));const r=e.getBoundingClientRect();const s=getComputedStyle(e);return {tag:e.tagName,y:Math.round(r.top+scrollY),txt:e.innerText.slice(0,40),fs:s.fontSize}});
console.log(h);
const start=Math.max(0,h.y-664-120);await p.evaluate(y=>scrollTo(0,y),start);await sleep(1200);
const t=[];const t0=Date.now();await p.evaluate(()=>scrollBy({top:420,behavior:'smooth'}));
for(let k=0;k<6;k++){await sleep(Math.max(0,t0+150*k-Date.now()));t.push({k,ms:Date.now()-t0,scrollY:await p.evaluate(()=>Math.round(scrollY))});await shot(p,`mobile/anim-transfer-${k}.jpg`);}
const f=OUT+'/data/mobile.json';const d=JSON.parse(fs.readFileSync(f));d.anims.transfer={heading:h,start,frames:t};fs.writeFileSync(f,JSON.stringify(d,null,1));
console.log(d.anims);await b.close();})();
