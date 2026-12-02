// 모바일 하단 독 (Firebase 의존 없는 화면 부분 — 테스트 가능)
//
// 로그인 전 : 오른쪽 아래에 떠 있는 원형 로그인 버튼
// 로그인 후 : 원형 버튼이 프로필 사진으로 바뀌고, 누르면 살짝 흔들리며(팅글)
//             홈 · 마이페이지 · 스터디 · 메시지 (· 관리자) 하단 바로 펼쳐짐
// 펼침 상태는 기기에 기억해 페이지를 옮겨도 유지됩니다.
// 고무 알약(Rubber Dock): 진한 알약의 왼쪽·오른쪽 끝이 서로 다른 스프링이라
// 앞쪽 끝은 재빨리, 뒤쪽 끝은 느긋하게 따라와 고무처럼 늘어났다 줄어듭니다.
// 알약 위 아이콘은 색이 반전되고, 알약을 손가락으로 끌어 옮길 수도 있습니다.
// 프로필 사진을 꾹 누르면 (관리자 ·) 로그아웃 물방울이 끈적하게 흘러나옵니다(Goo Menu).
// 표시는 햄버거 메뉴가 쓰이는 화면(≤900px)에서만 — CSS가 넓은 화면에서는 숨깁니다.

const IC = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  home: IC('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>'),
  me: IC('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  study: IC('<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5Z"/><path d="M12 6v13.5"/>'),
  msg: IC('<path d="M7 18H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6l-5 3.5Z"/><path d="M8 9.5h8M8 13h5"/>'),
  admin: IC('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6Z"/><path d="m9 12 2 2 4-4"/>'),
  logout: IC('<path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>'),
  login: IC('<path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>'),
};

const KEY = "dockOpen";
const store = {
  get() { try { return localStorage.getItem(KEY) === "1"; } catch (_) { return false; } },
  set(v) { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch (_) {} },
};
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// 주소가 /study 처럼 .html 없이 보여도 같은 페이지로 인식
const here = () => { const f = location.pathname.split("/").pop() || "index"; return /\.html$/.test(f) ? f : f + ".html"; };
const reduced = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- 작은 스프링 엔진 (감쇠 진동자, 고정 시간 간격으로 적분) ----------
function spring(k, c, x = 0) {
  return {
    k, c, x, v: 0, to: x,
    step(dt) { const a = -this.k * (this.x - this.to) - this.c * this.v; this.v += a * dt; this.x += this.v * dt; },
    rest() { return Math.abs(this.v) < 0.01 && Math.abs(this.x - this.to) < 0.01; },
    snap(v) { this.x = this.to = v; this.v = 0; },
  };
}

export function mountDock({ onLogout } = {}) {
  const existing = document.querySelector(".dock");
  if (existing) { if (onLogout) existing._api.setLogout(onLogout); return existing._api; }
  const root = document.createElement("div");
  root.className = "dock";
  root.dataset.auth = "guest";
  root.dataset.state = "collapsed";
  document.body.appendChild(root);
  document.documentElement.classList.add("has-dock");

  let user = null;      // { name, role, photoHtml }
  let badge = 0;
  let active = -1;      // 강조된 항목 번호
  let gooOpen = false;  // 꾹 눌러 연 물방울 메뉴
  let goo = null;       // { bubs[], main }

  function render() {
    if (!user) {
      // 로그인 페이지에서는 로그인 버튼이 의미가 없으므로 숨김
      root.hidden = here() === "login.html";
      root.dataset.auth = "guest";
      root.dataset.state = "collapsed";
      root.innerHTML = `<a class="dock-fab" href="login.html" aria-label="멤버 로그인">${ICONS.login}</a>
        <span class="dock-hint" aria-hidden="true">눌러서 멤버 로그인할 수 있어요</span>`;
      showHint();
      return;
    }
    root.hidden = false;
    root.dataset.auth = "member";
    const items = [
      ["index.html", "홈", ICONS.home],
      ["dashboard.html", "마이페이지", ICONS.me],
      ["study.html", "스터디", ICONS.study],
      ["messages.html", "메시지", ICONS.msg],
    ];
    const cur = here();
    const open = root.dataset.state === "expanded";
    active = items.findIndex(([href]) => href === cur);
    root.innerHTML = `
      <nav class="dock-bar" aria-label="멤버 메뉴" style="--n:${items.length}" ${open ? "" : 'aria-hidden="true"'}>
        ${(() => {
          const ic = (href, icon) => `<span class="dock-ic">${icon}${href === "messages.html" && badge ? `<span class="dock-badge">${badge > 99 ? "99+" : badge}</span>` : ""}</span>`;
          return `
        <div class="dock-row dock-base">${items.map(([href, label, icon], i) => `
          <a class="dock-item${i === active ? " active" : ""}" href="${href}" style="--i:${i}" ${open ? "" : 'tabindex="-1"'}
             aria-label="${label}" ${i === active ? 'aria-current="page"' : ""}>${ic(href, icon)}</a>`).join("")}
        </div>
        <span class="dock-pill" aria-hidden="true"></span>
        <div class="dock-row dock-top" aria-hidden="true">${items.map(([href, , icon], i) => `
          <span class="dock-item" style="--i:${i}">${ic(href, icon)}</span>`).join("")}
        </div>`;
        })()}
      </nav>
      <button type="button" class="dock-fab dock-me" aria-expanded="${open}"
        aria-label="${esc(user.name || "내")} 메뉴 ${open ? "접기" : "펼치기"}">
        ${user.photoHtml}
        ${badge ? `<span class="dock-dot" aria-hidden="true"${open ? " hidden" : ""}></span>` : ""}
      </button>
      <div class="dock-goo">
        <svg width="0" height="0" aria-hidden="true" focusable="false"><filter id="dock-goo-f" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b"/>
          <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" result="g"/>
          <feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></svg>
        <div class="goo-layer" aria-hidden="true"><span class="goo-blob goo-main"></span></div>
        <div class="goo-ui" role="menu" aria-label="계정 메뉴"></div>
      </div>`;
    gooOpen = false;
    setupGoo();
    wireFab(root.querySelector(".dock-me"));
    setupRubber();
  }

  // ---------- 로그인 전: 버튼 옆 안내 말풍선 (방문당 한 번, 잠시 보였다 사라짐) ----------
  let hintT = 0;
  function showHint() {
    let seen = false;
    try { seen = sessionStorage.getItem("dockHint") === "1"; } catch (_) {}
    if (seen || root.hidden) return;
    // 바로 뒤에 다시 그려질 수 있으므로 보일 때 그 순간의 말풍선을 찾고, 그때 '봤음'으로 기록
    clearTimeout(hintT);
    hintT = setTimeout(() => {
      const hint = root.querySelector(".dock-hint");
      if (!hint) return;
      try { sessionStorage.setItem("dockHint", "1"); } catch (_) {}
      hint.classList.add("on");
      hintT = setTimeout(() => { const h = root.querySelector(".dock-hint"); if (h) h.classList.remove("on"); }, 4500);
    }, 700);
  }

  // ---------- 고무 알약 ----------
  // 스프링 값(강성 감쇠)은 참고한 Rubber Dock과 같게
  const T = { lead: [640, 38], trail: [150, 16], dragLead: [1100, 56], dragTrail: [320, 26], pop: [520, 16], still: [600, 44] };
  let rb = null;        // { L, R, pops[], moving, drag }

  function setupRubber() {
    const bar = root.querySelector(".dock-bar");
    const base = [...bar.querySelectorAll(".dock-base .dock-item")];
    rb = { bar, base, tops: [...bar.querySelectorAll(".dock-top .dock-item")], pill: bar.querySelector(".dock-pill"),
      L: spring(...T.still), R: spring(...T.still), pops: base.map(() => spring(...T.pop, 1)), moving: false, drag: null, placed: false };
    rb.pops.forEach((p) => { p.to = 1; });
    wireRow();
    kick(400);
  }
  const tune = (sp, [k, c]) => { sp.k = k; sp.c = c; };
  const center = (i) => { const a = rb.base[i]; return a.offsetLeft + a.offsetWidth / 2; };
  const tab = () => (rb.base[0] ? rb.base[0].offsetWidth : 48);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // 알약 양 끝을 c 중심으로 보냄: 움직이는 방향의 앞쪽 끝은 단단하게, 뒤쪽 끝은 느슨하게 → 늘어남
  function moveTo(c, dir, dragging = false) {
    const lead = dragging ? T.dragLead : T.lead, trail = dragging ? T.dragTrail : T.trail;
    if (!dir) { tune(rb.L, T.still); tune(rb.R, T.still); }
    else if (dir > 0) { tune(rb.L, trail); tune(rb.R, lead); }
    else { tune(rb.L, lead); tune(rb.R, trail); }
    rb.L.to = c - tab() / 2; rb.R.to = c + tab() / 2;
  }

  function paint() {
    if (!rb || !rb.bar.isConnected) return;
    const { L, R, pill, base, tops, bar } = rb;
    if (active < 0 || !base[active]) {
      // 바에 없는 페이지(성과·공지 등): 알약이 없으니 반전 아이콘 층도 통째로 가림
      // (가리지 않으면 흰 아이콘 층이 회색 아이콘 위에 겹쳐 보임)
      pill.style.opacity = "0";
      bar.querySelector(".dock-top").style.clipPath = "inset(50%)";
      return;
    }
    // 가만히 있을 때는 알약이 항목에 붙어 있게 (바가 펼쳐지는 동안 항목 위치가 바뀜)
    if (!rb.moving && !rb.drag) { const c = center(active); L.snap(c - tab() / 2); R.snap(c + tab() / 2); }
    pill.style.opacity = "";
    let l = L.x, r = R.x; if (r < l) [l, r] = [r, l];
    const t = tab(), iw = Math.max(r - l, 24);
    const ih = t * clamp(1 / Math.sqrt(iw / t), 0.66, 1.1);        // 늘어나면 납작해짐 (넓이 유지)
    const a = base[0];
    const top = a.offsetTop + (a.offsetHeight - ih) / 2;
    pill.style.width = iw.toFixed(2) + "px";
    pill.style.height = ih.toFixed(2) + "px";
    pill.style.borderRadius = (ih / 2).toFixed(2) + "px";
    pill.style.transform = `translate3d(${l.toFixed(2)}px, ${top.toFixed(2)}px, 0)`;
    // 반전 아이콘 층을 알약 모양으로 잘라, 알약이 있는 곳만 아이콘 색이 뒤집힘
    const W = bar.clientWidth, H = bar.clientHeight;
    const topRow = bar.querySelector(".dock-top");
    topRow.style.clipPath = `inset(${top.toFixed(2)}px ${(W - l - iw).toFixed(2)}px ${(H - top - ih).toFixed(2)}px ${l.toFixed(2)}px round ${(ih / 2).toFixed(2)}px)`;
    rb.pops.forEach((p, i) => {
      const tf = `scale(${p.x.toFixed(4)})`;
      base[i].firstElementChild.style.transform = tf;
      if (tops[i]) tops[i].firstElementChild.style.transform = tf;
    });
  }

  let raf = 0, until = 0, last = 0;
  let navTo = null, navT = 0;
  function kick(minMs = 0) {
    until = Math.max(until, performance.now() + minMs);
    if (raf) return;
    last = performance.now();
    const loop = (now) => {
      raf = 0;
      if (!rb) return;
      let dt = Math.min(1 / 30, (now - last) / 1000); last = now;
      const all = [rb.L, rb.R, ...rb.pops, ...gooSprings(dt)];
      if (reduced()) all.forEach((sp) => sp.snap(sp.to));
      else while (dt > 0) { const h = Math.min(dt, 1 / 240); all.forEach((sp) => sp.step(h)); dt -= h; }
      const settled = all.every((sp) => sp.rest());
      // 알약 양 끝이 목표에 거의 닿고 속도가 잦아들면(눈에 띄는 움직임이 끝나면) 이동
      if (navTo && Math.abs(rb.L.x - rb.L.to) < 1.5 && Math.abs(rb.R.x - rb.R.to) < 1.5 && Math.abs(rb.L.v) < 30 && Math.abs(rb.R.v) < 30) {
        const h = navTo; navTo = null; clearTimeout(navT); location.href = h;
      }
      if (settled && !rb.drag) rb.moving = false;
      paint();
      paintGoo();
      if (now < until || !settled || rb.drag) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  function go(i, dir) {
    closeGoo();
    const a = rb.base[i];
    rb.pops[i].v -= 3.2;
    if (navigator.vibrate) { try { navigator.vibrate(6); } catch (_) {} }
    if (i === active) { kick(); return; }
    rb.moving = true;
    const prev = rb.base[active];
    if (prev) { prev.classList.remove("active"); prev.removeAttribute("aria-current"); }
    active = i;
    a.classList.add("active");
    moveTo(center(i), dir ?? Math.sign(center(i) - (rb.L.x + rb.R.x) / 2));
    kick();
    // 알약이 늘어났다 줄어드는 모습이 보인 뒤 이동
    prefetch(a.href);
    // 알약이 다 줄어들어 멈춘 순간 이동 (모션이 끊긴 채 넘어가지 않게). 늦어도 0.7초.
    if (reduced()) { location.href = a.href; return; }
    navTo = a.href;
    clearTimeout(navT);
    navT = setTimeout(() => { if (navTo) { const h = navTo; navTo = null; location.href = h; } }, 700);
  }

  // 손가락으로 알약 끌기: 양 끝 바깥은 고무줄처럼 버팀, 놓으면 가까운 항목으로
  function wireRow() {
    const row = rb.bar.querySelector(".dock-base");
    const rubber = (x, lo, hi, d = 40) =>
      x < lo ? lo - (1 - 1 / ((lo - x) * 0.55 / d + 1)) * d :
      x > hi ? hi + (1 - 1 / ((x - hi) * 0.55 / d + 1)) * d : x;
    const localX = (e) => e.clientX - rb.bar.getBoundingClientRect().left - rb.bar.clientLeft;
    let suppress = false;
    row.addEventListener("pointerdown", (e) => {
      if (root.dataset.state !== "expanded" || e.button > 0) return;
      rb.drag = { id: e.pointerId, x0: e.clientX, last: localX(e), live: false, dir: 0 };
    });
    row.addEventListener("pointermove", (e) => {
      const d = rb.drag;
      if (!d || e.pointerId !== d.id) return;
      if (!d.live && Math.abs(e.clientX - d.x0) > 6) {
        d.live = true; rb.moving = true;
        try { row.setPointerCapture(e.pointerId); } catch (_) {}
        row.classList.add("dragging"); kick();
      }
      if (!d.live) return;
      const x = localX(e), dx = x - d.last; d.last = x;
      if (Math.abs(dx) > 0.5) d.dir = Math.sign(dx);
      moveTo(rubber(x, center(0), center(rb.base.length - 1)), d.dir, true);
    });
    const end = (e) => {
      const d = rb.drag;
      if (!d || e.pointerId !== d.id) return;
      rb.drag = null;
      if (!d.live) return;
      row.classList.remove("dragging");
      suppress = true; setTimeout(() => { suppress = false; }, 0);
      const c = (rb.L.to + rb.R.to) / 2;
      let best = 0, bd = Infinity;
      rb.base.forEach((_, i) => { const dd = Math.abs(center(i) - (c + d.dir * tab() * 0.18)); if (dd < bd) { bd = dd; best = i; } });
      if (best === active) { moveTo(center(best), d.dir); rb.pops[best].v -= 3.2; kick(); }
      else go(best, d.dir);
    };
    row.addEventListener("pointerup", end);
    row.addEventListener("pointercancel", end);
    // 손가락이 닿는 순간 다음 페이지를 미리 받아 둠 (알약 모션 동안 내려받기)
    rb.base.forEach((a) => a.addEventListener("pointerdown", () => prefetch(a.href), { passive: true }));
    rb.base.forEach((a, i) => a.addEventListener("click", (e) => {
      if (root.dataset.state !== "expanded" || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      e.preventDefault();
      if (suppress) return;
      go(i);
    }));
  }

  // ---------- 프로필 사진: 누르면 펼침/접힘, 꾹 누르면 물방울 메뉴 ----------
  function wireFab(fab) {
    let timer = 0, sx = 0, sy = 0, longFired = false;
    const cancel = () => { clearTimeout(timer); timer = 0; fab.classList.remove("pressing"); };
    fab.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      longFired = false; sx = e.clientX; sy = e.clientY;
      if (gooOpen) return;
      fab.classList.add("pressing");
      clearTimeout(timer);
      timer = setTimeout(() => { timer = 0; longFired = true; fab.classList.remove("pressing"); openGoo(); }, 500);
    });
    fab.addEventListener("pointermove", (e) => { if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) cancel(); });
    fab.addEventListener("pointerup", cancel);
    fab.addEventListener("pointercancel", cancel);
    fab.addEventListener("pointerleave", cancel);
    fab.addEventListener("contextmenu", (e) => e.preventDefault());
    fab.addEventListener("click", (e) => {
      if (longFired) { longFired = false; e.preventDefault(); return; }
      if (gooOpen) { closeGoo(); return; }
      toggle();
    });
    fab.addEventListener("keydown", (e) => {
      // 키보드: Shift+Enter로 물방울 메뉴
      if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); gooOpen ? closeGoo() : openGoo(true); }
      else if (e.key === "Escape") closeGoo();
    });
  }

  const fetched = new Set();
  function prefetch(href) {
    if (!href || fetched.has(href)) return;
    fetched.add(href);
    const l = document.createElement("link");
    l.rel = "prefetch"; l.href = href;
    document.head.appendChild(l);
  }

  // ---------- 물방울 메뉴 (Goo Menu) ----------
  // 물방울마다 x·y·크기 스프링. SVG goo 필터가 가까운 물방울을 녹여 붙여서
  // 사진에서 방울이 떨어져 나가듯 보입니다. 값은 참고한 Goo Menu와 같게.
  const G = { out: [230, 15], in: [520, 34], release: [300, 12], radius: 92, stagger: 0.045 };
  function setupGoo() {
    const acts = [];
    // 로그아웃은 항상 사진 바로 위(북쪽), 관리자는 왼쪽 위
    acts.push(["logout", "로그아웃", ICONS.logout]);
    if (user.role === "admin") acts.push(["admin", "관리자", ICONS.admin]);
    const angles = [-90, -165];
    const layer = root.querySelector(".goo-layer"), ui = root.querySelector(".goo-ui");
    goo = {
      main: { sc: spring(520, 16, 1) },
      bubs: acts.map(([key, label, icon], i) => {
        const blob = document.createElement("span"); blob.className = "goo-blob";
        layer.insertBefore(blob, layer.firstChild);
        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "goo-bub goo-" + key; btn.tabIndex = -1;
        btn.setAttribute("role", "menuitem"); btn.setAttribute("aria-label", label);
        btn.innerHTML = icon;
        ui.appendChild(btn);
        const r = angles[i] * Math.PI / 180;
        const b = { key, blob, btn, home: { x: Math.cos(r) * G.radius, y: Math.sin(r) * G.radius },
          x: spring(...G.in, 0), y: spring(...G.in, 0), s: spring(420, 22, 0.5), pending: null, drag: null };
        b.s.to = 0.5;
        wireBub(b);
        return b;
      }),
    };
  }
  function gooSprings(dt) {
    if (!goo) return [];
    goo.bubs.forEach((b) => {
      if (b.pending && (b.pending.t -= dt) <= 0) {
        const p = b.pending; b.pending = null;
        b.x.k = b.y.k = p.k; b.x.c = b.y.c = p.c; b.x.to = p.pos.x; b.y.to = p.pos.y;
      }
    });
    const pend = goo.bubs.some((b) => b.pending);
    if (pend) until = Math.max(until, performance.now() + 16);   // 출발 대기 중인 방울이 있으면 루프 유지
    return [goo.main.sc, ...goo.bubs.flatMap((b) => [b.x, b.y, b.s])];
  }
  function paintGoo() {
    if (!goo) return;
    const main = root.querySelector(".goo-main");
    if (main) main.style.transform = `translate(-50%, -50%) scale(${goo.main.sc.x.toFixed(4)})`;
    goo.bubs.forEach((b) => {
      const x = b.x.x, y = b.y.x, sc = b.s.x;
      // 움직이는 방향으로 늘어나고 옆으로 납작해짐
      const sp = Math.hypot(b.x.v, b.y.v), st = 1 + Math.min(sp / 2600, 0.32), a = Math.atan2(b.y.v, b.x.v);
      b.blob.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translate(-50%, -50%) rotate(${a.toFixed(3)}rad) scale(${(sc * st).toFixed(4)}, ${(sc / st).toFixed(4)})`;
      b.btn.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translate(-50%, -50%) scale(${sc.toFixed(4)})`;
      b.btn.style.opacity = Math.max(0, Math.min(1, (Math.hypot(x, y) - 18) / 40)).toFixed(3);
    });
  }
  function openGoo(focus) {
    if (!goo || gooOpen) return;
    gooOpen = true;
    // 꾹 누르면 바는 접고 물방울만 보이게
    if (root.dataset.state === "expanded") { clearTimeout(toggle._t); store.set(false); applyState(false); }
    root.classList.add("goo-open");
    goo.main.sc.v -= 3;
    if (navigator.vibrate) { try { navigator.vibrate([10, 30, 12]); } catch (_) {} }
    goo.bubs.forEach((b, i) => {
      b.btn.tabIndex = 0;
      b.pending = { t: i * G.stagger, pos: b.home, k: G.out[0], c: G.out[1] };
      b.s.to = 1; b.s.k = 300; b.s.c = 14;
    });
    kick(700);
    if (focus) setTimeout(() => goo.bubs[0].btn.focus(), 60);
  }
  function closeGoo() {
    if (!goo || !gooOpen) return;
    gooOpen = false;
    root.classList.remove("goo-open");
    goo.main.sc.v -= 1.6;
    const n = goo.bubs.length;
    goo.bubs.forEach((b, i) => {
      b.btn.tabIndex = -1; b.drag = null;
      b.pending = { t: (n - 1 - i) * G.stagger * 0.66, pos: { x: 0, y: 0 }, k: G.in[0], c: G.in[1] };
      b.s.to = 0.5; b.s.k = 420; b.s.c = 30;
    });
    kick(600);
  }
  // 물방울: 누르면 실행, 끌면 고무줄처럼 늘었다 제자리로 출렁
  function wireBub(b) {
    const band = (r, d = 60) => d * (1 - 1 / (r * 0.55 / d + 1));
    const btn = b.btn;
    btn.addEventListener("pointerdown", (e) => {
      if (!gooOpen) return;
      b.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, live: false };
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      b.s.to = 0.92; kick();
    });
    btn.addEventListener("pointermove", (e) => {
      const d = b.drag; if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x0, dy = e.clientY - d.y0, r = Math.hypot(dx, dy);
      if (!d.live && r > 6) { d.live = true; b.s.to = 1.08; }
      if (!d.live) return;
      const k = band(r) / (r || 1);
      b.pending = null; b.x.k = b.y.k = 900; b.x.c = b.y.c = 50;
      b.x.to = b.home.x + dx * k; b.y.to = b.home.y + dy * k; kick();
    });
    const up = (e) => {
      const d = b.drag; if (!d || d.id !== e.pointerId) return;
      b.drag = null;
      if (d.live) {
        b.x.k = b.y.k = G.release[0]; b.x.c = b.y.c = G.release[1];
        b.x.to = b.home.x; b.y.to = b.home.y; b.s.to = 1; kick();
      } else if (e.type === "pointerup") run(b);
    };
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointercancel", up);
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(b); }
      else if (e.key === "Escape") { closeGoo(); root.querySelector(".dock-me").focus(); }
    });
  }
  function run(b) {
    b.s.to = 1; b.s.v += 4; kick();
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (_) {} }
    setTimeout(closeGoo, 80);
    setTimeout(() => {
      if (b.key === "admin") location.href = "admin.html";
      else if (b.key === "mypage") location.href = "dashboard.html";
      else logout();
    }, reduced() ? 0 : 320);
  }
  async function logout() {
    root.classList.add("leaving");
    store.set(false);
    try { if (onLogout) await onLogout(); } catch (_) { root.classList.remove("leaving"); }
  }
  // 바깥을 누르면 물방울 메뉴 닫힘
  document.addEventListener("pointerdown", (e) => { if (gooOpen && !e.target.closest(".dock-me, .goo-bub")) closeGoo(); }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeGoo(); });

  // 펼침/접힘 상태만 바꿔 CSS 전환(늘어나기·아이콘 등장)이 실제로 재생되게 합니다.
  // (HTML을 다시 그리면 바가 처음부터 다 펼쳐진 채 만들어져 움직임이 보이지 않습니다)
  function applyState(open) {
    root.dataset.state = open ? "expanded" : "collapsed";
    const bar = root.querySelector(".dock-bar");
    const fab = root.querySelector(".dock-me");
    if (bar) {
      if (open) bar.removeAttribute("aria-hidden"); else bar.setAttribute("aria-hidden", "true");
      bar.querySelectorAll(".dock-item").forEach((a) => { if (open) a.removeAttribute("tabindex"); else a.setAttribute("tabindex", "-1"); });
    }
    if (fab) {
      fab.setAttribute("aria-expanded", String(open));
      fab.setAttribute("aria-label", `${user && user.name ? user.name : "내"} 메뉴 ${open ? "접기" : "펼치기"}`);
      const dot = fab.querySelector(".dock-dot");
      if (dot) dot.hidden = open;
    }
  }

  function toggle(force) {
    const open = force ?? root.dataset.state !== "expanded";
    store.set(open);
    // 팅글: 원형 버튼이 살짝 눌렸다 튀어 오르며 흔들림 (+ 지원 기기에서는 짧은 진동)
    const fab = root.querySelector(".dock-me");
    if (fab) { fab.classList.remove("tingle"); void fab.offsetWidth; fab.classList.add("tingle"); }
    if (navigator.vibrate) { try { navigator.vibrate(8); } catch (_) {} }
    // 팅글이 먼저 보이고, 튀어 오르는 순간 바가 늘어나기 시작하도록 살짝 늦춥니다
    clearTimeout(toggle._t);
    toggle._t = setTimeout(() => { applyState(open); if (open) kick(900); }, open ? 90 : 0);
  }

  // 입력란에 포커스가 가면(키보드가 올라오면) 독을 잠시 숨김
  document.addEventListener("focusin", (e) => {
    if (e.target.matches && e.target.matches("input, textarea, select, [contenteditable]")) root.classList.add("kb");
  });
  document.addEventListener("focusout", () => root.classList.remove("kb"));

  window.addEventListener("resize", () => kick(100));

  // 화면에 실제로 보이는 영역(visualViewport)의 아래쪽에 붙임.
  // iOS Safari에서 주소창·툴바가 접히고 펼쳐질 때 아래 고정 요소가 원래 자리보다
  // 밑으로 밀려 남는 경우가 있어, 보이는 영역과 레이아웃 높이의 차이만큼 올려 줍니다.
  const vv = window.visualViewport;
  if (vv) {
    const pin = () => {
      const gap = vv.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      root.style.setProperty("--vv-gap", gap + "px");
    };
    vv.addEventListener("resize", pin);
    vv.addEventListener("scroll", pin);
    window.addEventListener("scroll", pin, { passive: true });
    pin();
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => kick(50));

  const api = {
    setUser(u) {
      // 같은 사람·같은 사진이면 다시 그리지 않음 (먼저 그려 둔 독이 깜빡이지 않게)
      const same = (a, b) => (!a && !b) || (a && b && a.name === b.name && a.role === b.role && a.photoHtml === b.photoHtml);
      if (same(user, u) && root.dataset.auth === (u ? "member" : "guest")) return;
      user = u;
      if (u && store.get()) root.dataset.state = "expanded";
      render();
    },
    setBadge(n) {
      const next = n || 0;
      if (next === badge) return;
      const hadBadge = !!badge;
      badge = next;
      // 숫자만 바뀌면 그 자리에서 고쳐 펼침 애니메이션을 끊지 않습니다
      const b = root.querySelector(".dock-badge");
      if (b && badge) { b.textContent = badge > 99 ? "99+" : badge; return; }
      if (hadBadge !== !!badge || !b) render();
    },
    setLogout(fn) { onLogout = fn; },
    toggle,
    openGoo,
    closeGoo,
    el: root,
  };
  root._api = api;
  render();
  return api;
}
