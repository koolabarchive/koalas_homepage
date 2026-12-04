// 로그인 ↔ 가입 신청 패널 전환 (UI 전용)
// 실제 인증 로직은 Firebase 연동 단계에서 js/auth.js 에 구현합니다.

(function () {
  const loginPanel = document.getElementById("login-panel");
  const signupPanel = document.getElementById("signup-panel");
  if (!loginPanel || !signupPanel) return;

  document.getElementById("link-signup").addEventListener("click", (e) => {
    e.preventDefault();
    loginPanel.style.display = "none";
    signupPanel.style.display = "block";
  });

  document.getElementById("link-back-login").addEventListener("click", (e) => {
    e.preventDefault();
    signupPanel.style.display = "none";
    loginPanel.style.display = "block";
  });

  // 이메일에서 Enter(키보드의 "다음") → 비밀번호 칸으로
  const email = document.getElementById("login-email"), pw = document.getElementById("login-password");
  if (email && pw) email.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); pw.focus(); } });

  // 비밀번호 보기/숨기기 버튼 (로그인·가입 신청 공통)
  const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6A17.3 17.3 0 0 0 2 12s3.6 7 10 7a10.3 10.3 0 0 0 4.3-.9"/><path d="M9.9 9.900a3 3 0 0 0 4.2 4.2"/></svg>';
  document.querySelectorAll('.auth-card input[type="password"]').forEach((inp) => {
    const wrap = document.createElement("div");
    wrap.className = "pw-wrap";
    inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(inp);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pw-toggle";
    const set = (shown) => {
      inp.type = shown ? "text" : "password";
      btn.innerHTML = shown ? EYE_OFF : EYE;
      btn.setAttribute("aria-label", shown ? "비밀번호 숨기기" : "비밀번호 보기");
      btn.setAttribute("aria-pressed", String(shown));
    };
    set(false);
    btn.addEventListener("click", () => { set(inp.type === "password"); inp.focus(); });
    wrap.appendChild(btn);
  });

  // 패널을 바꾸면 화면 맨 위로
  ["link-signup", "link-back-login"].forEach((id) => document.getElementById(id).addEventListener("click", () => window.scrollTo({ top: 0 })));

  // Firebase 연동 전 임시 안내
  const show = (el, text, type) => {
    el.textContent = text;
    el.className = "form-msg " + type;
  };

  document.getElementById("btn-login").addEventListener("click", () => {
    if (window.__FB_AUTH__) return;
    show(document.getElementById("login-msg"),
      "Firebase 연동 후 로그인 기능이 활성화됩니다.", "error");
  });

  document.getElementById("btn-signup").addEventListener("click", () => {
    if (window.__FB_AUTH__) return;
    show(document.getElementById("signup-msg"),
      "Firebase 연동 후 가입 신청 기능이 활성화됩니다.", "error");
  });
})();
