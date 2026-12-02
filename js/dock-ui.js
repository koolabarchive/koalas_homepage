// 모바일 하단 독 (Firebase 의존 없는 화면 부분 — 테스트 가능)
//
// 로그인 전 : 오른쪽 아래에 떠 있는 원형 로그인 버튼
// 로그인 후 : 원형 버튼이 프로필 사진으로 바뀌고, 누르면 살짝 흔들리며(팅글)
//             홈 · 마이페이지 · 스터디 · 메시지 (· 관리자) 하단 바로 펼쳐짐
// 펼침 상태는 기기에 기억해 페이지를 옮겨도 유지됩니다.
// 항목을 고르면 그 항목만 이름이 드러나고, 부드러운 강조 알약이 스프링으로
// 따라가 늘어나며, 아이콘이 톡 튀어 오른 뒤 이동합니다.
// 프로필 사진을 꾹 누르면 로그아웃 버튼으로 바뀌고, 한 번 더 누르면 로그아웃.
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
  if (document.querySelector(".dock")) return document.querySelector(".dock")._api;
  const root = document.createElement("div");
  root.className = "dock";
  root.dataset.auth = "guest";
  root.dataset.state = "collapsed";
  document.body.appendChild(root);
  document.documentElement.classList.add("has-dock");

  let user = null;      // { name, role, photoHtml }
  let badge = 0;
  let active = -1;      // 강조된 항목 번호
  let armed = false;    // 꾹 눌러 로그아웃 대기 중
  let springs = null;   // { hx, hw, labels[], pops[] }

  function render() {
    if (!user) {
      // 로그인 페이지에서는 로그인 버튼이 의미가 없으므로 숨김
      root.hidden = here() === "login.html";
      root.dataset.auth = "guest";
      root.dataset.state = "collapsed";
      root.innerHTML = `<a class="dock-fab" href="login.html" aria-label="멤버 로그인">${ICONS.login}</a>`;
      return;
    }
    root.hidden = false;
    root.dataset.auth = "member";
    const items = [
      ["index.html", "홈", ICONS.home],
      // 아주 좁은 화면에서는 이름이 잘리지 않게 줄여 씀
      ["dashboard.html", window.innerWidth <= 360 ? "마이" : "마이페이지", ICONS.me],
      ["study.html", "스터디", ICONS.study],
      ["messages.html", "메시지", ICONS.msg],
    ];
    if (user.role === "admin") items.push(["admin.html", "관리자", ICONS.admin]);
    const cur = here();
    const open = root.dataset.state === "expanded";
    active = items.findIndex(([href]) => href === cur);
    root.innerHTML = `
      <nav class="dock-bar" aria-label="멤버 메뉴" style="--n:${items.length}" ${open ? "" : 'aria-hidden="true"'}>
        <span class="dock-hl" aria-hidden="true"></span>
        ${items.map(([href, label, icon], i) => `
          <a class="dock-item${i === active ? " active" : ""}" href="${href}" style="--i:${i}" ${open ? "" : 'tabindex="-1"'}
             aria-label="${href === "dashboard.html" ? "마이페이지" : label}" ${i === active ? 'aria-current="page"' : ""}>
            <span class="dock-ic">${icon}${href === "messages.html" && badge ? `<span class="dock-badge">${badge > 99 ? "99+" : badge}</span>` : ""}</span>
            <span class="dock-label" aria-hidden="true"><span>${label}</span></span>
          </a>`).join("")}
      </nav>
      <button type="button" class="dock-fab dock-me" aria-expanded="${open}"
        aria-label="${esc(user.name || "내")} 메뉴 ${open ? "접기" : "펼치기"}">
        ${user.photoHtml}
        ${badge ? `<span class="dock-dot" aria-hidden="true"${open ? " hidden" : ""}></span>` : ""}
        <span class="dock-out" aria-hidden="true">${ICONS.logout}</span>
      </button>
      <span class="dock-tip" role="status" aria-live="polite"></span>`;
    armed = false;
    wireFab(root.querySelector(".dock-me"));
    root.querySelectorAll(".dock-item").forEach((a, i) => a.addEventListener("click", (e) => pick(e, i, a)));
    setupSprings();
  }

  // ---------- 항목 강조: 이름 알약 + 따라가는 하이라이트 + 아이콘 팝 ----------
  function setupSprings() {
    const els = [...root.querySelectorAll(".dock-item")];
    springs = {
      hx: spring(340, 28), hw: spring(340, 28),
      labels: els.map((_, i) => spring(300, 26, i === active ? 1 : 0)),
      pops: els.map(() => spring(520, 16, 1)),
      placed: false,
    };
    els.forEach((_, i) => { springs.labels[i].to = i === active ? 1 : 0; });
    paint();
    kick(400);
  }

  // 라벨 너비(0~1 비율) → 실제 px, 안쪽 여백·투명도도 너비에 맞춰 함께
  function paint() {
    if (!springs) return;
    const bar = root.querySelector(".dock-bar");
    if (!bar) return;
    const els = [...bar.querySelectorAll(".dock-item")];
    // 아주 좁은 화면(320px 등)에서 항목이 사진 밑으로 밀리지 않게, 이름이 차지할 수 있는 최대 너비
    const cs = getComputedStyle(bar);
    const avail = bar.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const bare = els.reduce((n, a) => n + a.offsetWidth - a.querySelector(".dock-label").offsetWidth, 0);
    const cap = Math.max(0, avail - bare - 4);
    els.forEach((a, i) => {
      const lab = a.querySelector(".dock-label");
      const full = Math.min(Math.ceil(lab.firstElementChild.getBoundingClientRect().width) + 1, Math.max(0, cap - 6));
      const t = Math.max(0, springs.labels[i].x);
      const f = Math.min(1, t);
      lab.style.width = (full * t).toFixed(2) + "px";
      lab.style.paddingLeft = (f * 6).toFixed(2) + "px";
      lab.style.opacity = Math.max(0, Math.min(1, f * 1.4 - 0.4)).toFixed(3);
      a.querySelector(".dock-ic").style.transform = `scale(${springs.pops[i].x.toFixed(4)})`;
    });
    const hl = bar.querySelector(".dock-hl");
    const target = els[active];
    if (!target) { hl.style.opacity = "0"; return; }
    const x = target.offsetLeft, w = target.offsetWidth;
    if (!springs.placed) { springs.hx.snap(x); springs.hw.snap(w); springs.placed = true; }
    springs.hx.to = x; springs.hw.to = w;
    hl.style.opacity = "";
    hl.style.transform = `translateX(${springs.hx.x.toFixed(2)}px)`;
    hl.style.width = Math.max(0, springs.hw.x).toFixed(2) + "px";
  }

  // 스프링이 멈출 때까지(그리고 최소 minMs 동안 — 바가 늘어나는 사이 위치가 바뀌므로) 매 프레임 그림
  let raf = 0, until = 0, last = 0;
  function kick(minMs = 0) {
    until = Math.max(until, performance.now() + minMs);
    if (raf) return;
    last = performance.now();
    const loop = (now) => {
      raf = 0;
      if (!springs) return;
      let dt = Math.min(0.05, (now - last) / 1000); last = now;
      const all = [springs.hx, springs.hw, ...springs.labels, ...springs.pops];
      if (reduced()) all.forEach((sp) => sp.snap(sp.to));
      else while (dt > 0) { const h = Math.min(dt, 1 / 240); all.forEach((sp) => sp.step(h)); dt -= h; }
      paint();
      if (now < until || !all.every((sp) => sp.rest())) raf = requestAnimationFrame(loop);
      else { all.forEach((sp) => sp.snap(sp.to)); paint(); }
    };
    raf = requestAnimationFrame(loop);
  }

  function pick(e, i, a) {
    if (root.dataset.state !== "expanded") return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    disarm();
    // 아이콘: 눌린 듯 작아졌다가 튀어 오름
    const p = springs.pops[i]; p.x = 0.72; p.v = 6; p.to = 1;
    if (navigator.vibrate) { try { navigator.vibrate(6); } catch (_) {} }
    if (i === active) { kick(); return; }
    e.preventDefault();
    const els = root.querySelectorAll(".dock-item");
    if (els[active]) { els[active].classList.remove("active"); els[active].removeAttribute("aria-current"); }
    active = i;
    a.classList.add("active");
    springs.labels.forEach((sp, j) => { sp.to = j === i ? 1 : 0; });
    kick();
    // 하이라이트가 옮겨 가는 모습이 보인 뒤 이동
    setTimeout(() => { location.href = a.href; }, reduced() ? 0 : 320);
  }

  // ---------- 프로필 사진: 누르면 펼침/접힘, 꾹 누르면 로그아웃 버튼 ----------
  function wireFab(fab) {
    let timer = 0, sx = 0, sy = 0, longFired = false;
    const cancel = () => { clearTimeout(timer); timer = 0; fab.classList.remove("pressing"); };
    fab.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      longFired = false; sx = e.clientX; sy = e.clientY;
      fab.classList.add("pressing");
      clearTimeout(timer);
      timer = setTimeout(() => { timer = 0; longFired = true; fab.classList.remove("pressing"); arm(); }, 550);
    });
    fab.addEventListener("pointermove", (e) => { if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) cancel(); });
    fab.addEventListener("pointerup", cancel);
    fab.addEventListener("pointercancel", cancel);
    fab.addEventListener("pointerleave", cancel);
    fab.addEventListener("contextmenu", (e) => e.preventDefault());
    fab.addEventListener("click", (e) => {
      if (longFired) { longFired = false; e.preventDefault(); return; }
      if (armed) { logout(); return; }
      toggle();
    });
    fab.addEventListener("keydown", (e) => {
      // 키보드: Shift+Enter 또는 Delete로 로그아웃 대기
      if ((e.key === "Enter" && e.shiftKey) || e.key === "Delete") { e.preventDefault(); armed ? logout() : arm(); }
      else if (e.key === "Escape") disarm();
    });
  }

  let armTimer = 0;
  function arm() {
    if (!user) return;
    armed = true;
    root.classList.add("armed");
    const fab = root.querySelector(".dock-me");
    fab.setAttribute("aria-label", "로그아웃 — 한 번 더 누르세요");
    root.querySelector(".dock-tip").textContent = "한 번 더 누르면 로그아웃";
    if (navigator.vibrate) { try { navigator.vibrate([10, 40, 14]); } catch (_) {} }
    clearTimeout(armTimer);
    armTimer = setTimeout(disarm, 4000);
  }
  function disarm() {
    if (!armed) return;
    armed = false;
    clearTimeout(armTimer);
    root.classList.remove("armed");
    const tip = root.querySelector(".dock-tip");
    if (tip) tip.textContent = "";
    const fab = root.querySelector(".dock-me");
    const open = root.dataset.state === "expanded";
    if (fab) fab.setAttribute("aria-label", `${user && user.name ? user.name : "내"} 메뉴 ${open ? "접기" : "펼치기"}`);
  }
  async function logout() {
    clearTimeout(armTimer);
    root.classList.add("leaving");
    store.set(false);
    try { if (onLogout) await onLogout(); } catch (_) { root.classList.remove("leaving"); disarm(); }
  }
  // 바깥을 누르면 로그아웃 대기 취소
  document.addEventListener("pointerdown", (e) => { if (armed && !e.target.closest(".dock-me")) disarm(); }, true);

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
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => kick(50));

  const api = {
    setUser(u) {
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
    toggle,
    arm,
    el: root,
  };
  root._api = api;
  render();
  return api;
}
