const {chromium}=require('playwright');const {sleep,OUT,load,shot,warm}=require('./common');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})).newPage();
await load(p);await warm(p);await p.mouse.move(720,600);
const f='/home/user/koalas_homepage/_toss-ref/v2/data/desktop-anim-footer.json';const log=JSON.parse(fs.readFileSync(f));
for(const [name,start] of [['asset',6400]]){
 await p.evaluate(y=>scrollTo(0,y),start);await sleep(1500);const t=[];const t0=Date.now();await p.mouse.wheel(0,700);
 for(let k=0;k<6;k++){const target=t0+150*k;const now=Date.now();if(target>now)await sleep(target-now);t.push({k,ms:Date.now()-t0,scrollY:await p.evaluate(()=>Math.round(scrollY))});await shot(p,`desktop/anim-${name}-${k}.jpg`);}
 log[name]=t;log[name+'_meta']={startScroll:start,wheel:700,note:'visual entry point (section is overlapped by previous pinned stage until here)'};
}
fs.writeFileSync(f,JSON.stringify(log,null,1));console.log(log.transfer,log.asset);
await b.close();})();
