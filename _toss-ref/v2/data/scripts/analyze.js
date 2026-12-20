// in-page analysis function (string-injected)
module.exports = function analyze(sel){
 const sec=document.querySelector(sel); if(!sec) return {missing:sel};
 const vw=innerWidth,vh=innerHeight;
 const R=e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y+scrollY),w:Math.round(r.width),h:Math.round(r.height)}};
 const cs=e=>getComputedStyle(e);
 const visible=e=>{const r=e.getBoundingClientRect();const s=cs(e);return r.width>0&&r.height>0&&s.display!='none'&&s.visibility!='hidden'};
 const s=cs(sec);const all=[sec,...sec.querySelectorAll('*')];
 const o={selector:sel,rect:R(sec),padding:s.padding,background:s.backgroundColor,backgroundImage:s.backgroundImage.slice(0,300),position:s.position};
 // background: find painted backgrounds among section + up to depth 3 & ancestors
 const bgs=[];for(const e of all.slice(0,400)){const c=cs(e);const r=e.getBoundingClientRect();if(r.width>=vw*0.6&&r.height>=vh*0.5&&((c.backgroundColor!='rgba(0, 0, 0, 0)')||c.backgroundImage!='none'))bgs.push({cls:String(e.className).slice(0,40),bg:c.backgroundColor,img:c.backgroundImage.slice(0,250),rect:R(e)});if(bgs.length>5)break}
 let a=sec.parentElement;while(a&&a!==document.body){const c=cs(a);if(c.backgroundColor!='rgba(0, 0, 0, 0)'||c.backgroundImage!='none'){bgs.push({ancestor:String(a.className).slice(0,40),bg:c.backgroundColor,img:c.backgroundImage.slice(0,250)});break}a=a.parentElement}
 o.backgrounds=bgs;
 // sticky
 o.sticky=all.filter(e=>cs(e).position=='sticky').slice(0,4).map(e=>({cls:String(e.className).slice(0,40),top:cs(e).top,h:Math.round(e.getBoundingClientRect().height),parentH:e.parentElement.offsetHeight,scrollDistance:e.parentElement.offsetHeight-e.offsetHeight}));
 o.isPinned=o.sticky.length>0; o.scrollHeight=sec.offsetHeight; o.scrollScreens=+(sec.offsetHeight/vh).toFixed(2);
 // text styles
 const groups={};
 for(const e of all){ if(!visible(e))continue; const own=[...e.childNodes].filter(n=>n.nodeType==3).map(n=>n.textContent).join('').trim(); if(!own)continue;
  // climb to block-level text container
  let t=e; while(t.parentElement&&t.parentElement!==sec&&cs(t).display.startsWith('inline')&&t.parentElement.innerText.length<300) t=t.parentElement;
  const c=cs(t); const key=[c.fontSize,c.fontWeight,c.lineHeight,c.letterSpacing,c.color,c.textAlign,c.fontFamily.split(',')[0]].join('|');
  const r=t.getBoundingClientRect();
  if(!groups[key])groups[key]={fontSize:c.fontSize,fontWeight:c.fontWeight,lineHeight:c.lineHeight,letterSpacing:c.letterSpacing,color:c.color,textAlign:c.textAlign,fontFamily:c.fontFamily.split(',')[0],whiteSpace:c.whiteSpace,tag:t.tagName.toLowerCase(),count:0,samples:[],x:Math.round(r.x),w:Math.round(r.width),opacity:c.opacity};
  const g=groups[key]; const txt=(t.innerText||own).replace(/\n+/g,' / ').trim().slice(0,70); if(!g.samples.includes(txt)&&g.samples.length<3)g.samples.push(txt); g.count++;
 }
 const texts=Object.values(groups).sort((a,b)=>parseFloat(b.fontSize)-parseFloat(a.fontSize)||b.count-a.count);
 texts.forEach(t=>{const f=parseFloat(t.fontSize);t.role=f>=40?'heading':f>=26?'subheading':f>=18?'title':f>=15?'body':'caption';});
 o.texts=texts.slice(0,18);
 // content width
 const tr=all.filter(e=>visible(e)&&/^(H1|H2|H3|P)$/.test(e.tagName)).map(e=>e.getBoundingClientRect());
 if(tr.length){const minx=Math.min(...tr.map(r=>r.left)),maxx=Math.max(...tr.map(r=>r.right));o.textColumn={left:Math.round(minx),right:Math.round(maxx),width:Math.round(maxx-minx)};}
 o.maxWidths=[...new Set(all.map(e=>cs(e).maxWidth).filter(v=>v!='none'&&v!='100%'))].slice(0,10);
 const conts=all.filter(e=>{const r=e.getBoundingClientRect();return r.width>500&&r.width<vw-20&&e.children.length>1&&visible(e)}).map(e=>Math.round(e.getBoundingClientRect().width));
 o.containerWidths=[...new Set(conts)].sort((a,b)=>b-a).slice(0,8);
 // headings alignment
 const h=all.find(e=>/^H[1-3]$/.test(e.tagName)&&visible(e))||all.find(e=>visible(e)&&parseFloat(cs(e).fontSize)>=36&&e.innerText);
 if(h){const r=h.getBoundingClientRect();o.heading={tag:h.tagName,text:h.innerText.replace(/\n/g,' / ').slice(0,80),align:cs(h).textAlign,x:Math.round(r.x),w:Math.round(r.width),centerOffset:Math.round(r.x+r.width/2-vw/2),wordBreak:cs(h).wordBreak,whiteSpace:cs(h).whiteSpace}; o.alignment=(cs(h).textAlign=='center'||Math.abs(r.x+r.width/2-vw/2)<30)?'center':'left';}
 // cards
 const cards={};for(const e of all){if(!visible(e))continue;const c=cs(e);const r=e.getBoundingClientRect();const rad=parseFloat(c.borderTopLeftRadius)||0;
  if(r.width>=120&&r.height>=80&&rad>=8&&(c.backgroundColor!='rgba(0, 0, 0, 0)'||c.boxShadow!='none'||c.backgroundImage!='none'||c.overflow=='hidden'||c.borderTopWidth!='0px')){
   const k=[Math.round(r.width/4)*4,Math.round(r.height/4)*4,c.borderRadius,c.boxShadow,c.backgroundColor].join('|');
   if(!cards[k])cards[k]={w:Math.round(r.width),h:Math.round(r.height),radius:c.borderRadius,shadow:c.boxShadow.slice(0,300),bg:c.backgroundColor,bgImage:c.backgroundImage.slice(0,150),border:c.borderTopWidth!='0px'?c.border:null,padding:c.padding,backdrop:c.backdropFilter,x:Math.round(r.x),count:0,cls:String(e.className).slice(0,30),text:(e.innerText||'').replace(/\n/g,' / ').slice(0,50)};cards[k].count++}}
 o.cards=Object.values(cards).sort((a,b)=>b.w*b.h-a.w*a.h).slice(0,14);
 // buttons
 const btn={};for(const e of all){if(!visible(e))continue;if(!(e.tagName=='BUTTON'||e.tagName=='A'))continue;const c=cs(e);const r=e.getBoundingClientRect();
  const k=[c.backgroundColor,c.borderRadius,Math.round(r.height),c.fontSize].join('|');
  if(!btn[k])btn[k]={tag:e.tagName,text:(e.innerText||e.getAttribute('aria-label')||'').replace(/\n/g,'').slice(0,30),w:Math.round(r.width),h:Math.round(r.height),bg:c.backgroundColor,radius:c.borderRadius,padding:c.padding,fontSize:c.fontSize,fontWeight:c.fontWeight,color:c.color,border:c.borderTopWidth!='0px'?c.border:null,transition:c.transition.slice(0,120),count:0};btn[k].count++}
 o.buttons=Object.values(btn).slice(0,8);
 // icon circle inside buttons
 // media
 const med={};for(const e of all){if(!/^(IMG|VIDEO|CANVAS|PICTURE|svg)$/i.test(e.tagName))continue;const r=e.getBoundingClientRect();if(r.width<40||r.height<40)continue;const c=cs(e);
  const k=[e.tagName,Math.round(r.width),Math.round(r.height)].join('|');if(!med[k])med[k]={tag:e.tagName.toLowerCase(),w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.x),radius:c.borderRadius,objectFit:c.objectFit,opacity:c.opacity,transform:c.transform,src:(e.currentSrc||e.src||'').toString().split('/').slice(-1)[0].slice(0,60),count:0};med[k].count++}
 o.media=Object.values(med).sort((a,b)=>b.w*b.h-a.w*a.h).slice(0,12);
 // layout grid: flex/grid containers with gap
 const grids=[];for(const e of all){const c=cs(e);if((c.display.includes('grid')||c.display.includes('flex'))&&e.children.length>=2&&visible(e)){const r=e.getBoundingClientRect();if(r.width<300)continue;
  const g=c.display.includes('grid')?c.gridTemplateColumns:c.flexDirection; if(c.gap=='normal'&&!c.display.includes('grid'))continue; grids.push({display:c.display,cols:g.slice(0,80),gap:c.gap,w:Math.round(r.width),x:Math.round(r.x),children:e.children.length,cls:String(e.className).slice(0,30),justify:c.justifyContent,align:c.alignItems});}}
 o.layouts=grids.slice(0,10);
 o.inlineAnimated=all.filter(e=>{const st=e.getAttribute('style')||'';return /transform|opacity|filter/.test(st)}).slice(0,6).map(e=>({cls:String(e.className).slice(0,30),style:e.getAttribute('style').slice(0,160)}));
 o.transitions=[...new Set(all.map(e=>cs(e).transition).filter(t=>t&&t!='all'&&!t.startsWith('all 0s')))].slice(0,10);
 return o;
}
