// 공통 스크립트: 모바일 내비게이션 + 최신 소식 슬라이더 + 성과 필터

// 모바일 메뉴 토글
(function () {
  const toggle = document.querySelector(".nav-toggle");
  const gnb = document.querySelector(".gnb");
  if (!toggle || !gnb) return;

  const header = document.querySelector(".site-header");
  function setOpen(open) {
    // 전체 화면 메뉴가 헤더 바로 아래에서 시작하도록 헤더 아래쪽 위치를 넘깁니다.
    if (open && header) {
      document.documentElement.style.setProperty("--header-bottom", Math.round(header.getBoundingClientRect().bottom) + "px");
    }
    gnb.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    // 모바일 메뉴가 열린 동안 뒤 본문이 함께 스크롤되지 않게 잠급니다.
    document.documentElement.classList.toggle("nav-open", open);
  }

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

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "theme-toggle";
  gnb.appendChild(btn);

  function paint() {
    const cur = resolved();
    const next = cur === "dark" ? "라이트" : "다크";
    btn.innerHTML = ICON[cur];
    btn.setAttribute("aria-label", next + " 모드로 전환");
    btn.setAttribute("title", next + " 모드로 전환");
    btn.dataset.label = next + " 모드";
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
