const { chromium } = require('playwright');
const UA='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function hdr(){const h=document.querySelector('._1wyxn10');if(!h)return null;const s=getComputedStyle(h);const n=h.querySelector('nav');const ns=n?getComputedStyle(n):{};return {h:h.getBoundingClientRect().height,top:h.getBoundingClientRect().top,bg:s.backgroundColor,backdrop:s.backdropFilter,transform:s.transform,shadow:s.boxShadow,border:s.borderBottom,cls:h.className,navBg:ns.backgroundColor,navBackdrop:ns.backdropFilter,navH:n&&n.getBoundingClientRect().height,navPad:ns.padding}}
function grab(){
 const t=e=>{const s=getComputedStyle(e);return {fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,letterSpacing:s.letterSpacing,color:s.color,textAlign:s.textAlign}};
 const heads=[...document.querySelectorAll('h1,h2,h3,[class*="title" i]')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&(e.innerText||'').trim().length>3&&!e.closest('footer')}).map(e=>({tag:e.tagName.toLowerCase(),cls:String(e.className).slice(0,40),y:Math.round(e.getBoundingClientRect().top+scrollY),text:e.innerText.trim().slice(0,90),...t(e)}));
 const seen=new Set();const H=heads.filter(h=>{if(seen.has(h.text))return false;seen.add(h.text);return true});
 const pill=document.querySelector('._1ct9ihb0');let pillInfo=null;
 if(pill){const s=getComputedStyle(pill);const a=pill.closest('a,button')||pill;const tx=pill.querySelector('span')||pill;const ts=getComputedStyle(tx);const ic=pill.querySelector('svg,img,div div');pillInfo={text:pill.innerText.trim(),h:pill.getBoundingClientRect().height,w:pill.getBoundingClientRect().width,padding:s.padding,radius:s.borderRadius,bg:s.backgroundColor,gap:s.gap,fontSize:ts.fontSize,fontWeight:ts.fontWeight,color:ts.color,html:pill.outerHTML.slice(0,700)}}
 const bodies=[...document.querySelectorAll('p')].filter(e=>e.getBoundingClientRect().height>0&&e.innerText.length>25&&!e.closest('footer')).slice(0,6).map(e=>({text:e.innerText.slice(0,60),...t(e)}));
 const f=document.querySelector('footer');const fs=f&&getComputedStyle(f);
 let fbg=null;if(f){let e=f;while(e&&getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(e).backgroundImage==='none')e=e.parentElement;fbg=e?{el:e.tagName+'.'+e.className,bg:getComputedStyle(e).backgroundColor,img:getComputedStyle(e).backgroundImage.slice(0,200)}:null;
  var fsmall=[...f.querySelectorAll('p,span,a')].filter(x=>x.getBoundingClientRect().height>0&&x.innerText.length>3).slice(-6).map(x=>({text:x.innerText.slice(0,40),...t(x)}));}
 const htmlBg=getComputedStyle(document.documentElement).backgroundColor;
 const libs={gsap:!!window.gsap,ScrollTrigger:!!window.ScrollTrigger,lenis:!!(window.lenis||document.documentElement.classList.contains('lenis')),htmlCls:document.documentElement.className};
 return {heads:H,pill:pillInfo,bodies,footerBg:fbg,footerText:fsmall,htmlBg,libs};
}
(async()=>{
 const b=await chromium.launch();const out={};
 for(const [name,opts] of [['mobile',{viewport:{width:402,height:874},deviceScaleFactor:1,isMobile:true,hasTouch:true,userAgent:UA,locale:'ko-KR'}],['desktop',{viewport:{width:1440,height:900},deviceScaleFactor:1,locale:'ko-KR'}]]){
  const c=await b.newContext(opts);const p=await c.newPage();
  await p.goto('https://toss.im',{waitUntil:'networkidle',timeout:60000}).catch(()=>{});await sleep(1500);
  const r={headerTop:await p.evaluate(hdr)};
  await p.evaluate(()=>scrollTo(0,300));await sleep(900);r.header300=await p.evaluate(hdr);
  await p.evaluate(()=>scrollTo(0,1500));await sleep(900);r.header1500down=await p.evaluate(hdr);
  await p.evaluate(()=>scrollTo(0,1200));await sleep(900);r.header1200up=await p.evaluate(hdr);
  const H=await p.evaluate(()=>document.documentElement.scrollHeight);r.scrollHeight=H;
  for(let y=0;y<H;y+=600){await p.evaluate(yy=>scrollTo(0,yy),y);await sleep(120);}
  await sleep(800);
  Object.assign(r,await p.evaluate(grab));
  out[name]=r;await c.close();
 }
 await b.close();require('fs').writeFileSync('pass2.json',JSON.stringify(out,null,1));console.log('ok');
})();
