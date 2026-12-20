// 사이트 설정 저장소 (siteConfig)
// 현재: 브라우저 localStorage에 저장 (같은 브라우저에서만 유지되는 데모용)
// Firebase 연동 시: 이 파일의 load/save만 Firestore(siteConfig 문서) 읽기/쓰기로
// 교체하면 나머지 코드는 그대로 동작합니다.

(function () {
  const KEY = "labSiteConfig";

  const DEFAULTS = {
    hero: {
      eyebrow: "Clinical Psychology Lab",
      // 홈 첫 화면 사진 위 핵심 문장 — 줄마다 한 줄씩 (토스 홈처럼 짧은 구절 2–3줄)
      headline: "임상가로의 성장은\nKoo Lab에서",
      // **텍스트** 는 강조색, 줄바꿈은 그대로 반영됩니다.
      title: "마음의 어려움을 과학으로 이해하고,\n**근거 있는 개입**으로 연결합니다",
      desc: "한신대학교 심리학과 구훈정 교수 연구실은 인지행동치료와 트라우마 연구를 기반으로, AI 시대의 심리상담 교육과 실천을 탐구합니다.",
      // 홈 히어로: "[연구 주제] 연구하는 [수식어] 임상가로 성장하는 곳" — 두 자리가 굴러 바뀝니다.
      // 주제에는 조사(을/를)까지 함께 씁니다.
      topics: ["트라우마를", "우울과 불안을", "정서조절을", "인지행동치료를", "AI 상담을"],
      traits: ["따뜻한", "근거 있는", "성찰하는", "단단한", "호기심 많은"],
      programs: "일반대학원 · 정신분석대학원\n석사 · 박사 · 학석사연계과정",
    },
    // 홈 '먼저 이야기 나눠요': 신청서를 쓰면 메일 앱(또는 Gmail)이 받는 사람·제목·본문이 채워진 채 열립니다.
    apply: {
      profEmail: "hoonjungkoo@gmail.com",       // 교수님 면담
      coffeeEmail: "koolab.archive@gmail.com",  // 재학생 커피챗 (연구실 대표 메일)
    },
    // 홈 '자주 묻는 질문'
    faq: [
      { q: "심리학 전공이 아니어도 지원할 수 있나요?", a: "네, 다른 전공자도 지원할 수 있어요. 과정에 따라 선수과목 이수가 필요할 수 있어서, 면담에서 지금까지의 배경을 보고 준비할 것을 함께 정리해 드려요." },
      { q: "일반대학원과 정신분석대학원은 어떻게 다른가요?", a: "두 과정은 수업 구성과 학위 성격이 달라요. 연구자의 길, 임상 실무, 상담 전문성 중 어디에 무게를 둘지에 따라 맞는 과정이 달라지니, 목표를 함께 이야기해 보고 정하는 걸 권해요." },
      { q: "학석사연계과정은 무엇인가요?", a: "학부 재학 중에 대학원 과목을 미리 들어 석사 과정을 더 빨리 마칠 수 있는 과정이에요. 신청 시기와 조건은 학과 안내를 따르고, 면담에서 자세히 알려드려요." },
      { q: "일이나 수련과 병행할 수 있나요?", a: "과정마다 수업 시간과 연구 참여 기대 수준이 달라요. 지금 상황을 말씀해 주시면 현실적으로 가능한 방식을 같이 찾아봐요." },
      { q: "임상심리 수련이나 자격 준비와 연결되나요?", a: "연구실은 임상 현장과 맞닿은 연구를 해요. 수련 기관 연계와 자격 준비 방법은 개인 진로에 따라 달라서 면담에서 안내해 드려요." },
      { q: "장학금이나 연구에 참여할 기회가 있나요?", a: "학교 장학 제도와 함께, 연구실에서 진행 중인 프로젝트에 참여할 기회가 있어요. 진행 중인 프로젝트는 '연구' 메뉴에서 볼 수 있어요." },
      { q: "지원 전에 무엇을 준비하면 좋을까요?", a: "관심 있는 연구 주제 하나와, 그 주제에 끌린 이유를 정리해 오시면 대화가 훨씬 깊어져요. 관련 경험(봉사, 실습, 연구 보조)이 있다면 함께 알려주세요." },
      { q: "면담과 커피챗은 뭐가 다른가요?", a: "면담은 교수님과 진학·연구 방향을 이야기하는 자리이고, 커피챗은 재학생과 연구실 생활·수업·분위기를 편하게 묻는 자리예요." },
    ],
    // 홈은 별도 항목 없이 브랜드(로고·연구실 이름) 클릭이 담당합니다.
    // 소개는 하위 메뉴(연구실·지도교수·구성원)를 가진 드롭다운입니다.
    nav: [
      { label: "소개", href: "about.html", visible: true },
      { label: "연구", href: "research.html", visible: true },
      { label: "성과", href: "publications.html", visible: true },
      { label: "공지", href: "notice.html", visible: true },
      { label: "자료실", href: "archive.html", visible: true },
    ],
    // 2단계 메뉴 (주메뉴 + 하위메뉴). 관리자 메뉴 관리에서 편집합니다.
    // 이 값이 저장돼 있으면 위의 nav(1단계) 대신 이 구조가 그대로 렌더링됩니다.
    nav2: [
      { label: "소개", href: "about.html", caption: "우리를 소개해요", visible: true, children: [
        { label: "연구실 소개", href: "about.html", visible: true },
        { label: "지도교수", href: "professor.html", visible: true },
        { label: "구성원", href: "members.html", visible: true },
        { label: "연구실 사진", href: "gallery.html", visible: true },
      ] },
      { label: "소식", href: "notice.html", caption: "새 소식을 전해요", visible: true, children: [
        { label: "공지사항", href: "notice.html", visible: true },
        { label: "자료실", href: "archive.html", visible: true },
      ] },
      { label: "연구", href: "research.html", caption: "무엇을 연구하나요", visible: true, children: [
        { label: "연구 분야", href: "research.html", visible: true },
        { label: "진행 중인 프로젝트", href: "research.html#projects", visible: true },
        { label: "연구 성과", href: "publications.html", visible: true },
      ] },
      { label: "문의", href: "index.html#contact", caption: "편하게 물어보세요", visible: true, children: [
        { label: "지원 안내", href: "index.html#faq", visible: true },
        { label: "면담·커피챗 신청", href: "index.html#contact", visible: true },
      ] },
    ],
    // 관리자가 만든 커스텀 페이지: page.html?p=<id> 로 열립니다.
    // kind: 'board'(게시판) | 'album'(앨범) / scope: 'public' | 'member'
    pages: [],
    loginLabel: "멤버 로그인",
    research: [
      // label: 홈 분야 칩 이름 · keywords: 실적(제목·서지정보)을 이 분야로 자동 분류할 때 쓰는 낱말
      { tag: "CBT", label: "CBT", title: "인지행동치료와 정서조절", desc: "우울·불안을 중심으로 인지행동적 기제와 정서조절 과정을 연구하고, 치료 프로토콜의 효과성을 검증합니다.",
        keywords: ["인지행동", "CBT", "우울", "불안", "정서조절", "정서 조절", "인지치료", "반추", "걱정", "cognitive", "depress", "anxiety"] },
      { tag: "Trauma", label: "트라우마", title: "트라우마와 스트레스 관련 장애", desc: "PTSD, 복합외상, 급성 스트레스 장애, 적응장애의 심리적 기제를 탐구하고 근거기반 개입을 개발합니다.",
        keywords: ["트라우마", "외상", "PTSD", "스트레스", "적응장애", "재난", "애도", "trauma", "stress"] },
      { tag: "AI & Counseling", label: "AI 상담", title: "AI 기반 상담 시뮬레이션", desc: "LLM 기반 가상내담자 플랫폼을 통해 상담자 훈련의 새로운 모델을 설계하고, AI 활용의 윤리적 쟁점을 함께 연구합니다.",
        keywords: ["AI", "인공지능", "LLM", "챗봇", "가상내담자", "가상 내담자", "시뮬레이션", "GPT", "생성형", "chatbot", "simulat"] },
      { tag: "Ethics", label: "AI 윤리", title: "심리서비스와 AI 윤리", desc: "심리상담·심리평가 장면에서의 AI 활용이 제기하는 윤리적 쟁점을 분석하고 실무 가이드라인을 제안합니다.",
        keywords: ["윤리", "가이드라인", "ethic"] },
      { tag: "Mindfulness", label: "마음챙김", title: "마음챙김 기반 개입", desc: "성인 ADHD 등 다양한 대상에 대한 마음챙김 명상 개입의 효과를 검증하고 접근성 높은 전달 방식을 탐구합니다.",
        keywords: ["마음챙김", "명상", "ADHD", "수용", "mindful"] },
      { tag: "Assessment", label: "심리평가", title: "심리평가와 진단분류", desc: "DSM·ICD 진단체계와 차원적 모형, 네트워크 정신병리학 관점을 아우르며 심리평가 교육의 개선 방안을 연구합니다.",
        keywords: ["진단", "평가", "DSM", "ICD", "네트워크", "척도", "타당화", "측정", "assessment", "diagnos"] },
    ],
  };

  // 저장된 메뉴에 새로 추가된 기본 항목(소개·자료실 등)을 병합
  function mergeNav(savedNav) {
    if (!Array.isArray(savedNav) || !savedNav.length) return structuredClone(DEFAULTS.nav);
    const nav = savedNav.map((x) => ({ ...x }));
    const hrefs = new Set(nav.map((x) => x.href));
    DEFAULTS.nav.forEach((d) => { if (!hrefs.has(d.href)) nav.push({ ...d }); });
    return nav;
  }

  // 저장된 2단계 메뉴에 나중에 추가된 기본 하위 항목을 병합합니다.
  // (관리자가 일부러 지운 항목이 되살아나지 않도록, 새로 도입된 페이지만 나열)
  // 기본 구조에서 그 항목이 속한 주메뉴(href 기준)를 찾아 하위로 넣고,
  // 그 주메뉴가 없으면 맨 뒤에 주메뉴로 추가합니다.
  const NEW_NAV2_HREFS = ["gallery.html"];
  const NAV_VERSION = 3;   // 3: 소개·소식·연구·문의 (메뉴 이름·순서 바뀜)
  // 예전 메뉴 저장본 → 네 묶음(소개·소식·연구·문의)으로 한 번 옮김.
  // 기본 메뉴에 없는 링크(관리자가 만든 페이지 등)는 '소식' 아래에 그대로 남김
  function upgradeNav2(savedNav2) {
    const nav2 = structuredClone(DEFAULTS.nav2);
    const known = new Set();
    nav2.forEach((x) => { known.add(x.href); x.children.forEach((c) => known.add(c.href)); });
    ["index.html", "publications.html", "notice.html", "archive.html", "gallery.html", "about.html", "professor.html", "members.html", "research.html"].forEach((h) => known.add(h));
    const news = nav2.find((x) => x.href === "notice.html");
    (savedNav2 || []).forEach((x) => {
      [x, ...(x.children || [])].forEach((it) => {
        if (!it || !it.href || known.has(it.href)) return;
        known.add(it.href);
        news.children.push({ label: it.label, href: it.href, visible: it.visible !== false });
      });
    });
    return nav2;
  }
  function mergeNav2(savedNav2, version) {
    if ((version || 1) < NAV_VERSION) return upgradeNav2(savedNav2);
    if (!Array.isArray(savedNav2) || !savedNav2.length) return null;
    const nav2 = savedNav2.map((x) => ({ ...x, children: (x.children || []).map((c) => ({ ...c })) }));
    const hrefs = new Set();
    nav2.forEach((x) => { hrefs.add(x.href); x.children.forEach((c) => hrefs.add(c.href)); });
    DEFAULTS.nav2.forEach((d) => {
      d.children.forEach((c) => {
        if (!NEW_NAV2_HREFS.includes(c.href) || hrefs.has(c.href)) return;
        const parent = nav2.find((x) => x.href === d.href);
        if (parent) parent.children.push({ ...c });
        else nav2.push({ ...c, children: [] });
        hrefs.add(c.href);
      });
    });
    return nav2;
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (!saved) return structuredClone(DEFAULTS);
      return {
        hero: { ...DEFAULTS.hero, ...(saved.hero || {}) },
        nav: mergeNav(saved.nav),
        nav2: mergeNav2(saved.nav2, saved.navVersion),
        navVersion: NAV_VERSION,
        pages: Array.isArray(saved.pages) ? saved.pages : [],
        loginLabel: saved.loginLabel || DEFAULTS.loginLabel,
        research: Array.isArray(saved.research) && saved.research.length ? saved.research : structuredClone(DEFAULTS.research),
        apply: { ...DEFAULTS.apply, ...(saved.apply || {}) },
        faq: Array.isArray(saved.faq) && saved.faq.length ? saved.faq : structuredClone(DEFAULTS.faq),
      };
    } catch (e) {
      return structuredClone(DEFAULTS);
    }
  }

  function save(cfg) {
    localStorage.setItem(KEY, JSON.stringify(cfg));
  }

  function reset() {
    localStorage.removeItem(KEY);
  }

  window.ContentStore = { load, save, reset, DEFAULTS, NAV_VERSION };
})();
