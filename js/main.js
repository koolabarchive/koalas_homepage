// 공통 스크립트: 모바일 내비게이션 + 최신 소식 슬라이더 + 성과 필터

// 모바일 메뉴 토글
(function () {
  const toggle = document.querySelector(".nav-toggle");
  const gnb = document.querySelector(".gnb");
  if (!toggle || !gnb) return;

  const header = document.querySelector(".site-header");

  // ---------- Dynamic Menu: 토글 버튼 자리에서 스프링으로 펼쳐지는 패널 (≤900px) ----------
  // 너비·높이는 서로 다른 스프링(높이가 조금 더 무르게 — 넓어진 뒤 내려앉음),
  // 토글의 두 줄은 가운데서 만나 X로, 링크는 짧은 시차로 하나씩 떠오르고 닫힐 땐 역순으로.
  // 스프링 값은 참고한 Dynamic Menu와 같게 (너비 320/26 · 높이 240/22 · 토글 380/24 · 링크 260/22).
  const reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobileNav = () => window.matchMedia("(max-width: 900px)").matches;
  const S = (x, k, c) => ({ x, v: 0, t: x, k, c });
  const stepS = (sp, dt) => { const a = -sp.k * (sp.x - sp.t) - sp.c * sp.v; sp.v += a * dt; sp.x += sp.v * dt; };
  const CLOSED = 56;
  const W = S(CLOSED, 320, 26), H = S(CLOSED, 240, 22), X = S(0, 380, 24);
  let items = [], timers = [], raf = 0, last = 0, isOpen = false;
  const dim = document.createElement("div");
  dim.className = "menu-dim";
  document.body.appendChild(dim);

  function paintMenu() {
    gnb.style.width = W.x.toFixed(2) + "px";
    gnb.style.height = Math.max(0, H.x).toFixed(2) + "px";
    const x = Math.max(-0.1, Math.min(1.1, X.x));
    gnb.style.borderRadius = (28 - 4 * Math.max(0, Math.min(1, x))).toFixed(2) + "px";
    toggle.style.setProperty("--x", x.toFixed(4));
    // '메뉴' 글자는 패널이 넉넉히 넓을 때만 — 줄어드는 동안 토글과 겹치지 않게 너비에 맞춰 사라짐
    gnb.style.setProperty("--label", Math.max(0, Math.min(1, (W.x - 170) / 70)).toFixed(3));
    items.forEach((it) => {
      it.el.style.opacity = Math.max(0, Math.min(1, it.s.x)).toFixed(3);
      it.el.style.transform = "translateY(" + ((1 - it.s.x) * 18).toFixed(2) + "px)";
    });
  }
  function kickMenu() {
    // 프레임이 0.3초 넘게 안 돌았으면(화면이 멈췄다 되살아난 경우 등) 루프를 새로 시작
    if (raf && performance.now() - last < 300) return;
    if (raf) cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(function loop(now) {
      let dt = Math.min(1 / 30, (now - last) / 1000); last = now;
      for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].fn();
      const all = [W, H, X].concat(items.map((it) => it.s));
      if (reduceMotion) all.forEach((sp) => { sp.x = sp.t; sp.v = 0; });
      else for (let k = 0; k < 4; k++) all.forEach((sp) => stepS(sp, dt / 4));
      paintMenu();
      const moving = timers.length || all.some((sp) => Math.abs(sp.x - sp.t) > 0.004 * Math.max(1, Math.abs(sp.t)) + 0.002 || Math.abs(sp.v) > 0.05);
      if (moving) { raf = requestAnimationFrame(loop); return; }
      raf = 0;
      if (!isOpen) cleanupMenu();   // 다 닫히면 패널을 치우고 스타일 원복
    });
  }
  // 닫힌 상태로 완전히 되돌림 (애니메이션이 중간에 끊겨도 이걸로 정리)
  function cleanupMenu() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    timers = [];
    gnb.classList.remove("dm-show");
    gnb.removeAttribute("style");
    items.forEach((it) => { it.el.style.opacity = ""; it.el.style.transform = ""; });
    items = [];
    W.x = W.t = CLOSED; H.x = H.t = CLOSED; X.x = X.t = 0; W.v = H.v = X.v = 0;
    toggle.style.setProperty("--x", "0");
    dim.classList.remove("on");
  }
  let closeGuard = 0;

  function setOpen(open) {
    if (open && header) {
      document.documentElement.style.setProperty("--header-bottom", Math.round(header.getBoundingClientRect().bottom) + "px");
    }
    gnb.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    // 메뉴가 열린 동안 뒤 본문이 함께 스크롤되지 않게 잠급니다.
    document.documentElement.classList.toggle("nav-open", open);
    if (!mobileNav()) {
      // 넓은 화면으로 바뀌면 패널 상태를 모두 원복
      isOpen = open; timers = [];
      dim.classList.remove("on");
      gnb.classList.remove("dm-show"); gnb.removeAttribute("style");
      items.forEach((it) => { it.el.style.opacity = ""; it.el.style.transform = ""; });
      items = []; W.x = W.t = H.x = H.t = CLOSED; X.x = X.t = 0;
      toggle.style.removeProperty("--x");
      return;
    }

    if (open === isOpen) return;
    isOpen = open;
    dim.classList.toggle("on", open);
    if (open) {
      // 패널은 토글 버튼을 감싸는 자리(버튼 바깥 6px)에서 시작
      const r = toggle.getBoundingClientRect();
      const pad = (CLOSED - r.width) / 2;
      const top = Math.max(4, r.top - pad), right = Math.max(4, window.innerWidth - r.right - pad);
      gnb.classList.add("dm-show");
      // 지금 페이지가 속한 묶음은 펼친 채로 시작
      gnb.querySelectorAll(".gnb-sub").forEach((el) => {
        const on = el.classList.contains("active-group");
        el.classList.toggle("expanded", on);
        el.firstElementChild.setAttribute("aria-expanded", String(on));
      });
      gnb.style.top = top + "px";
      gnb.style.right = right + "px";
      const bigW = Math.min(320, window.innerWidth - right - 12);
      // 펼친 높이: 그 너비에서의 내용 높이 (화면을 넘으면 패널 안에서 스크롤)
      gnb.style.width = bigW + "px"; gnb.style.height = "auto";
      const bigH = Math.min(gnb.scrollHeight, window.innerHeight - top - 16);
      if (!items.length) {
        items = [...gnb.children].filter((el) => getComputedStyle(el).display !== "none").map((el) => ({ el, s: S(0, 260, 22) }));
        W.x = CLOSED; H.x = CLOSED; W.v = H.v = 0;
      }
      W.t = bigW; H.t = bigH; X.t = 1;
      timers = [];
      items.forEach((it, i) => timers.push({ t: 0.08 + i * 0.05, fn: () => { it.s.t = isOpen ? 1 : 0; } }));
    } else {
      W.t = CLOSED; H.t = CLOSED; X.t = 0;
      timers = [];
      const n = items.length;
      items.forEach((it, i) => timers.push({ t: (n - 1 - i) * 0.03, fn: () => { it.s.t = isOpen ? 1 : 0; } }));
    }
    paintMenu();
    kickMenu();
    // 안전장치: 닫기 애니메이션이 어떤 이유로든 끝나지 못해도 1.2초 뒤엔 반드시 정리
    clearTimeout(closeGuard);
    if (!open) closeGuard = setTimeout(() => { if (!isOpen) cleanupMenu(); }, 1200);
  }
  // 내용 높이가 바뀌면(하위 메뉴 펼침/접힘) 패널 높이 스프링의 목표를 다시 잡음
  function remeasureMenu() {
    if (!isOpen) return;
    const cur = gnb.style.height;
    gnb.style.height = "auto";
    const top = parseFloat(gnb.style.top) || 0;
    H.t = Math.min(gnb.scrollHeight, window.innerHeight - top - 16);
    gnb.style.height = cur;
    kickMenu();
  }
  dim.addEventListener("click", () => setOpen(false));
  // 뒤로 가기 등으로 멈춰 있던 화면이 되살아나면 메뉴를 닫힌 상태로 초기화
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    isOpen = false;
    gnb.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "메뉴 열기");
    document.documentElement.classList.remove("nav-open");
    cleanupMenu();
  });
  window.addEventListener("pagehide", () => { if (!isOpen) cleanupMenu(); });

  toggle.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(!gnb.classList.contains("open"));
  });

  // 열린 메뉴는 바깥을 누르거나 Esc를 누르면 닫힙니다.
  document.addEventListener("click", (e) => {
    if (gnb.classList.contains("open") && !gnb.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && gnb.classList.contains("open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  // 같은 페이지 내 이동(#앵커)이나 스크립트로 처리되는 링크에서도 메뉴가 닫히도록
  gnb.addEventListener("click", (e) => {
    // 휴대폰 메뉴: 하위 메뉴가 있는 항목(소개·자료실 등)은 누르면 아래로 펼쳐지고 접힘
    const parent = e.target.closest(".gnb-sub > a");
    if (parent && mobileNav() && isOpen) {
      e.preventDefault();
      const sub = parent.parentElement;
      const willOpen = !sub.classList.contains("expanded");
      gnb.querySelectorAll(".gnb-sub.expanded").forEach((el) => { if (el !== sub) { el.classList.remove("expanded"); el.firstElementChild.setAttribute("aria-expanded", "false"); } });
      sub.classList.toggle("expanded", willOpen);
      parent.setAttribute("aria-expanded", String(willOpen));
      remeasureMenu();
      return;
    }
    if (e.target.closest("a")) setOpen(false);
  });

  // 데스크톱 폭으로 넓어지면 열림 상태를 초기화합니다.
  window.matchMedia("(min-width: 901px)").addEventListener("change", (ev) => {
    if (ev.matches) setOpen(false);
  });
})();

// ---------- 모바일 키보드 대응 ----------
// 아이폰 사파리는 키보드가 올라와도 고정(fixed) 요소의 기준 화면을 줄이지 않아,
// 하단 시트 모달이 키보드 뒤로 가려집니다. 실제로 보이는 영역(visualViewport)의
// 높이와 위치를 CSS 변수로 넘겨 모달이 그 안에 맞춰지게 합니다.
(function () {
  const vv = window.visualViewport;
  if (!vv) return;
  const root = document.documentElement;
  let raf = 0;
  const update = () => {
    raf = 0;
    root.style.setProperty("--vvh", vv.height + "px");
    root.style.setProperty("--vvt", vv.offsetTop + "px");
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  vv.addEventListener("resize", schedule);
  vv.addEventListener("scroll", schedule);
  update();

  // 좁은 화면에서는 모달의 안내 문구(오류 등)를 버튼 줄 위로 옮깁니다.
  // 버튼 줄이 시트 바닥에 고정되므로, 아래에 두면 문구가 가려질 수 있습니다.
  if (window.matchMedia("(max-width: 640px)").matches) {
    document.querySelectorAll(".modal > .form-actions + .form-msg").forEach((msg) => {
      msg.parentElement.insertBefore(msg, msg.previousElementSibling);
    });
  }

  // 모달 안 입력란에 포커스가 가면, 키보드가 다 올라온 뒤 그 칸이 보이게 스크롤합니다.
  document.addEventListener("focusin", (e) => {
    const el = e.target;
    if (!el.matches || !el.matches("input, textarea, select, [contenteditable]")) return;
    if (!el.closest(".modal")) return;
    if (!window.matchMedia("(max-width: 640px)").matches) return;
    setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 320);
  });
})();

// 테마 전환 (라이트 / 다크)
// 저장값이 없으면 기기 설정(prefers-color-scheme)을 따릅니다.
// 첫 페인트 전 적용은 각 페이지 <head>의 인라인 스크립트가 담당합니다.
(function () {
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");

  const stored = () => {
    try { return localStorage.getItem("theme"); } catch (e) { return null; }
  };
  const resolved = () => stored() || (media.matches ? "dark" : "light");

  const ICON = {
    // 라이트일 때는 달(→ 다크로 전환), 다크일 때는 해(→ 라이트로 전환)
    light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>',
  };

  const gnb = document.querySelector(".gnb");
  if (!gnb) return;

  // 다크 모드 전환
  const tools = document.createElement("div");
  tools.className = "gnb-tools";
  gnb.appendChild(tools);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "theme-toggle";
  tools.appendChild(btn);

  // 영어 번역 기능은 없앰 (한국어만). 예전에 English를 골랐던 기록도 지움
  try { localStorage.removeItem("lang"); } catch (e) {}

  function paint() {
    const cur = resolved();
    const isEn = document.documentElement.lang === "en";
    const next = cur === "dark" ? (isEn ? "Light" : "라이트") : (isEn ? "Dark" : "다크");
    btn.innerHTML = ICON[cur];
    btn.setAttribute("aria-label", isEn ? "Switch to " + next.toLowerCase() + " mode" : next + " 모드로 전환");
    btn.setAttribute("title", isEn ? "Switch to " + next.toLowerCase() + " mode" : next + " 모드로 전환");
    btn.dataset.label = isEn ? next + " mode" : next + " 모드";
  }

  btn.addEventListener("click", () => {
    const next = resolved() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    paint();
  });

  // 직접 고르기 전에는 기기 설정 변화를 그대로 따라갑니다.
  media.addEventListener("change", () => { if (!stored()) paint(); });

  paint();
})();

// 최신 소식 슬라이더 (index.html)
// Firestore에서 슬라이드를 갈아끼운 뒤 window.initNewsSlider()로 재초기화할 수 있습니다.
(function () {
  const slider = document.getElementById("news-slider");
  if (!slider) return;

  const AUTOPLAY_MS = 5000;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function currentIndex() {
    const dots = slider.querySelectorAll(".news-dots button");
    let cur = 0;
    dots.forEach((d, i) => { if (d.classList.contains("active")) cur = i; });
    return cur;
  }

  function init() {
    const track = slider.querySelector(".news-track");
    const slides = slider.querySelectorAll(".news-slide");
    const dotsWrap = slider.querySelector(".news-dots");

    // 이전 초기화 정리
    if (slider.__timer) { clearInterval(slider.__timer); slider.__timer = null; }
    dotsWrap.innerHTML = "";

    let current = 0;

    slides.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.setAttribute("aria-label", (i + 1) + "번 소식 보기");
      dot.addEventListener("click", () => { goTo(i); restart(); });
      dotsWrap.appendChild(dot);
    });
    const dots = dotsWrap.querySelectorAll("button");

    function render() {
      track.style.transform = "translateX(-" + current * 100 + "%)";
      dots.forEach((d, i) => d.classList.toggle("active", i === current));
    }
    function goTo(index) {
      current = (index + slides.length) % slides.length;
      render();
    }
    function start() {
      if (reduceMotion || slides.length < 2 || slider.__timer) return;
      slider.__timer = setInterval(() => goTo(current + 1), AUTOPLAY_MS);
    }
    function stop() {
      if (slider.__timer) { clearInterval(slider.__timer); slider.__timer = null; }
    }
    function restart() { stop(); start(); }

    slider.__api = { goTo, start, stop, restart };
    render();
    start();
  }

  // 슬라이더 요소에 1회만 바인딩되는 기본 이벤트
  function bindBaseEvents() {
    if (slider.__baseBound) return;
    slider.__baseBound = true;

    const api = () => slider.__api || {};

    slider.querySelector(".news-nav.prev").addEventListener("click", () => {
      const a = api(); if (a.goTo) { a.stop(); a.goTo(currentIndex() - 1); a.start(); }
    });
    slider.querySelector(".news-nav.next").addEventListener("click", () => {
      const a = api(); if (a.goTo) { a.stop(); a.goTo(currentIndex() + 1); a.start(); }
    });

    slider.addEventListener("mouseenter", () => api().stop && api().stop());
    slider.addEventListener("mouseleave", () => api().start && api().start());
    slider.addEventListener("focusin", () => api().stop && api().stop());
    slider.addEventListener("focusout", () => api().start && api().start());

    let touchX = null;
    slider.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener("touchend", (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) {
        const a = api();
        if (a.goTo) { a.stop(); a.goTo(currentIndex() + (dx < 0 ? 1 : -1)); a.start(); }
      }
      touchX = null;
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      const a = api();
      if (document.hidden) { a.stop && a.stop(); } else { a.start && a.start(); }
    });
  }

  bindBaseEvents();
  init();
  window.initNewsSlider = init;
})();

// 성과 유형 필터 (publications.html)
// 항목이 데이터로 교체되어도 동작하도록 클릭 시점에 항목을 조회합니다.
(function () {
  const buttons = document.querySelectorAll(".pub-filter button");
  if (!buttons.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const filter = btn.dataset.filter;
      document.querySelectorAll("#pub-list .pub-item").forEach((item) => {
        const show = filter === "all" || item.dataset.type === filter;
        item.style.display = show ? "" : "none";
      });
    });
  });
})();

// ---------- 관리자 표 → 휴대폰에서 카드형 행 ----------
// 좁은 화면에서는 표의 각 행을 카드로 쌓고, 칸마다 제목행 글자를 이름표로 붙입니다.
// (표 내용은 각 페이지 스크립트가 나중에 그리므로, 바뀔 때마다 이름표를 다시 붙입니다)
(function () {
  const tables = document.querySelectorAll(".admin-table");
  if (!tables.length) return;
  const label = (table) => {
    const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
    table.querySelectorAll("tbody tr").forEach((tr) => {
      [...tr.children].forEach((td, i) => {
        if (td.colSpan > 1) return;
        const text = heads[i] || "";
        if (td.getAttribute("data-label") !== text) td.setAttribute("data-label", text);
      });
    });
  };
  tables.forEach((table) => {
    label(table);
    const body = table.querySelector("tbody");
    if (body) new MutationObserver(() => label(table)).observe(body, { childList: true });
  });
})();

// 휴대폰에서는 메시지 입력창 안내를 짧게 (키보드 단축키 안내는 의미가 없어 줄바꿈만 생김)
(function () {
  if (!window.matchMedia("(max-width: 760px)").matches) return;
  document.querySelectorAll("#dm-text, .dm-input textarea").forEach((t) => {
    if (/Enter/.test(t.placeholder)) t.placeholder = "메시지 입력";
  });
})();

// ---------- 스켈레톤 → 진짜 내용: 바뀐 자리를 부드럽게 나타나게 ----------
// 페이지 곳곳의 "불러오는 중" 자리표시(.sk)가 실제 데이터로 바뀌는 순간을 감지해
// 그 상자에 .sk-done을 잠깐 붙입니다 (css/style.css의 sk-in 애니메이션).
(function () {
  if (!("MutationObserver" in window)) return;
  var hadSk = function (n) {
    return n.nodeType === 1 && (n.classList.contains("sk") || n.classList.contains("sk-row") || n.classList.contains("sk-block") ||
      n.classList.contains("sk-card") || n.classList.contains("sk-tr") || n.classList.contains("sr-only") || (n.querySelector && n.querySelector(".sk")));
  };
  var mo = new MutationObserver(function (list) {
    list.forEach(function (m) {
      var t = m.target;
      if (t.nodeType !== 1 || !m.removedNodes.length) return;
      if (!Array.prototype.some.call(m.removedNodes, hadSk)) return;
      if (t.querySelector(".sk")) return;          // 아직 자리표시가 남아 있으면 대기
      t.classList.remove("sk-done"); void t.offsetWidth;
      t.classList.add("sk-done");
      setTimeout(function () { t.classList.remove("sk-done"); }, 700);
    });
  });
  var start = function () { mo.observe(document.body, { childList: true, subtree: true }); };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  setTimeout(function () { mo.disconnect(); }, 20000);   // 첫 로딩이 끝난 뒤에는 감시 중지
})();

// ---------- 지도교수(모바일): 학력·자격·경력·수상·저서를 접었다 펴는 목록으로 ----------
// 긴 이력이 한 화면에 다 펼쳐지지 않게, 제목 줄을 누르면 내용이 열립니다. 처음에는 학력만 열려 있습니다.
(function () {
  var heads = document.querySelectorAll(".prof-sec h3");
  if (!heads.length || !window.matchMedia("(max-width: 760px)").matches) return;
  heads.forEach(function (h, i) {
    var body = h.nextElementSibling;
    if (!body) return;
    h.classList.add("acc");
    h.setAttribute("role", "button");
    h.tabIndex = 0;
    var set = function (open) { h.classList.toggle("open", open); h.setAttribute("aria-expanded", String(open)); };
    set(i === 0);
    var toggle = function (e) {
      if (e.target.closest(".sec-edit")) return;   // 관리자 수정 버튼은 그대로
      set(!h.classList.contains("open"));
    };
    h.addEventListener("click", toggle);
    h.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(e); } });
  });
})();

// ---------- 구성원(모바일): 위에 붙는 바로가기 칩 (지도교수 · 박사과정 · 석사과정 · 졸업생) ----------
// 구성원이 불러와지면 보이는 묶음만으로 칩을 만들고, 누르면 그 묶음으로 내려갑니다.
(function () {
  var groups = document.querySelectorAll(".member-group");
  if (!groups.length || !window.matchMedia("(max-width: 760px)").matches) return;
  var nav = document.createElement("nav");
  nav.className = "mg-nav";
  nav.setAttribute("aria-label", "구성원 묶음 바로가기");
  groups[0].parentNode.insertBefore(nav, groups[0]);
  var t = 0;
  function build() {
    var html = "";
    groups.forEach(function (g) {
      if (g.style.display === "none") return;
      var h = g.querySelector("h3");
      var n = g.querySelectorAll("[data-person]").length;
      html += '<button type="button" data-go="' + g.id + '">' + (h ? h.textContent.replace(/\s*\(.*\)/, "") : "") + (n ? " <small>" + n + "</small>" : "") + "</button>";
    });
    nav.innerHTML = html;
    nav.hidden = !html;
  }
  nav.addEventListener("click", function (e) {
    var b = e.target.closest("[data-go]"); if (!b) return;
    var g = document.getElementById(b.dataset.go);
    if (g) window.scrollTo({ top: g.getBoundingClientRect().top + window.scrollY - 118, behavior: "smooth" });
  });
  new MutationObserver(function () { clearTimeout(t); t = setTimeout(build, 60); })
    .observe(groups[0].parentNode, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
  build();
})();

// ---------- 자료실(모바일): 분류 버튼 줄 → 필터 버튼을 누르면 열리는 목록 ----------
// (프로젝트의 연구 DB 분류도 같은 방식) 원래 버튼은 숨겨 두고, 목록에서 고르면 그 버튼을 대신 눌러 줍니다.
["ar-filter", "pj-mat-filter"].forEach(function (id) {
  var row = document.getElementById(id);
  if (!row || !window.matchMedia("(max-width: 760px)").matches) return;
  var wrap = document.createElement("div");
  wrap.className = "pub-pick ar-pick";
  wrap.innerHTML = '<button type="button" class="pub-pick-btn" aria-haspopup="listbox" aria-expanded="false">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>' +
    '<span></span></button><ul class="pub-pick-menu" role="listbox" aria-label="자료 분류" hidden></ul>';
  row.parentNode.appendChild(wrap);
  row.classList.add("ar-filter-src");
  var btn = wrap.querySelector("button"), menu = wrap.querySelector("ul"), label = wrap.querySelector("span");
  var check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
  function sync() {
    var cur = row.querySelector("button.active") || row.querySelector("button");
    label.textContent = cur ? cur.textContent : "";
    btn.classList.toggle("active", !!cur && cur.dataset.cat !== "all");
    menu.innerHTML = Array.prototype.map.call(row.querySelectorAll("button"), function (b, i) {
      return '<li role="option" tabindex="0" data-i="' + i + '" aria-selected="' + (b === cur) + '"><span>' + b.textContent + "</span>" + check + "</li>";
    }).join("");
  }
  function open(v) { menu.hidden = !v; btn.setAttribute("aria-expanded", String(v)); }
  function pick(li) { row.querySelectorAll("button")[+li.dataset.i].click(); sync(); open(false); }
  btn.addEventListener("click", function (e) { e.stopPropagation(); open(menu.hidden); });
  menu.addEventListener("click", function (e) { var li = e.target.closest("li"); if (li) pick(li); });
  menu.addEventListener("keydown", function (e) {
    var li = e.target.closest("li"); if (!li) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(li); }
    else if (e.key === "Escape") { open(false); btn.focus(); }
  });
  document.addEventListener("click", function (e) { if (!menu.hidden && !wrap.contains(e.target)) open(false); });
  sync();
});

// ---------- 프로젝트 상세(모바일): 위에 붙는 섹션 바로가기 + 달력 아래 일정 목록 ----------
(function () {
  // 프로젝트 상세 · 스터디 상세 · 스터디 목록
  var isList = !!document.getElementById("recruit-list");
  if (!(document.querySelector(".detail-head") || isList) || !window.matchMedia("(max-width: 760px)").matches) return;
  var head = document.querySelector(".detail-head") || document.querySelector(".page-head");
  var secs = Array.prototype.filter.call(document.querySelectorAll("section.section"), function (s) { return s.querySelector(".section-head h2"); });
  if (head && secs.length) {
    var nav = document.createElement("nav");
    nav.className = "mg-nav pj-nav";
    nav.setAttribute("aria-label", "이 페이지 바로가기");
    head.parentNode.insertBefore(nav, head.nextSibling);
    var SHORT = { "프로젝트 소개": "소개", "연구 참가 신청 · 문의": "참가 신청", "프로젝트 달력": "달력", "공지사항": "공지",
      "스터디 모집": "모집", "운영 중인 스터디": "운영 중", "종료된 스터디": "종료", "스터디 공지": "공지", "스터디 자료": "자료", "스터디 달력": "달력" };
    var build = function () {
      nav.innerHTML = secs.map(function (s, i) {
        if (s.style.display === "none") return "";
        var t = s.querySelector(".section-head h2").textContent.trim();
        return '<button type="button" data-i="' + i + '">' + (SHORT[t] || t) + "</button>";
      }).join("");
    };
    nav.addEventListener("click", function (e) {
      var b = e.target.closest("[data-i]"); if (!b) return;
      var s = secs[+b.dataset.i];
      window.scrollTo({ top: s.getBoundingClientRect().top + window.scrollY - 112, behavior: "smooth" });
    });
    var t = 0;
    secs.forEach(function (s) { new MutationObserver(function () { clearTimeout(t); t = setTimeout(build, 60); }).observe(s, { attributes: true, attributeFilter: ["style"] }); });
    build();
  }

  // 달력: 칸에는 점만 찍고, 그 달의 일정은 아래에 날짜순 목록으로 (누르면 원래 일정이 열림)
  var cal = document.getElementById("pj-calendar");
  if (!cal) return;
  var list = document.createElement("div");
  list.className = "cal-agenda";
  cal.parentNode.insertBefore(list, cal.nextSibling);
  var DOW = ["일", "월", "화", "수", "목", "금", "토"];
  var agenda = function () {
    var html = "", n = 0;
    cal.querySelectorAll(".cal-body .cal-cell").forEach(function (cell, i) {
      var evs = cell.querySelectorAll(".cal-ev");
      if (!evs.length) return;
      var day = cell.querySelector(".cal-day");
      html += '<div class="ca-day' + (cell.classList.contains("today") ? " today" : "") + '"><div class="ca-date"><strong>' + (day ? day.textContent : "") + "</strong><span>" + DOW[i % 7] + '</span></div><div class="ca-evs">' +
        Array.prototype.map.call(evs, function (ev) {
          return '<button type="button" class="' + ev.className + '" data-n="' + (n++) + '">' + (ev.title || ev.textContent).replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</button>";
        }).join("") + "</div></div>";
    });
    list.innerHTML = html || '<p class="ca-empty">이 달에는 등록된 일정이 없습니다.</p>';
  };
  list.addEventListener("click", function (e) {
    var b = e.target.closest("[data-n]"); if (!b) return;
    var src = cal.querySelectorAll(".cal-body .cal-ev")[+b.dataset.n];
    if (src) src.click();
  });
  new MutationObserver(agenda).observe(cal, { childList: true });
  agenda();
})();

// ---------- 상단 메뉴 (토스 홈 참고): 내리면 위로 숨고, 올리면 반투명 유리로 다시 나타남 ----------
// 맨 위에서는 바탕과 같은 색, 선 없음. 메뉴가 열려 있거나 입력 중(키보드)일 때는 그대로 둠.
(function () {
  var html = document.documentElement;
  if (!document.querySelector(".site-header")) return;
  var lastY = window.scrollY, ticking = false;
  function update() {
    ticking = false;
    var y = window.scrollY;
    if (html.classList.contains("nav-open") || html.classList.contains("composer-open")) { lastY = y; return; }
    var a = document.activeElement;
    if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT")) { lastY = y; return; }
    if (y < 8) html.classList.remove("hdr-hide", "hdr-glass");
    else if (y > lastY + 6 && y > 120) html.classList.add("hdr-hide");
    else if (y < lastY - 6) { html.classList.remove("hdr-hide"); html.classList.add("hdr-glass"); }
    lastY = y;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();

// ----- PC 하위 메뉴: 메뉴에 올리면 상단 바가 하위 메뉴 높이만큼 아래로 펼쳐짐 (토스 방식) -----
(function () {
  var header = document.querySelector(".site-header");
  if (!header || !window.matchMedia) return;
  var mq = window.matchMedia("(min-width: 901px) and (hover: hover)");
  var current = null;
  function close() {
    if (current) current.classList.remove("sub-hover");
    current = null;
    header.classList.remove("sub-open");
    header.style.setProperty("--sub-h", "0px");
  }
  // 토스처럼: 어느 메뉴에 올려도 네 묶음이 한 판에 함께 펼쳐짐 (높이는 가장 긴 묶음에 맞춤)
  function open(sub) {
    var menus = header.querySelectorAll(".gnb-sub-menu");
    if (!sub || !menus.length || !mq.matches) { close(); return; }
    if (current) current.classList.remove("sub-hover");
    current = sub;
    sub.classList.add("sub-hover");
    // 네 묶음을 한 줄의 칸으로: 칸 폭 190 · 사이 24, 오른쪽 끝을 상단 바 오른쪽 끝에 맞춤 (토스 메뉴판)
    var inner = header.querySelector(".header-inner");
    if (inner) {
      var ir = inner.getBoundingClientRect(), cs = getComputedStyle(inner);
      var colW = 190, gap = 24, n = menus.length;
      var right = ir.right - parseFloat(cs.paddingRight || 0);
      var start = Math.max(ir.left + parseFloat(cs.paddingLeft || 0), right - (n * colW + (n - 1) * gap));
      Array.prototype.forEach.call(menus, function (m, i) {
        m.style.left = (start - ir.left + i * (colW + gap)) + "px";
        m.style.width = colW + "px";
      });
    }
    var h = 0;
    Array.prototype.forEach.call(menus, function (m) { h = Math.max(h, m.offsetHeight); });
    header.style.setProperty("--sub-h", (h + 64) + "px");
    header.classList.add("sub-open");
  }
  header.addEventListener("mouseover", function (e) {
    var sub = e.target.closest(".gnb-sub");
    if (sub && sub !== current) open(sub);
    // 하위 메뉴가 없는 맨 위 메뉴·로고·버튼에 올리면 닫힘 (펼친 판 안의 빈 곳은 그대로)
    else if (!sub && current && e.target.closest(".gnb > a, .brand, .gnb-tools, .btn-login, .gnb-member")) close();
  });
  header.addEventListener("mouseleave", close);
  header.addEventListener("focusin", function (e) {
    var sub = e.target.closest(".gnb-sub");
    if (sub) open(sub); else close();
  });
  header.addEventListener("focusout", function () {
    setTimeout(function () { if (!header.contains(document.activeElement)) close(); }, 0);
  });
})();
