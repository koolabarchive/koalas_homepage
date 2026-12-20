// 공개 페이지 렌더링: 저장된 사이트 설정을 메뉴와 히어로에 반영
// 모든 공개 페이지에서 content-store.js 다음에 로드합니다.
// firebase-public.js가 서버 설정을 받아온 뒤 window.SiteContent.refresh()를
// 호출하면 새로고침 없이 메뉴가 즉시 갱신됩니다.

(function () {
  if (!window.ContentStore) return;

  // 간단한 HTML 이스케이프 (저장된 문구를 안전하게 출력)
  const esc = (s) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // **텍스트** → <em>, 줄바꿈 → <br>
  const rich = (s) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br />");

  function apply(cfg) {

  // ----- 상단 메뉴 반영 -----
  const gnb = document.querySelector(".gnb");
  if (gnb) {
    // 로그인 후 firebase-public이 로그인 버튼을 "이름 님 ▾" 드롭다운으로
    // 교체해 둔 경우, 다시 그려도 그 드롭다운을 유지합니다.
    const memberWrap = gnb.querySelector(".gnb-member");
    // Netlify 등에서 /research.html 이 /research 로 표시되는 경우 대응.
    // 커스텀 페이지(page.html?p=아이디)는 쿼리까지 포함해 구분합니다.
    const norm = (p) => {
      const [base, q] = p.split("#")[0].split("?");
      const key = (base.replace(/\.html$/, "") || "index");
      const k = key === "page" && q ? key + "?" + q : key;
      // 페이지 안 위치로 가는 링크(예: index.html#faq)는 그 페이지 자체와 구분
      return p.includes("#") ? k + "#" + p.split("#")[1] : k;
    };
    // 묶음 설명 (저장본에 없으면 기본 문구)
    const CAPTIONS = { "소개": "우리를 소개해요", "연구실": "우리를 소개해요", "소식": "새 소식을 전해요", "연구": "무엇을 연구하나요", "문의": "편하게 물어보세요", "함께하기": "함께 성장해요" };
    const current = norm((location.pathname.split("/").pop() || "index.html") + location.search);

    let navItems;
    if (Array.isArray(cfg.nav2) && cfg.nav2.length) {
      // 2단계 메뉴 저장본: 그대로 사용 (visible=false 항목만 제외)
      navItems = cfg.nav2
        .filter((it) => it.visible !== false && it.label && it.href)
        .map((it) => {
          const children = (it.children || []).filter((c) => c.visible !== false && c.label && c.href);
          return children.length ? { ...it, children } : { label: it.label, href: it.href };
        });
    } else {
      // 저장된 2단계 메뉴가 없으면 기존 1단계 메뉴를 현재 구조로 변환:
      // 홈은 브랜드 클릭이 담당하므로 제외, 구성원은 소개 하위로 이동
      const ABOUT_CHILDREN = [
        { label: "연구실 소개", href: "about.html" },
        { label: "지도교수", href: "professor.html" },
        { label: "구성원", href: "members.html" },
      ];
      navItems = [];
      for (const item of cfg.nav) {
        if (item.visible === false || !item.label || !item.href) continue;
        const key = norm(item.href);
        if (key === "index" || key === "members") continue;
        if (key === "about") { navItems.push({ ...item, children: ABOUT_CHILDREN }); continue; }
        navItems.push(item);
      }
    }

    const items = navItems.map((item) => {
      if (item.children) {
        // 하위 메뉴가 있는 항목: 데스크톱은 호버 드롭다운,
        // 모바일 햄버거에서는 항상 펼친 목록 (CSS 처리)
        const childActive = item.children.some((c) => norm(c.href) === current) || norm(item.href) === current;
        const links = item.children.map((c) =>
          `<a href="${esc(c.href)}">${esc(c.label)}</a>`).join("");
        return `<div class="gnb-sub${childActive ? " active-group" : ""}">
          <a href="${esc(item.href)}"${childActive ? ' class="active"' : ""}>${esc(item.label)}<svg class="gnb-caret" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 1.5L6 6l4.5-4.5"/></svg></a>
          <div class="gnb-sub-menu">${(item.caption || CAPTIONS[item.label]) ? `<span class="gnb-cap">${esc(item.caption || CAPTIONS[item.label])}</span>` : ""}${links}</div>
        </div>`;
      }
      const active = norm(item.href) === current ? ' class="active"' : "";
      return `<a href="${esc(item.href)}"${active}>${esc(item.label)}</a>`;
    }).join("");
    const loginActive = current === "login" ? " active" : "";
    gnb.innerHTML =
      items +
      `<a href="login.html" class="btn-login${loginActive}">${esc(cfg.loginLabel)}</a>`;

    if (memberWrap) {
      const lb = gnb.querySelector(".btn-login");
      if (lb) gnb.replaceChild(memberWrap, lb);
    }
  }

  // ----- 연구분야 카드 반영 -----
  const areaCard = (a) => `
    <div class="card">
      ${a.tag ? '<span class="tag">' + esc(a.tag) + "</span>" : ""}
      <h3>${esc(a.title)}</h3>
      <p>${esc(a.desc || "")}</p>
    </div>`;

  const researchGrid = document.getElementById("research-grid");
  if (researchGrid && cfg.research && cfg.research.length) {
    researchGrid.innerHTML = cfg.research.map(areaCard).join("");
  }

  const researchSummary = document.getElementById("research-summary");
  if (researchSummary && cfg.research && cfg.research.length) {
    researchSummary.innerHTML = cfg.research.slice(0, 3).map(areaCard).join("");
  }

  // ----- 히어로 문구 반영 (index.html) -----
  const hero = document.querySelector(".hero-inner");
  if (hero) {
    const eyebrow = hero.querySelector(".eyebrow");
    const h1 = hero.querySelector("h1");
    const p = hero.querySelector("p");
    if (eyebrow) eyebrow.textContent = cfg.hero.eyebrow;
    if (h1 && h1.classList.contains("hero-line")) {
      // 사진 위 핵심 문장: 줄마다 한 덩어리 (hero-toss.js가 한 줄씩 올라오게 함)
      const lines = String(cfg.hero.headline || "").split("\n").map((x) => x.trim()).filter(Boolean);
      if (lines.length) {
        h1.innerHTML = lines.map((l) => `<span aria-hidden="true">${esc(l)}</span>`).join("");
        h1.setAttribute("aria-label", lines.join(" "));
      }
    } else if (h1 && h1.classList.contains("hero-roll")) {
      // 굴러 바뀌는 제목: 단어 목록만 넘기고 그리기는 hero-roll.js가 담당
      if (Array.isArray(cfg.hero.topics) && cfg.hero.topics.length) h1.dataset.topics = JSON.stringify(cfg.hero.topics);
      if (Array.isArray(cfg.hero.traits) && cfg.hero.traits.length) h1.dataset.traits = JSON.stringify(cfg.hero.traits);
    } else if (h1) h1.innerHTML = rich(cfg.hero.title);
    if (p) p.textContent = cfg.hero.desc;
    const programs = hero.querySelector(".hero-programs");
    if (programs && cfg.hero.programs) programs.innerHTML = esc(cfg.hero.programs).replace(/\n/g, "<br />");
  }

  // ----- 홈: 자주 묻는 질문 · 신청 받는 메일 -----
  const faqList = document.getElementById("faq-list");
  if (faqList && Array.isArray(cfg.faq)) {
    faqList.innerHTML = cfg.faq.filter((f) => f && f.q).map((f) => `
      <details class="faq-item">
        <summary><span>${esc(f.q)}</span><i aria-hidden="true"></i></summary>
        <div class="faq-a">${esc(f.a || "").replace(/\n/g, "<br />")}</div>
      </details>`).join("");
  }
  if (cfg.apply) window.__applyCfg = cfg.apply;
  if (Array.isArray(cfg.research)) window.__researchAreas = cfg.research;
  }  // apply(cfg) 끝

  apply(window.ContentStore.load());

  // 서버 설정 동기화 직후 새로고침 없이 다시 그릴 수 있게 공개
  window.SiteContent = { refresh: () => apply(window.ContentStore.load()) };
})();
