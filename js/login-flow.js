// 휴대폰 몰입형 로그인 (login.html, 폭 760px 이하)
//
// 화면 전체가 스크롤 없는 로그인 화면이 됩니다.
//  1) 이메일만 먼저 묻고 "다음"
//  2) 비밀번호 칸이 아래에서 올라오고 버튼이 "로그인"으로 바뀜
//  3) 로그인을 누르면 글자가 빠지고 버튼이 동그랗게 닫히며 고리가 돎 → 틀리면 원래대로(비밀번호 칸 흔들림),
//     맞으면 초록 알약으로 열리며 체크가 그려지고 "로그인 완료"가 올라온 뒤 다음 화면으로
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
  // 버튼 안: 글자 · 도는 고리 · 완료(체크 + 글자)
  var label = document.createElement("span"); label.className = "lf-label";
  var spin = document.createElement("span"); spin.className = "lf-spin"; spin.setAttribute("aria-hidden", "true");
  var done = document.createElement("span"); done.className = "lf-done"; done.setAttribute("aria-hidden", "true");
  done.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><b>로그인 완료</b>';
  var tick = done.querySelector("path"), TICK = 22;
  tick.style.strokeDasharray = TICK; tick.style.strokeDashoffset = TICK;
  label.textContent = btn.textContent;
  btn.textContent = ""; btn.appendChild(label); btn.appendChild(spin); btn.appendChild(done);

  // ---------- Loading → Success 모션 (스프링) ----------
  // 누르면 글자가 아래로 빠지고 버튼이 동그랗게 닫히며 고리가 돎.
  // 성공하면 초록 알약으로 열리며 체크가 그려지고 글자가 올라옴. 실패하면 원래 폭으로 되돌아옴.
  var Sp = function (x, k, c) { return { x: x, v: 0, t: x, k: k, c: reduce ? 2 * Math.sqrt(k) : c }; };
  var stepSp = function (s, dt) { var a = -s.k * (s.x - s.t) - s.c * s.v; s.v += a * dt; s.x += s.v * dt; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var W = Sp(0, 300, 22), T = Sp(1, 400, 30), P = Sp(0, 300, 28), D = Sp(0, 220, 20), G = Sp(0, 200, 30), K = Sp(0, 120, 20);
  var all = [W, T, P, D, G, K], state = "idle", rot = 0, raf = 0, last = 0, fullW = 0;
  function paint() {
    btn.style.width = state === "idle" && Math.abs(W.x - W.t) < 0.5 && Math.abs(W.v) < 0.5 ? "" : W.x.toFixed(2) + "px";
    var g = clamp(G.x, 0, 1);
    btn.style.background = g > 0.01 ? "color-mix(in srgb, #34d17a " + (g * 100).toFixed(1) + "%, var(--accent-bg))" : "";
    label.style.opacity = clamp(T.x, 0, 1).toFixed(3);
    label.style.transform = "translateY(" + ((1 - T.x) * 14).toFixed(2) + "px)";
    spin.style.opacity = clamp(P.x, 0, 1).toFixed(3);
    spin.style.transform = "rotate(" + (rot % 360).toFixed(1) + "deg) scale(" + (0.6 + 0.4 * clamp(P.x, 0, 1.2)).toFixed(3) + ")";
    done.style.opacity = clamp(D.x, 0, 1).toFixed(3);
    done.style.transform = "translateY(" + ((1 - D.x) * 12).toFixed(2) + "px)";
    tick.style.strokeDashoffset = (TICK * (1 - clamp(K.x, 0, 1))).toFixed(2);
  }
  function kick() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(function loop(now) {
      var dt = Math.min((now - last) / 1000, 1 / 30); last = now;
      rot += dt * 360 * 1.4;
      for (var k = 0; k < 4; k++) all.forEach(function (s) { stepSp(s, dt / 4); });
      paint();
      var busy = state === "load" || all.some(function (s) { return Math.abs(s.v) > 0.01 || Math.abs(s.x - s.t) > 0.01; });
      raf = busy ? requestAnimationFrame(loop) : 0;
    });
  }
  function startLoad() {
    if (state !== "idle") return;
    fullW = btn.getBoundingClientRect().width;
    W.x = W.t = fullW;
    state = "load";
    btn.classList.add("lf-loading");
    T.t = 0; W.t = 54; P.t = 1;
    kick();
  }
  function endLoad() {            // 실패·안내: 원래 버튼으로
    if (state !== "load") return;
    state = "idle";
    btn.classList.remove("lf-loading");
    P.t = 0; W.t = fullW;
    setTimeout(function () { T.t = 1; kick(); }, 120);
    kick();
  }
  function finish() {             // 성공: 초록 알약 + 체크
    if (state === "idle") { fullW = btn.getBoundingClientRect().width; W.x = W.t = fullW; T.t = 0; btn.classList.add("lf-loading"); }
    state = "done";
    P.t = 0; W.t = 178; G.t = 1; D.t = 1;
    setTimeout(function () { K.t = 1; kick(); }, 150);
    kick();
  }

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
    startLoad();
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
    if (state !== "load") return;
    if (msg.classList.contains("error")) {
      endLoad();
      shake(pwField);
      pw.select && pw.select();
    } else if (msg.classList.contains("ok") && !/로그인 중/.test(msg.textContent)) {
      endLoad();   // 승인 대기 안내 등
    }
  }).observe(msg, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class"] });

  // 성공: 초록 알약에 체크가 그려진 뒤 다음 화면으로
  window.__loginDone = function (url) {
    msg.textContent = ""; msg.className = "form-msg";
    if (reduce) { location.href = url; return; }
    finish();
    btn.setAttribute("aria-label", "로그인 완료");
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (_) {} }
    setTimeout(function () { location.href = url; }, 1050);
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
