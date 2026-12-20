const {chromium}=require('playwright');const {sleep,OUT,load,shot,warm}=require('./common');const {mctx}=require('./mcommon');const fs=require('fs');
(async()=>{const b=await chromium.launch();
const res={};
// ---- menu
{const p=await (await mctx(b,{recordVideo:{dir:'mvid',size:{width:390,height:664}}})).newPage();await load(p);
 const pick=sel=>p.evaluate(sel=>[...document.querySelectorAll(sel)].filter(e=>e.getBoundingClientRect().width>0).slice(0,40).map(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {tag:e.tagName,cls:String(e.className.baseVal??e.className).slice(0,50),text:(e.innerText||e.getAttribute('aria-label')||'').slice(0,40).replace(/\n/g,' / '),rect:[r.x,r.y,r.width,r.height].map(Math.round),fs:s.fontSize,fw:s.fontWeight,lh:s.lineHeight,ls:s.letterSpacing,color:s.color,bg:s.backgroundColor,bgi:s.backgroundImage.slice(0,200),bf:s.backdropFilter,pad:s.padding,radius:s.borderRadius,op:s.opacity,tr:s.transform,transition:s.transition.slice(0,160),pos:s.position,inline:e.getAttribute('style')}}),sel);
 res.headerTop=await pick('._1dl9ag80, ._1dl9ag81, ._1dl9ag87');
 const t0=Date.now();await p.click('button[aria-label="메뉴 열기"]');res.menuClickAt=t0;
 for(let k=0;k<5;k++){await sleep(Math.max(0,t0+80*k-Date.now()));await shot(p,`mobile/menu-open-${k}.jpg`);}
 await sleep(1000);await shot(p,'mobile/menu.jpg');
 res.menuHTML=await p.evaluate(()=>{const n=document.querySelector('._1dl9ag80');return n.parentElement.innerHTML.slice(0,6000)});
 res.menuEls=await pick('._1dl9ag80 *, [class*="_1dl9ag8"]');
 // expand submenus: buttons inside panel
 const btns=await p.$$('._1dl9ag80 button:not([aria-label="메뉴 열기"]):not([aria-label="메뉴 닫기"]), [role="dialog"] button');
 res.submenuButtons=[];
 let i=0;for(const bt of btns){const txt=(await bt.innerText().catch(()=>'' )).trim();if(!txt||!(await bt.isVisible()))continue;i++;
  await bt.click().catch(()=>{});await sleep(900);await shot(p,`mobile/menu-sub-${i}.jpg`);res.submenuButtons.push({i,txt,after:await pick('._1dl9ag80 a, ._1dl9ag80 p, ._1dl9ag80 li')});
  if(i>=4)break;}
 // scroll inside panel if long
 const v=p.video();await p.context().close();fs.copyFileSync(await v.path(),'mmenu.webm');
}
// ---- scroll stops + anims
{const p=await (await mctx(b)).newPage();
 // hero load anim
 const t0=Date.now();await p.goto('https://toss.im',{waitUntil:'domcontentloaded'});res.heroAnim=[];
 for(let k=0;k<6;k++){await sleep(Math.max(0,t0+Date.now()-t0+ (k?150:0) - Date.now()));const s0=Date.now();await shot(p,`mobile/anim-hero-${k}.jpg`);res.heroAnim.push(Date.now()-t0);}
 await p.waitForLoadState('networkidle').catch(()=>{});await sleep(1500);await warm(p);
 const log=[];let i=1;
 for(let y=0;;y+=Math.round(664*0.8)){await p.evaluate(y=>scrollTo(0,y),y);await sleep(900);
  const st=await p.evaluate(()=>({scrollY:Math.round(scrollY),H:document.documentElement.scrollHeight,header:(()=>{const h=document.querySelector('._1dl9ag80');const c=getComputedStyle(h),n=getComputedStyle(h.firstElementChild);return {transform:c.transform,navBg:n.backgroundColor,navBf:n.backdropFilter}})()}));
  const f='mobile/'+String(i).padStart(2,'0')+'.jpg';await shot(p,f);log.push({file:f,...st});i++;if(y+664>=st.H)break;}
 res.scrollStops=log;
 // section map
 res.sections=await p.evaluate(()=>{const root=[...document.body.children].filter(e=>e.tagName=='DIV').pop();const out=[];
  const walk=(e,d)=>{for(const c of e.children){const r=c.getBoundingClientRect();if(r.height<300)continue;const s=getComputedStyle(c);
   const h=c.querySelector('h1,h2');out.push({d,cls:String(c.className).slice(0,40),top:Math.round(r.top+scrollY),h:Math.round(r.height),pos:s.position,pad:s.padding,bg:s.backgroundColor,heading:h?h.innerText.replace(/\n/g,' / ').slice(0,60):null,hStyle:h?(()=>{const t=getComputedStyle(h);return [t.fontSize,t.fontWeight,t.lineHeight,t.letterSpacing,t.color,t.textAlign].join(' ')})():null});if(d<2)walk(c,d+1)}};walk(root,0);return out});
 fs.writeFileSync(OUT+'/data/mobile.json',JSON.stringify(res,null,1));
 // anims for sections 2,3: find first two h2 after hero
 const tops=await p.evaluate(()=>[...document.querySelectorAll('h2')].map(h=>({t:h.innerText.slice(0,20),y:Math.round(h.getBoundingClientRect().top+scrollY)})));
 res.h2=tops;
 const targets=[['transfer',tops.find(x=>x.t.includes('송금'))],['asset',tops.find(x=>x.t.includes('자산'))]];
 res.anims={};
 for(const [name,h] of targets){if(!h)continue;const start=Math.max(0,h.y-664-40);await p.evaluate(y=>scrollTo(0,y),start);await sleep(1200);
  const t=[];const t0=Date.now();
  // touch-like smooth scroll: native smooth scrollBy
  await p.evaluate(()=>scrollBy({top:420,behavior:'smooth'}));
  for(let k=0;k<6;k++){await sleep(Math.max(0,t0+150*k-Date.now()));t.push({k,ms:Date.now()-t0,scrollY:await p.evaluate(()=>Math.round(scrollY))});await shot(p,`mobile/anim-${name}-${k}.jpg`);}
  res.anims[name]={headingY:h.y,start,frames:t};}
 // footer
 const ft=await p.evaluate(()=>{const f=document.querySelector('footer');return {top:Math.round(f.getBoundingClientRect().top+scrollY),h:f.offsetHeight,H:document.documentElement.scrollHeight}});res.footer=ft;
 let k=1;for(let y=ft.top;y<ft.H;y+=600){await p.evaluate(y=>scrollTo(0,y),y);await sleep(1000);await shot(p,`mobile/footer-${k++}.jpg`);if(y+664>=ft.H)break;}
 res.footerStyles=await p.evaluate(()=>{const f=document.querySelector('footer');return [...f.querySelectorAll('p,a,button,h2,h3,span,summary,li')].filter(e=>e.getBoundingClientRect().width>0&&e.innerText).slice(0,50).map(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return {tag:e.tagName,text:e.innerText.slice(0,30).replace(/\n/g,' / '),rect:[r.x,Math.round(r.y+scrollY),r.width,r.height].map(Math.round),fs:s.fontSize,fw:s.fontWeight,lh:s.lineHeight,color:s.color,pad:s.padding}})});
 res.footerPad=await p.evaluate(()=>getComputedStyle(document.querySelector('footer')).padding);
 fs.writeFileSync(OUT+'/data/mobile.json',JSON.stringify(res,null,1));
}
await b.close();})();
