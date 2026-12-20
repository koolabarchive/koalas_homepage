const {chromium}=require('playwright');const {sleep,OUT,load,shot,warm}=require('./common');const fs=require('fs');const analyze=require('./analyze');
const SECS=[['hero','._1bn828u0'],['hero-video','._1qfyx5k0'],['transfer','.xpfnii4'],['asset','.xpfnii5'],['asset-b','.xpfnii7'],['finance','section._1s59b400'],['shopping-intro','._8n2srk0'],['shopping','._1fdwyhx0'],['seller','._17p9b8n0'],['ads','.nsaeak0'],['payments','.dlzx4p0'],['offline-intro','._67wbg90'],['facepay','._8w2pwz0'],['daily','._1r4q1bi1'],['daily-2','._1hlyzb20'],['global','._19shfqc0'],['footer','footer.aa3vbu0']];
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})).newPage();
await load(p);await warm(p);
const out=[];
for(const [name,sel] of SECS){
 const info=await p.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();return {top:Math.round(r.top+scrollY),h:e.offsetHeight}},sel);
 if(!info){out.push({name,missing:sel});continue}
 const results={name,docTop:info.top,docBottom:info.top+info.h,progressShots:[]};
 const stops=info.h>1400?[0.1,0.5,0.9]:[0.5];
 for(const f of stops){
  const y=Math.max(0,Math.round(info.top+(info.h-900)*f)); await p.evaluate(y=>scrollTo(0,y),y);await sleep(1300);
  const a=await p.evaluate(`(${analyze.toString()})(${JSON.stringify(sel)})`);
  const file=`desktop/sec-${name}-${Math.round(f*100)}.jpg`;await shot(p,file);
  results.progressShots.push({at:f,scrollY:y,file});
  if(!results.data||f==0.5)results.data=a; else results['data_'+Math.round(f*100)]={texts:a.texts.slice(0,6),cards:a.cards.slice(0,4),heading:a.heading};
 }
 out.push(results);console.log(name,info.top,info.h);
}
fs.writeFileSync(OUT+'/sections.json',JSON.stringify(out,null,1));
await b.close();})();
