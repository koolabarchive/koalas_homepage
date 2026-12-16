const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = '/home/user/koalas_homepage/_toss-ref';
const URL = 'https://toss.im';
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function load(page) {
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 }).catch(e => console.log('goto', e.message));
  await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
  await sleep(1500);
}

// in-page extraction
function extract() {
  const cs = (el) => getComputedStyle(el);
  const r = {};
  // css vars
  const vars = {};
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch (e) { continue; }
    const walk = (rs) => { for (const rule of rs) {
      if (rule.selectorText && /(^|,)\s*(:root|html)(\s|,|$|\[|\.)/.test(rule.selectorText)) {
        for (const p of rule.style) if (p.startsWith('--')) vars[p] = rule.style.getPropertyValue(p).trim();
      }
      if (rule.cssRules) walk(rule.cssRules);
    } };
    walk(rules);
  }
  r.vars = vars;
  const fonts = [];
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch (e) { continue; }
    for (const rule of rules) if (rule.type === 5) fonts.push({ family: rule.style.getPropertyValue('font-family'), weight: rule.style.getPropertyValue('font-weight'), src: rule.style.getPropertyValue('src').slice(0, 300) });
  }
  r.fontFaces = fonts;
  r.bodyFont = cs(document.body).fontFamily;
  r.bodyBg = cs(document.body).backgroundColor;
  r.bodyColor = cs(document.body).color;

  const txt = (el) => (el.innerText || '').replace(/\s+\n/g, '\n').trim().slice(0, 200);
  const typo = (el) => { if (!el) return null; const s = cs(el); return { tag: el.tagName.toLowerCase(), cls: (el.className && el.className.baseVal === undefined ? el.className : '').toString().slice(0, 80), text: txt(el), fontFamily: s.fontFamily.slice(0, 60), fontSize: s.fontSize, fontWeight: s.fontWeight, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, color: s.color, textAlign: s.textAlign, whiteSpace: s.whiteSpace, wordBreak: s.wordBreak, margin: s.margin }; };
  const visible = (el) => { const b = el.getBoundingClientRect(); const s = cs(el); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };

  // header
  const header = document.querySelector('header, nav, [class*="header" i], [class*="gnb" i]');
  if (header) { const s = cs(header); const b = header.getBoundingClientRect(); r.header = { tag: header.tagName, cls: String(header.className).slice(0, 100), height: b.height, position: s.position, top: s.top, background: s.backgroundColor, backdrop: s.backdropFilter || s.webkitBackdropFilter, boxShadow: s.boxShadow, borderBottom: s.borderBottom, zIndex: s.zIndex, links: [...header.querySelectorAll('a,button')].filter(visible).slice(0, 15).map(a => ({ text: txt(a), ...(() => { const t = cs(a); return { fontSize: t.fontSize, fontWeight: t.fontWeight, color: t.color, bg: t.backgroundColor, radius: t.borderRadius, padding: t.padding, height: a.getBoundingClientRect().height }; })() })) }; }

  // sections
  const main = document.querySelector('main') || document.body;
  let secs = [...main.querySelectorAll('section')].filter(s => !s.parentElement.closest('section'));
  if (secs.length < 3) secs = [...main.children];
  r.sections = secs.filter(visible).map((sec, i) => {
    const s = cs(sec); const b = sec.getBoundingClientRect();
    const heads = [...sec.querySelectorAll('h1,h2,h3')].filter(visible);
    const h = heads[0];
    let label = null, sub = null;
    if (h) {
      // label: visible text element above heading (preceding in DOM, small)
      const all = [...sec.querySelectorAll('p,span,div,strong,em')].filter(e => visible(e) && e.children.length === 0 && txt(e));
      const hb = h.getBoundingClientRect();
      const before = all.filter(e => e.getBoundingClientRect().bottom <= hb.top + 2 && (h.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_PRECEDING));
      label = before.length ? before[before.length - 1] : null;
      const after = all.filter(e => (h.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) && !h.contains(e) && e.getBoundingClientRect().top >= hb.bottom - 2);
      sub = after[0] || null;
    }
    const buttons = [...sec.querySelectorAll('a[class*="button" i],button,a[role="button"],[class*="btn" i]')].filter(visible).slice(0, 4).map(bt => { const t = cs(bt); const bb = bt.getBoundingClientRect(); return { text: txt(bt), height: bb.height, width: bb.width, padding: t.padding, radius: t.borderRadius, background: t.backgroundColor, color: t.color, fontSize: t.fontSize, fontWeight: t.fontWeight, border: t.border }; });
    const cards = [...sec.querySelectorAll('*')].filter(e => { const t = cs(e); return visible(e) && (parseFloat(t.borderTopLeftRadius) >= 8) && e.getBoundingClientRect().width > 80; }).slice(0, 6).map(e => { const t = cs(e); const bb = e.getBoundingClientRect(); return { tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 60), w: Math.round(bb.width), h: Math.round(bb.height), radius: t.borderRadius, shadow: t.boxShadow, bg: t.backgroundColor, overflow: t.overflow }; });
    const flexGaps = [...new Set([...sec.querySelectorAll('*')].map(e => cs(e)).filter(t => (t.display.includes('flex') || t.display.includes('grid')) && t.gap !== 'normal' && t.gap !== '0px').map(t => t.gap))].slice(0, 8);
    return { index: i + 1, tag: sec.tagName.toLowerCase(), cls: String(sec.className).slice(0, 100), top: Math.round(b.top + scrollY), height: Math.round(b.height), background: s.backgroundColor, backgroundImage: s.backgroundImage.slice(0, 120), padding: s.padding, position: s.position, label: typo(label), heading: typo(h), headings: heads.slice(0, 6).map(x => txt(x)), sub: typo(sub), buttons, cards, gaps: flexGaps };
  });

  // sticky / fixed elements
  r.sticky = [...document.querySelectorAll('*')].filter(e => { const p = cs(e).position; return p === 'sticky' || p === 'fixed'; }).slice(0, 30).map(e => ({ tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 80), position: cs(e).position, top: cs(e).top, h: Math.round(e.getBoundingClientRect().height), parentH: Math.round(e.parentElement.getBoundingClientRect().height) }));

  // transitions/animations
  const motion = {};
  for (const e of document.querySelectorAll('*')) {
    const t = cs(e);
    const hasT = t.transitionDuration && t.transitionDuration.split(',').some(d => parseFloat(d) > 0);
    const hasA = t.animationName && t.animationName !== 'none';
    if (!hasT && !hasA) continue;
    const key = [hasT ? `transition: ${t.transitionProperty} ${t.transitionDuration} ${t.transitionTimingFunction} ${t.transitionDelay}` : '', hasA ? `animation: ${t.animationName} ${t.animationDuration} ${t.animationTimingFunction} ${t.animationIterationCount}` : ''].join(' | ');
    motion[key] = motion[key] || { count: 0, examples: [] };
    motion[key].count++;
    if (motion[key].examples.length < 3) motion[key].examples.push(e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 50));
  }
  r.motion = Object.entries(motion).sort((a, b) => b[1].count - a[1].count).slice(0, 40).map(([k, v]) => ({ rule: k, ...v }));

  // keyframes
  const kf = [];
  for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch (e) { continue; } for (const rule of rules) if (rule.type === 7) kf.push(rule.cssText.slice(0, 400)); }
  r.keyframes = kf.slice(0, 30);

  // footer
  const footer = document.querySelector('footer');
  if (footer) { const s = cs(footer); const p = footer.querySelector('p,span,a,li'); r.footer = { background: s.backgroundColor, color: s.color, padding: s.padding, textSample: typo(p), links: [...footer.querySelectorAll('a')].slice(0, 5).map(typo) }; }
  return r;
}

function snapshotStates() {
  // record opacity/transform for candidate elements
  const els = [...document.querySelectorAll('main *, body > div *')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 30 && b.height > 10; }).slice(0, 6000);
  window.__els = els;
  return els.map(e => { const s = getComputedStyle(e); return { o: s.opacity, t: s.transform, f: s.filter, c: String(e.className), cp: s.clipPath }; });
}
function snapshotAfter() {
  return window.__els.map(e => { const s = getComputedStyle(e); return { o: s.opacity, t: s.transform, f: s.filter, c: String(e.className), cp: s.clipPath, desc: e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 60), text: (e.innerText || '').trim().slice(0, 40), tr: `${s.transitionProperty} ${s.transitionDuration} ${s.transitionTimingFunction} ${s.transitionDelay}` }; });
}

async function scrollShots(page, dir, vh, total) {
  const files = [];
  let y = 0, i = 1;
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(900);
  while (true) {
    const f = path.join(OUT, dir, String(i).padStart(2, '0') + '.jpg');
    await page.screenshot({ path: f, type: 'jpeg', quality: 70 });
    files.push(f);
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    if (y + vh >= H - 2 || i > 80) break;
    y = Math.min(y + Math.round(vh * 0.8), H - vh);
    await page.evaluate(yy => window.scrollTo(0, yy), y);
    await sleep(900);
    i++;
  }
  return files.length;
}

async function analyse(browser, name, ctxOpts) {
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const classLog = [];
  await load(page);
  const vh = ctxOpts.viewport.height;
  // class change observer
  await page.evaluate(() => {
    window.__classAdds = {};
    new MutationObserver(ms => { for (const m of ms) { if (m.attributeName !== 'class' && m.attributeName !== 'style' && m.attributeName !== 'data-state') continue; const el = m.target; const key = m.attributeName + ': ' + el.tagName.toLowerCase() + ' ' + (m.oldValue || '').slice(0, 80) + ' -> ' + String(el.getAttribute(m.attributeName)).slice(0, 120); window.__classAdds[key] = (window.__classAdds[key] || 0) + 1; } }).observe(document.body, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'style', 'data-state'] });
    window.__io = 0;
  });
  const before = await page.evaluate(snapshotStates);
  const n = await scrollShots(page, name, vh);
  const after = await page.evaluate(snapshotAfter);
  const changed = [];
  for (let k = 0; k < after.length; k++) {
    const b = before[k], a = after[k]; if (!b) continue;
    if (b.o !== a.o || b.t !== a.t || b.f !== a.f || b.c !== a.c || b.cp !== a.cp) changed.push({ el: a.desc, text: a.text, opacity: b.o + ' -> ' + a.o, transform: b.t === a.t ? '(same)' : b.t + ' -> ' + a.t, filter: b.f === a.f ? '' : b.f + ' -> ' + a.f, classChange: b.c === a.c ? '' : b.c.slice(0, 80) + ' -> ' + a.c.slice(0, 80), transition: a.tr });
  }
  const mutations = await page.evaluate(() => Object.entries(window.__classAdds).sort((a, b) => b[1] - a[1]).slice(0, 60));
  // full page
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(600);
  // extraction (after scrolling everything is revealed)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await sleep(1000);
  const data = await page.evaluate(extract);
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(1000);
  const headerTop = await page.evaluate(() => { const h = document.querySelector('header'); if (!h) return null; const s = getComputedStyle(h); return { bg: s.backgroundColor, backdrop: s.backdropFilter, shadow: s.boxShadow, border: s.borderBottom, rectTop: h.getBoundingClientRect().top }; });
  await page.evaluate(() => window.scrollTo(0, 1200)); await sleep(1000);
  const headerScrolled = await page.evaluate(() => { const h = document.querySelector('header'); if (!h) return null; const s = getComputedStyle(h); return { bg: s.backgroundColor, backdrop: s.backdropFilter, shadow: s.boxShadow, border: s.borderBottom, rectTop: h.getBoundingClientRect().top, transform: s.transform }; });
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(800);
  await page.screenshot({ path: path.join(OUT, name + '-full.jpg'), type: 'jpeg', quality: 55, fullPage: true }).catch(e => console.log('full', e.message));
  await ctx.close();
  return { shots: n, data, changed: changed.slice(0, 120), changedTotal: changed.length, mutations, headerTop, headerScrolled };
}

(async () => {
  const browser = await chromium.launch();
  const mobileOpts = { viewport: { width: 402, height: 874 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IPHONE_UA, locale: 'ko-KR' };
  const desktopOpts = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'ko-KR' };
  const result = {};
  try { result.mobile = await analyse(browser, 'mobile', mobileOpts); } catch (e) { result.mobileError = String(e); console.log(e); }
  try { result.desktop = await analyse(browser, 'desktop', desktopOpts); } catch (e) { result.desktopError = String(e); console.log(e); }

  // dark
  try {
    const ctx = await browser.newContext({ ...mobileOpts, colorScheme: 'dark' });
    const page = await ctx.newPage(); await load(page);
    result.darkBodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.screenshot({ path: path.join(OUT, 'mobile-dark-01.jpg'), type: 'jpeg', quality: 70 });
    await ctx.close();
  } catch (e) { result.darkError = String(e); }

  // video
  try {
    const vdir = '/tmp/claude-0/s/745203359715/scratchpad/video';
    fs.rmSync(vdir, { recursive: true, force: true });
    const ctx = await browser.newContext({ ...mobileOpts, recordVideo: { dir: vdir, size: { width: 402, height: 874 } } });
    const page = await ctx.newPage(); await load(page);
    const H = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const steps = 250; // 25s
    for (let s = 1; s <= steps; s++) { await page.evaluate(y => window.scrollTo(0, y), Math.round(H * s / steps)); await sleep(100); }
    await sleep(1500);
    const v = page.video(); await ctx.close();
    fs.copyFileSync(await v.path(), path.join(OUT, 'mobile-scroll.webm'));
  } catch (e) { result.videoError = String(e); console.log(e); }

  await browser.close();
  fs.writeFileSync('/tmp/claude-0/s/745203359715/scratchpad/result.json', JSON.stringify(result, null, 1));
  console.log('done', result.mobile && result.mobile.shots, result.desktop && result.desktop.shots);
})();
