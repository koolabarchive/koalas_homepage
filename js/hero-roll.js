// 홈 히어로: "[연구 주제] 연구하는 [수식어] 임상가로 성장하는 곳"
//
// Word Roll 모션: 바뀌는 자리의 단어가 글자 하나씩 위로 굴러 나가고, 다음 단어가
// 아래에서 글자 하나씩 굴러 들어옵니다. 단어가 앉은 자리의 너비는 스프링으로 늘었다
// 줄어 뒤따르는 글자가 부드럽게 밀려납니다. 두 자리는 살짝 시차를 두고 바뀝니다.
// 저절로 바뀌고, 제목을 누르면(또는 Enter) 바로 다음으로.
// 단어 목록은 관리자 > 사이트 설정에서 고칩니다 (site-content.js가 data-*로 넘김).
(function () {
  var h1 = document.querySelector(".hero-roll");
  if (!h1) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var read = function (key, fallback) {
    try { var v = JSON.parse(h1.dataset[key] || "null"); if (Array.isArray(v) && v.length) return v; } catch (_) {}
    return fallback;
  };
  var lists = {
    topics: read("topics", ["트라우마를", "우울과 불안을", "정서조절을", "인지행동치료를", "AI 상담을"]),
    traits: read("traits", ["따뜻한", "근거 있는", "성찰하는", "단단한", "호기심 많은"]),
  };
  // English: "We study [trauma] / and grow as [warm] / clinicians" (바뀌는 말이 뒤에 옴 — CSS가 순서를 뒤집음)
  var en = window.__lang === "en";
  if (en) {
    lists = {
      topics: ["trauma", "depression & anxiety", "emotion regulation", "CBT", "AI counseling"],
      traits: ["warm", "evidence-based", "reflective", "grounded", "curious"],
    };
    var leads = h1.querySelectorAll(".roll-lead");
    if (leads[0]) leads[0].textContent = "We study";
    if (leads[1]) leads[1].textContent = "and grow as";
    if (leads[2]) leads[2].textContent = "clinicians";
  }

  // ---------- 스프링 ----------
  var S = function (x, k, c) { return { x: x, v: 0, t: x, k: k, c: c }; };
  var step = function (s, dt) { var a = -s.k * (s.x - s.t) - s.c * s.v; s.v += a * dt; s.x += s.v * dt; };
  var rest = function (s) { return Math.abs(s.v) < 0.002 && Math.abs(s.x - s.t) < 0.002; };

  var timers = [];
  var after = function (sec, fn) { timers.push({ t: sec, fn: fn }); };

  var slots = Array.prototype.map.call(h1.querySelectorAll(".roll-slot"), function (el) {
    return { el: el, key: el.dataset.roll, i: 0, live: [], width: S(0, 320, 30) };
  });

  function make(slot, word) {
    var el = document.createElement("span");
    el.className = "roll-word";
    var letters = Array.from(word).map(function (ch) {
      var l = document.createElement("span");
      l.className = "roll-ch";
      l.textContent = ch;
      el.appendChild(l);
      return { el: l, s: S(1, 420, 26) };   // 1 = 아래, 0 = 제자리, -1 = 위
    });
    slot.el.appendChild(el);
    return { el: el, letters: letters, out: false };
  }

  function show(slot, word, first) {
    slot.live.forEach(function (w) {
      if (w.out) return;
      w.out = true;
      w.letters.forEach(function (l, k) { after(k * 0.022, function () { l.s.t = -1; }); });
      after(1, function () { w.el.remove(); slot.live = slot.live.filter(function (x) { return x !== w; }); });
    });
    var w = make(slot, word);
    w.letters.forEach(function (l, k) {
      if (first) { l.s.x = l.s.t = 0; }
      else after(0.06 + k * 0.028, function () { l.s.t = 0; });
    });
    slot.live.push(w);
    slot.width.t = w.el.offsetWidth;
    if (first) slot.width.x = slot.width.t;
  }

  function label() {
    var a = lists.topics[slots[0] ? slots[0].i : 0], b = lists.traits[slots[1] ? slots[1].i : 0];
    h1.setAttribute("aria-label", en ? "We study " + a + " and grow as " + b + " clinicians" : a + " 연구하는 " + b + " 임상가로 성장하는 곳");
  }

  // 처음: HTML에 미리 써 둔 글자를 지우고 첫 단어로 시작
  slots.forEach(function (slot) { slot.el.innerHTML = ""; show(slot, lists[slot.key][0], true); });
  label();
  h1.classList.add("roll-ready");
  if (reduce) return;   // 움직임 줄이기: 첫 문장 그대로

  var timer = 0;
  function next() {
    slots.forEach(function (slot, n) {
      after(n * 0.14, function () {
        slot.i = (slot.i + 1) % lists[slot.key].length;
        show(slot, lists[slot.key][slot.i]);
        if (n === slots.length - 1) label();
      });
    });
    kick();
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(function () { next(); schedule(); }, 2800); }
  h1.setAttribute("role", "button");
  h1.tabIndex = 0;
  h1.addEventListener("click", function () { next(); schedule(); });
  h1.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); next(); schedule(); } });
  // 화면 밖이거나 탭이 숨겨지면 멈춤
  var visible = true;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? schedule() : clearTimeout(timer); }).observe(h1);
  document.addEventListener("visibilitychange", function () { document.hidden ? clearTimeout(timer) : visible && schedule(); });
  schedule();

  // 웹폰트가 늦게 오면 첫 너비를 다시 잼
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
    slots.forEach(function (slot) { var w = slot.live[slot.live.length - 1]; if (w) { slot.width.t = slot.width.x = w.el.offsetWidth; } });
    paint();
  });
  window.addEventListener("resize", function () {
    slots.forEach(function (slot) { var w = slot.live[slot.live.length - 1]; if (w) slot.width.t = w.el.offsetWidth; });
    kick();
  });

  // ---------- 프레임 루프 (움직일 때만 돎) ----------
  var raf = 0, last = 0;
  function paint() {
    slots.forEach(function (slot) {
      slot.el.style.width = slot.width.x.toFixed(2) + "px";
      slot.live.forEach(function (w) {
        w.letters.forEach(function (l) {
          var y = l.s.x;
          l.el.style.transform = "translateY(" + (y * 105).toFixed(2) + "%)";
          l.el.style.opacity = Math.max(0, Math.min(1, 1 - Math.abs(y) * 0.9)).toFixed(3);
        });
      });
    });
  }
  function kick() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(function loop(now) {
      var dt = Math.min((now - last) / 1000, 1 / 30); last = now;
      for (var i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].fn();
      var sub = 4, busy = timers.length > 0;
      for (var k = 0; k < sub; k++) slots.forEach(function (slot) {
        step(slot.width, dt / sub);
        slot.live.forEach(function (w) { w.letters.forEach(function (l) { step(l.s, dt / sub); }); });
      });
      slots.forEach(function (slot) {
        if (!rest(slot.width)) busy = true;
        slot.live.forEach(function (w) { w.letters.forEach(function (l) { if (!rest(l.s)) busy = true; }); });
      });
      paint();
      raf = busy ? requestAnimationFrame(loop) : 0;
    });
  }
  paint();
})();
