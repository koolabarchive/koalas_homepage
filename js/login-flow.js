// 휴대폰 몰입형 로그인 (login.html, 폭 760px 이하)
//
// 화면 전체가 스크롤 없는 로그인 화면이 됩니다.
//  1) 이메일만 먼저 묻고 "다음"
//  2) 비밀번호 칸이 아래에서 올라오고 버튼이 "로그인"으로 바뀜
//  (가입 신청은 이름 → 소속 → 이메일 → 비밀번호 → 완료 다섯 단계, 위에 진행 표시)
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
    T.t = 0; W.t = btn.offsetHeight || 54; P.t = 1;   // 버튼 높이만큼의 원으로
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

  // ---------- 가입 신청: 단계형 (이름 → 소속 → 이메일 → 비밀번호 → 완료) + Step Progress 모션 ----------
  // 초록 줄이 지금 단계까지 스프링으로 차오르고, 끝낸 단계는 체크가 그려지며, 지금 단계는 톡 튀어 오릅니다.
  var sg = (function () {
    if (!signup) return null;
    var q = function (id) { return document.getElementById(id); };
    var sBtn = q("btn-signup"), sMsg = q("signup-msg"), sSub = signup.querySelector(".auth-sub");
    var fName = q("su-name").closest(".field"), fAffil = q("su-affil").closest(".field"), fEtc = q("su-affil-etc-wrap"),
        fRow = q("su-position").closest(".field-row"), fEmail = q("su-email").closest(".field"), fPw = q("su-password").closest(".field");
    if (!sBtn || !fName || !fAffil || !fRow || !fEmail || !fPw) return null;
    var NAMES = ["이름", "소속", "이메일", "비밀번호", "완료"], N = NAMES.length, LAST = N - 2;   // LAST = 마지막 입력 단계
    var SUBS = ["이름을 알려 주세요.", "소속과 과정을 선택해 주세요.", "로그인에 쓸 이메일을 입력해 주세요.", "비밀번호를 정해 주세요.", ""];

    // 진행 표시
    var sp = document.createElement("div");
    sp.className = "sp";
    sp.setAttribute("role", "progressbar"); sp.setAttribute("aria-valuemin", "1"); sp.setAttribute("aria-valuemax", String(N));
    sp.innerHTML = '<div class="sp-track"><span class="sp-bar"></span><div class="sp-dots"></div></div><div class="sp-names"></div>';
    signup.insertBefore(sp, sSub ? sSub.nextSibling : signup.firstChild);
    var bar = sp.querySelector(".sp-bar"), dotsEl = sp.querySelector(".sp-dots"), namesEl = sp.querySelector(".sp-names");
    var steps = NAMES.map(function (name, i) {
      var d = document.createElement("span"); d.className = "sp-dot"; d.style.left = (i / (N - 1) * 100) + "%";
      d.innerHTML = "<b>" + (i + 1) + '</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
      var path = d.querySelector("path"); path.style.strokeDasharray = 22; path.style.strokeDashoffset = 22;
      dotsEl.appendChild(d);
      var nm = document.createElement("span"); nm.textContent = name; nm.style.left = (i / (N - 1) * 100) + "%"; namesEl.appendChild(nm);
      return { d: d, num: d.querySelector("b"), path: path, nm: nm, f: Sp(0, 260, 24), c: Sp(0, 140, 20), p: Sp(1, 500, 14), on: Sp(0, 300, 26) };
    });
    var L = Sp(0, 160, 22), raf2 = 0, last2 = 0;

    // 비밀번호 강도: 막대 네 칸이 하나씩 차오르며 빨강 → 초록, 아래 낱말이 따라 바뀜
    var ps = document.createElement("div");
    ps.className = "ps";
    ps.innerHTML = '<div class="ps-bars"><i><b></b></i><i><b></b></i><i><b></b></i><i><b></b></i></div><div class="ps-foot"><span class="ps-word" id="su-pw-strength" aria-live="polite"></span><span class="ps-rules">8자 이상 · 대소문자 · 숫자 · 기호</span></div>';
    fPw.appendChild(ps);
    q("su-password").setAttribute("aria-describedby", "su-pw-strength");
    var psBars = Array.prototype.map.call(ps.querySelectorAll(".ps-bars b"), function (el) { return { el: el, s: Sp(0, 260, 24) }; });
    var psWord = ps.querySelector(".ps-word"), WD = Sp(1, 300, 24), score = -1;
    var WORDS = ["6자 이상 입력해 주세요", "약해요", "보통이에요", "좋아요", "강해요"];
    function rate(p) {
      if (p.length < 6) return 0;
      var n = 1;
      if (p.length >= 8 && /[a-z]/.test(p) && /[A-Z]/.test(p)) n++;
      if (/\d/.test(p)) n++;
      if (/[^A-Za-z0-9]/.test(p) && p.length >= 10) n++;
      return n;
    }
    function updateStrength() {
      var v = q("su-password").value, n = rate(v);
      if (n === score) return;
      score = n;
      ps.dataset.score = String(n);
      psBars.forEach(function (b, i) { setTimeout(function () { b.s.t = i < score ? 1 : 0; kick2(); }, i * 60); });
      if (!reduce) { WD.x = 0; } WD.t = 1;
      psWord.textContent = WORDS[n];
      kick2();
    }
    q("su-password").addEventListener("input", updateStrength);

    function paint2() {
      psBars.forEach(function (b) { b.el.style.width = (clamp(b.s.x, 0, 1.05) * 100).toFixed(2) + "%"; });
      psWord.style.opacity = clamp(WD.x, 0, 1).toFixed(3);
      psWord.style.transform = "translateY(" + ((1 - clamp(WD.x, 0, 1)) * 6).toFixed(2) + "px)";
      bar.style.width = (clamp(L.x, 0, 1) * 100).toFixed(3) + "%";
      steps.forEach(function (st) {
        var f = clamp(st.f.x, 0, 1), o = clamp(st.on.x, 0, 1);
        st.d.style.background = f > 0.01 ? "color-mix(in srgb, #34d17a " + (f * 100).toFixed(1) + "%, var(--sp-dot))" : o > 0.01 ? "color-mix(in srgb, var(--ink) " + (o * 100).toFixed(1) + "%, var(--sp-dot))" : "";
        st.d.style.color = o > 0.5 ? "var(--bg)" : "";
        st.num.style.opacity = (1 - f).toFixed(3);
        st.path.style.strokeDashoffset = (22 * (1 - clamp(st.c.x, 0, 1))).toFixed(2);
        st.d.style.transform = "scale(" + st.p.x.toFixed(4) + ")";
      });
    }
    function kick2() {
      if (raf2) return;
      last2 = performance.now();
      raf2 = requestAnimationFrame(function loop(now) {
        var dt = Math.min((now - last2) / 1000, 1 / 30); last2 = now;
        var springs = [L, WD]; steps.forEach(function (st) { springs.push(st.f, st.c, st.p, st.on); }); psBars.forEach(function (x) { springs.push(x.s); });
        for (var k = 0; k < 4; k++) springs.forEach(function (x) { stepSp(x, dt / 4); });
        paint2();
        raf2 = springs.some(function (x) { return Math.abs(x.v) > 0.005 || Math.abs(x.x - x.t) > 0.002; }) ? requestAnimationFrame(loop) : 0;
      });
    }

    // 입력칸을 단계별 묶음으로
    var panes = [[fName], [fAffil, fEtc, fRow], [fEmail], [fPw]].map(function (list) {
      var pane = document.createElement("div"); pane.className = "sg-step";
      list[0].parentNode.insertBefore(pane, list[0]);
      list.forEach(function (el) { if (el) pane.appendChild(el); });
      return pane;
    });
    var donePane = document.createElement("div");
    donePane.className = "sg-step sg-done";
    donePane.innerHTML = '<strong>가입 신청이 접수되었어요</strong><p>관리자가 승인하면 로그인할 수 있습니다. 승인 관련 문의는 연구실 이메일로 연락해 주세요.</p>';
    panes[LAST].parentNode.insertBefore(donePane, panes[LAST].nextSibling);
    panes.push(donePane);
    // 이전 · 다음 버튼 줄
    var act = document.createElement("div"); act.className = "sg-act";
    var back = document.createElement("button"); back.type = "button"; back.className = "sg-back"; back.textContent = "이전";
    sBtn.parentNode.insertBefore(act, sBtn);
    act.appendChild(back); act.appendChild(sBtn);
    var submitText = sBtn.textContent;
    var backLink = q("link-back-login");

    var cur = -1, waiting = false;
    function go(i, focus) {
      i = clamp(i, 0, N - 1); if (i === cur) return; cur = i;
      L.t = i / (N - 1);
      steps.forEach(function (st, k) {
        var done = k < i || (i === N - 1 && k === N - 1);
        st.f.t = done ? 1 : 0;
        st.on.t = k === i && !done ? 1 : 0;
        st.nm.classList.toggle("on", k <= i);
        if (done) setTimeout(function () { st.c.t = 1; kick2(); }, 120); else st.c.t = 0;
      });
      if (!reduce) { steps[i].p.x = 0.7; steps[i].p.v = 6; }
      panes.forEach(function (pn, k) { pn.classList.toggle("on", k === i); });
      sp.setAttribute("aria-valuenow", String(i + 1)); sp.setAttribute("aria-valuetext", NAMES[i]);
      if (sSub) sSub.textContent = SUBS[i];
      sBtn.textContent = i === LAST ? submitText : "다음";
      back.style.display = i === 0 || i === N - 1 ? "none" : "";
      sBtn.style.display = i === N - 1 ? "none" : "";
      if (backLink) backLink.classList.toggle("primary", i === N - 1);
      sMsg.textContent = ""; sMsg.className = "form-msg";
      kick2();
      if (focus) { var inp = panes[i].querySelector("input:not([type=hidden])"); if (inp && i !== 1) setTimeout(function () { inp.focus(); }, 60); }
    }
    var err = function (t, el) { sMsg.textContent = t; sMsg.className = "form-msg error"; shake(el); };
    function valid(i) {
      if (i === 0) { if (!q("su-name").value.trim()) { err("이름을 입력해 주세요.", fName); q("su-name").focus(); return false; } }
      if (i === 1) {
        var a = q("su-affil");
        if (!a.value) { err("소속을 선택해 주세요.", fAffil); return false; }
        if (fEtc && fEtc.style.display !== "none" && !q("su-affil-etc").value.trim()) { err("소속을 직접 입력해 주세요.", fEtc); return false; }
        if (!q("su-position").value || !q("su-status").value) { err("직책과 상태를 선택해 주세요.", fRow); return false; }
      }
      if (i === 2) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q("su-email").value.trim())) { err("이메일 주소를 확인해 주세요.", fEmail); q("su-email").focus(); return false; }
      }
      if (i === 3) {
        if (q("su-password").value.length < 6) { err("비밀번호는 6자 이상이어야 합니다.", fPw); q("su-password").focus(); return false; }
      }
      return true;
    }
    signup.addEventListener("click", function (e) {
      if (!e.target.closest("#btn-signup")) return;
      if (waiting) { e.stopPropagation(); e.preventDefault(); return; }
      if (!valid(cur)) { e.stopPropagation(); e.preventDefault(); return; }
      if (cur < LAST) { e.stopPropagation(); e.preventDefault(); go(cur + 1, true); return; }
      waiting = true; sBtn.classList.add("busy");   // 마지막 단계: 실제 가입 처리(auth.js)로 넘김
    }, true);
    signup.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || e.target.tagName !== "INPUT") return;
      e.preventDefault();
      sBtn.click();
    });
    back.addEventListener("click", function () { if (!waiting) go(cur - 1, true); });
    signup.addEventListener("input", function () { if (!waiting && sMsg.classList.contains("error")) { sMsg.textContent = ""; sMsg.className = "form-msg"; } });
    signup.addEventListener("change", function () { if (!waiting && sMsg.classList.contains("error")) { sMsg.textContent = ""; sMsg.className = "form-msg"; } });
    new MutationObserver(function () {
      if (!waiting) return;
      if (sMsg.classList.contains("error")) { waiting = false; sBtn.classList.remove("busy"); shake(sBtn); }
      else if (sMsg.classList.contains("ok") && !/처리 중/.test(sMsg.textContent)) { waiting = false; sBtn.classList.remove("busy"); go(N - 1); }
    }).observe(sMsg, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    updateStrength();
    go(0);
    return { reset: function () { waiting = false; sBtn.classList.remove("busy"); cur = -1; go(0, true); } };
  })();
  var a1 = document.getElementById("link-signup"); if (a1 && sg) a1.addEventListener("click", function () { setTimeout(sg.reset, 0); });
  var a2 = document.getElementById("link-back-login"); if (a2) a2.addEventListener("click", function () { setTimeout(function () { email.focus(); }, 60); });

  // 키보드가 올라오면 버튼이 그 위에 오도록 보이는 높이에 맞춤
  var vv = window.visualViewport;
  // 키보드가 떠 있으면(입력칸에 커서 + 터치 기기, 또는 보이는 높이가 크게 줄었을 때) 화면을 압축:
  // 닫기 줄·링크를 숨기고 제목을 줄여서, 입력칸과 버튼이 키보드 위에 함께 보이게 합니다.
  var coarse = window.matchMedia("(pointer: coarse)").matches;
  var fit = function () {
    var h = vv ? vv.height : window.innerHeight;
    html.style.setProperty("--lf-h", h + "px");
    html.style.setProperty("--lf-top", (vv ? vv.offsetTop : 0) + "px");
    var a = document.activeElement;
    var isField = function (el) { return !!(el && wrap.contains(el) && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")); };
    var shrunk = vv ? window.innerHeight - vv.height > 120 : false;
    // 입력칸에 들어가면 압축, 커서가 로그인 화면 밖으로 완전히 나가면 해제.
    // (버튼을 누르는 순간 화면이 다시 펴져 탭이 빗나가지 않도록, 화면 안에서 옮겨 다니는 동안은 유지)
    if ((isField(a) && coarse) || shrunk) html.classList.add("lf-kb");
    else if (!a || !wrap.contains(a)) html.classList.remove("lf-kb");
  };
  wrap.addEventListener("focusin", fit);
  wrap.addEventListener("focusout", function (e) { if (e.relatedTarget && wrap.contains(e.relatedTarget)) return; setTimeout(fit, 120); });
  if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
  window.addEventListener("resize", fit);
  fit();

  setStep("email");
})();
