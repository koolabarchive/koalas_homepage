// 모바일 하단 독 (Firebase 의존 없는 화면 부분 — 테스트 가능)
//
// 로그인 전 : 오른쪽 아래에 떠 있는 원형 로그인 버튼
// 로그인 후 : 원형 버튼이 프로필 사진으로 바뀌고, 누르면 살짝 흔들리며(팅글)
//             홈 · 마이페이지 · 스터디 · 메시지 (· 관리자) 하단 바로 펼쳐짐
// 펼침 상태는 기기에 기억해 페이지를 옮겨도 유지됩니다.
// 표시는 좁은 화면(≤640px)에서만 — CSS가 넓은 화면에서는 숨깁니다.

const IC = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  home: IC('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>'),
  me: IC('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  study: IC('<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5Z"/><path d="M12 6v13.5"/>'),
  msg: IC('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12Z"/>'),
  admin: IC('<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8 7.5 9.5 4.3-1.5 7.5-4.9 7.5-9.5V6Z"/><path d="m9 12 2 2 4-4"/>'),
  login: IC('<path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/>'),
};

const KEY = "dockOpen";
const store = {
  get() { try { return localStorage.getItem(KEY) === "1"; } catch (_) { return false; } },
  set(v) { try { localStorage.setItem(KEY, v ? "1" : "0"); } catch (_) {} },
};
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const here = () => (location.pathname.split("/").pop() || "index.html");

export function mountDock() {
  if (document.querySelector(".dock")) return document.querySelector(".dock")._api;
  const root = document.createElement("div");
  root.className = "dock";
  root.dataset.auth = "guest";
  root.dataset.state = "collapsed";
  document.body.appendChild(root);
  document.documentElement.classList.add("has-dock");

  let user = null;      // { name, role, photoHtml }
  let badge = 0;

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
      ["dashboard.html", "마이페이지", ICONS.me],
      ["study.html", "스터디", ICONS.study],
      ["messages.html", "메시지", ICONS.msg],
    ];
    if (user.role === "admin") items.push(["admin.html", "관리자", ICONS.admin]);
    const cur = here();
    const open = root.dataset.state === "expanded";
    root.innerHTML = `
      <nav class="dock-bar" aria-label="멤버 메뉴" style="--n:${items.length}" ${open ? "" : 'aria-hidden="true"'}>
        ${items.map(([href, label, icon], i) => `
          <a class="dock-item${cur === href ? " active" : ""}" href="${href}" style="--i:${i}" ${open ? "" : 'tabindex="-1"'}
             ${cur === href ? 'aria-current="page"' : ""}>
            <span class="dock-ic">${icon}${href === "messages.html" && badge ? `<span class="dock-badge">${badge > 99 ? "99+" : badge}</span>` : ""}</span>
            <span class="dock-label">${label}</span>
          </a>`).join("")}
      </nav>
      <button type="button" class="dock-fab dock-me" aria-expanded="${open}"
        aria-label="${esc(user.name || "내")} 메뉴 ${open ? "접기" : "펼치기"}">
        ${user.photoHtml}
        ${badge ? `<span class="dock-dot" aria-hidden="true"${open ? " hidden" : ""}></span>` : ""}
      </button>`;
    root.querySelector(".dock-me").addEventListener("click", () => toggle());
  }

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
    toggle._t = setTimeout(() => applyState(open), open ? 90 : 0);
  }

  // 입력란에 포커스가 가면(키보드가 올라오면) 독을 잠시 숨김
  document.addEventListener("focusin", (e) => {
    if (e.target.matches && e.target.matches("input, textarea, select, [contenteditable]")) root.classList.add("kb");
  });
  document.addEventListener("focusout", () => root.classList.remove("kb"));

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
    el: root,
  };
  root._api = api;
  render();
  return api;
}
