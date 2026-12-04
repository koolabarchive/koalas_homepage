// 휴대폰 몰입형 로그인 (login.html, 폭 760px 이하)
//
// 화면 전체가 스크롤 없는 로그인 화면이 됩니다.
//  1) 이메일만 먼저 묻고 "다음"
//  2) 비밀번호 칸이 아래에서 올라오고 버튼이 "로그인"으로 바뀜
//  3) 로그인을 누르면 버튼이 동그랗게 줄며 도는 고리 → 틀리면 흔들리고 원래대로,
//     맞으면 체크 표시와 함께 파란 원이 화면을 채우며 다음 화면으로
// 실제 인증은 js/auth.js가 그대로 맡고, 여기서는 #login-msg의 변화만 지켜봅니다.
(function () {
  var panel = document.getElementById("login-panel"), signup = document.getElementById("signup-panel");
  var btn = document.getElementById("btn-login"), email = document.getElementById("login-email"), pw = document.getElementById("login-password"), msg = document.getElementById("login-msg");
  if (!panel || !btn || !email || !pw || !window.matchMedia("(max-width: 760px)").matches) return;
  var html = document.documentElement, wrap = document.querySelector(".auth-wrap");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  html.classList.add("login-immersive");

  // 위쪽: 닫기(홈으로)
  var top = document.createElement("div");
  top.className = "lf-top";
  top.innerHTML = '<a href="index.html" class="lf-close" aria-label="닫고 홈으로"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a>';
  wrap.insertBefore(top, wrap.firstChild);

  var sub = panel.querySelector(".auth-sub");
  var pwField = pw.closest(".field");
  pwField.classList.add("lf-pw");
  var label = document.createElement("span"); label.className = "lf-label";
  var ring = document.createElement("span"); ring.className = "lf-ring"; ring.setAttribute("aria-hidden", "true");
  ring.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle class="lf-spin" cx="12" cy="12" r="8.5" stroke-dasharray="34 54"/><path class="lf-check" d="M6.500 12.500l3.800 3.800 7.200-8"/></svg>'.replace(/(\d\.\d)00/g, "$1");
  label.textContent = btn.textContent;
  btn.textContent = ""; btn.appendChild(label); btn.appendChild(ring);

  var step = "";
  function setStep(s, focus) {
    if (step === s) return;
    step = s;
    panel.dataset.step = s;
    label.textContent = s === "email" ? "다음" : "로그인";
    if (sub) sub.textContent = s === "email" ? "이메일을 입력해 주세요." : "비밀번호를 입력해 주세요.";
    pw.tabIndex = s === "email" ? -1 : 0;
    if (focus) (s === "email" ? email : pw).focus();
  }
  var say = function (t) { msg.textContent = t; msg.className = "form-msg error"; };
  function next() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { say("이메일 주소를 확인해 주세요."); shake(email.closest(".field")); email.focus(); return; }
    msg.textContent = ""; msg.className = "form-msg";
    setStep("password", true);
  }
  function shake(el) {
    if (!el || reduce) return;
    el.classList.remove("lf-shake"); void el.offsetWidth; el.classList.add("lf-shake");
    if (navigator.vibrate) { try { navigator.vibrate([10, 40, 10]); } catch (_) {} }
  }

  // 이메일 단계에서는 버튼·Enter가 "다음" (인증 코드보다 먼저 가로챔)
  panel.addEventListener("click", function (e) {
    if (!e.target.closest("#btn-login")) return;
    if (btn.classList.contains("lf-loading")) { e.stopPropagation(); e.preventDefault(); return; }
    if (step === "email") { e.stopPropagation(); e.preventDefault(); next(); return; }
    if (!pw.value) { e.stopPropagation(); say("비밀번호를 입력해 주세요."); shake(pwField); pw.focus(); return; }
    btn.classList.add("lf-loading");
  }, true);
  panel.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || e.target !== email) return;
    e.stopPropagation(); e.preventDefault();
    next();
  }, true);
  email.addEventListener("input", function () { if (msg.classList.contains("error")) { msg.textContent = ""; msg.className = "form-msg"; } });
  // 브라우저가 비밀번호까지 채워 주면 바로 2단계
  var auto = function () { if (pw.value && step === "email") setStep("password"); };
  pw.addEventListener("input", auto); pw.addEventListener("change", auto);
  setTimeout(auto, 400); setTimeout(auto, 1200);

  // 결과: 인증 코드가 #login-msg에 쓰는 내용을 지켜봄
  new MutationObserver(function () {
    if (!btn.classList.contains("lf-loading")) return;
    if (msg.classList.contains("error")) {
      btn.classList.remove("lf-loading");
      shake(btn); shake(pwField);
      pw.select && pw.select();
    } else if (msg.classList.contains("ok") && !/로그인 중/.test(msg.textContent)) {
      btn.classList.remove("lf-loading");   // 승인 대기 안내 등
    }
  }).observe(msg, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class"] });

  // 성공: 체크 → 파란 원이 화면을 채움 → 이동
  window.__loginDone = function (url) {
    msg.textContent = ""; msg.className = "form-msg";
    btn.classList.add("lf-loading", "lf-done");
    if (reduce) { location.href = url; return; }
    var r = btn.getBoundingClientRect();
    var burst = document.createElement("div");
    burst.className = "lf-burst";
    burst.style.left = (r.left + r.width / 2) + "px";
    burst.style.top = (r.top + r.height / 2) + "px";
    document.body.appendChild(burst);
    setTimeout(function () { burst.classList.add("go"); }, 420);
    setTimeout(function () { location.href = url; }, 980);
  };

  // 가입 신청은 항목이 많아 일반 스크롤 화면으로
  var sync = function () { html.classList.toggle("lf-signup", signup && signup.style.display !== "none" && signup.style.display !== ""); if (signup && getComputedStyle(signup).display !== "none") html.classList.add("lf-signup"); else html.classList.remove("lf-signup"); };
  ["link-signup", "link-back-login"].forEach(function (id) { var a = document.getElementById(id); if (a) a.addEventListener("click", function () { setTimeout(sync, 0); }); });

  // 키보드가 올라오면 버튼이 그 위에 오도록 보이는 높이에 맞춤
  var vv = window.visualViewport;
  var fit = function () {
    html.style.setProperty("--lf-h", (vv ? vv.height : window.innerHeight) + "px");
    html.style.setProperty("--lf-top", (vv ? vv.offsetTop : 0) + "px");
  };
  if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
  window.addEventListener("resize", fit);
  fit();

  setStep("email");
  sync();
})();
