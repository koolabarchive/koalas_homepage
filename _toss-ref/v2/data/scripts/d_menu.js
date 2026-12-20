const {chromium}=require('playwright');const {sleep,OUT,load,shot,warm}=require('./common');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})).newPage();
await load(p);
const T=(sel)=>p.evaluate(sel=>{const pick=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {cls:String(e.className),text:(e.innerText||'').slice(0,40),rect:[r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10),fontSize:s.fontSize,fontWeight:s.fontWeight,color:s.color,lineHeight:s.lineHeight,letterSpacing:s.letterSpacing,fontFamily:s.fontFamily.slice(0,50),opacity:s.opacity,transform:s.transform,filter:s.filter,transition:s.transition,padding:s.padding,margin:s.margin,bg:s.backgroundColor,bgImage:s.backgroundImage,radius:s.borderRadius,inline:e.getAttribute('style')}};return [...document.querySelectorAll(sel)].map(pick)},sel);
const res={};
res.menuItems=await T('nav._1wyxn11 ._1wyxn1d');
res.headerRoot=await T('._1wyxn10');res.nav=await T('nav._1wyxn11');res.logo=await T('nav._1wyxn11 img');
res.right=await T('._1wyxn1q, ._1wyxn1k');
res.panelClosed=await T('._1wyxn113, ._1wyxn115');
// css rules for panel classes
res.cssRules=await p.evaluate(()=>{const out=[];for(const sh of document.styleSheets){let rs;try{rs=sh.cssRules}catch(e){continue}
 const walk=rs=>{for(const r of rs){if(r.selectorText&&/_1wyxn1|_1us5cvn|_1dl9ag/.test(r.selectorText))out.push(r.cssText.slice(0,600));if(r.cssRules)walk(r.cssRules)}};walk(rs)}return out});
const names=['서비스','비즈니스','회사소개','뉴스룸','채용'];const slug={서비스:'service',비즈니스:'business',회사소개:'company',뉴스룸:'newsroom',채용:'career'};
res.panels={};
for(const n of names){
 await p.mouse.move(700,700);await sleep(900);
 const it=p.locator('nav._1wyxn11 ._1wyxn1d').filter({hasText:n}).first();
 const bx=await it.boundingBox();
 await p.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2);
 const frames=[];
 if(n==='서비스'||n==='비즈니스'){for(let k=0;k<6;k++){const t0=Date.now();await shot(p,`desktop/menu-${slug[n]}-open-${k}.jpg`,{clip:{x:0,y:0,width:1440,height:520}});frames.push(Date.now());await sleep(Math.max(0,100-(Date.now()-t0)));}}
 await sleep(900);
 await shot(p,`desktop/menu-${slug[n]}.jpg`);
 const st={item:bx,panel:await T('._1wyxn113'),blobs:await T('._1wyxn115'),inner:await T('._1wyxn119, ._1wyxn11a, ._1wyxn11b'),cols:await T('._1wyxn11c'),captions:await T('._1wyxn11d'),links:await T('._1wyxn11g'),lis:await T('._1wyxn11f > li'),hoverItem:await T('nav._1wyxn11 ._1wyxn1d, nav._1wyxn11 ._1wyxn1e'),frameTimes:frames};
 // hover first link
 const l=p.locator('._1wyxn11g').first(); if(await l.count() && await l.isVisible()){await l.hover();await sleep(400);st.linkHover=(await T('._1wyxn11g'))[0];await shot(p,`desktop/menu-${slug[n]}-linkhover.jpg`,{clip:{x:0,y:0,width:1440,height:520}});}
 res.panels[n]=st;
}
// close sequence
await p.mouse.move(560,32);await sleep(1000);
await p.mouse.move(700,800);const ct=[];for(let k=0;k<5;k++){const t0=Date.now();await shot(p,`desktop/menu-close-${k}.jpg`,{clip:{x:0,y:0,width:1440,height:520}});ct.push(Date.now());await sleep(Math.max(0,100-(Date.now()-t0)));}
res.closeFrames=ct;res.panelAfterClose=await T('._1wyxn113');
// scrolled header states
await p.evaluate(()=>scrollTo(0,3000));await sleep(1000);res.headerScrolledDown=await T('._1wyxn10');
await p.mouse.wheel(0,-300);await sleep(1200);res.headerScrolledUp=await T('._1wyxn10');await shot(p,'desktop/header-scrolled-up.jpg',{clip:{x:0,y:0,width:1440,height:160}});
fs.writeFileSync(OUT+'/data/desktop-menu.json',JSON.stringify(res,null,1));
await b.close();})();
