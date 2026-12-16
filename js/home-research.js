// 홈 '여기서 함께하는 연구': 실적 종류 칩 + 실제 연구 실적 카드
//
// - 위: 종류 칩(전체 · 학술지 · 학위논문 · 출판 · 학회발표 · 포스터). 고른 칩 뒤로 고무 알약이 따라감
//   (양 끝이 다른 스프링이라 옮겨 갈 때 늘어났다 줄어듦 — 하단 독과 같은 느낌)
// - 아래: 고른 종류의 실적을 최근 순으로 최대 8장 + 마지막 '면담 신청' 카드
//   · 휴대폰: 카드 덱 — 맨 위 카드를 옆으로 던지면 다음 카드가 올라옴, 덜 던지면 출렁 복귀
//   · 넓은 화면: 카드가 가로로 나란히, 옆으로 넘겨 봄
// 데이터는 firebase-public.js가 window.__researchData(실적, 얼굴찾기)로 넘겨 줍니다.
(function () {
  var chipsBox = document.getElementById("rx-chips");
  var stage = document.getElementById("rx-stage");
  if (!chipsBox || !stage) return;
  var countEl = document.getElementById("rx-count");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MAX = 8;
  var esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };

  // ---------- 실적 종류 칩 (실적이 없는 종류는 데이터가 오면 숨김) ----------
  var TYPES = [
    { label: "학술지", type: "학술논문" },
    { label: "학위논문", type: "학위논문" },
    { label: "포스터", type: "포스터" },
  ];
  var tabs = TYPES;

  var pubs = null, faceOf = null, active = 0;

  // ---------- 칩 + 고무 알약 ----------
  var pill = chipsBox.querySelector(".rx-pill");
  chipsBox.insertAdjacentHTML("beforeend", tabs.map(function (t, i) {
    return '<button type="button" class="rx-chip" role="tab" aria-selected="' + (i === 0) + '" data-i="' + i + '">' + esc(t.label) + "</button>";
  }).join(""));
  var chips = Array.prototype.slice.call(chipsBox.querySelectorAll(".rx-chip"));
  var S = function (x, k, c) { return { x: x, v: 0, t: x, k: k, c: c }; };
  var L = S(0, 640, 38), R = S(0, 640, 38), raf = 0, last = 0, placed = false;
  function stepAll(dt) {
    [L, R].forEach(function (s) { var a = -s.k * (s.x - s.t) - s.c * s.v; s.v += a * dt; s.x += s.v * dt; });
  }
  function paintPill() {
    var w = Math.max(16, R.x - L.x);
    pill.style.transform = "translateX(" + L.x.toFixed(2) + "px)";
    pill.style.width = w.toFixed(2) + "px";
  }
  function movePill(i, instant) {
    var c = chips[i]; if (!c) return;
    var l = c.offsetLeft, r = l + c.offsetWidth;
    var dir = Math.sign(l - L.x);
    // 움직이는 쪽 끝은 단단하게, 반대쪽 끝은 느슨하게 → 늘어남
    if (dir > 0) { R.k = 640; R.c = 38; L.k = 150; L.c = 16; } else { L.k = 640; L.c = 38; R.k = 150; R.c = 16; }
    L.t = l; R.t = r;
    if (instant || reduce || !placed) { L.x = l; R.x = r; L.v = R.v = 0; placed = true; paintPill(); return; }
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(function loop(now) {
      var dt = Math.min(1 / 30, (now - last) / 1000); last = now;
      for (var k = 0; k < 4; k++) stepAll(dt / 4);
      paintPill();
      var rest = [L, R].every(function (s) { return Math.abs(s.x - s.t) < 0.3 && Math.abs(s.v) < 4; });
      raf = rest ? 0 : requestAnimationFrame(loop);
      if (rest) { L.x = L.t; R.x = R.t; paintPill(); }
    });
  }
  chips.forEach(function (c, i) {
    c.addEventListener("click", function () { select(i); });
  });
  function select(i) {
    if (i === active && pubs) return;
    chips[active].setAttribute("aria-selected", "false");
    active = i;
    chips[i].setAttribute("aria-selected", "true");
    movePill(i);
    // 칩이 줄 밖에 있으면 보이게 옆으로 굴림
    var c = chips[i];
    var box = chipsBox;
    if (c.offsetLeft < box.scrollLeft || c.offsetLeft + c.offsetWidth > box.scrollLeft + box.clientWidth)
      box.scrollTo({ left: c.offsetLeft - 16, behavior: reduce ? "auto" : "smooth" });
    render(true);
  }

  // ---------- 카드 ----------
  // 카드 배지도 칩과 같은 이름으로
  var TYPE_SHORT = { "학술논문": "학술지", "학위논문": "학위논문", "저서": "출판", "학회발표": "학회발표", "포스터": "포스터" };
  function itemsFor(tab) {
    if (!pubs) return null;
    var list = tab.type === null ? pubs.slice() : pubs.filter(function (p) { return p.type === tab.type; });
    return list.slice(0, MAX);
  }
  // 카드 위쪽 그림: 실적의 표지(썸네일)가 있으면 그 그림, 없으면 종류별 대체 그림(img/covers)
  // 그림은 아래로 갈수록 카드 바탕색으로 흐려져 제목과 자연스럽게 이어집니다.
  var FALLBACK = { "학술논문": "img/covers/journal-v2.webp", "학위논문": "img/covers/thesis-v2.webp", "포스터": "img/covers/poster-v2.webp" };
  // CSS 변수로 넘기는 주소는 스타일 파일 기준으로 풀리므로, 페이지 기준 완전한 주소로 바꿔 넘김
  function coverSrc(p) {
    var src = p.thumb || FALLBACK[p.type] || FALLBACK["학술논문"];
    try { return new URL(src, location.href).href; } catch (_) { return src; }
  }
  // 참여 구성원 얼굴은 저자 정보(서지정보)에 이름이 나오는 순서대로
  function byAuthorOrder(faces, meta) {
    var text = String(meta || "");
    return faces.slice().sort(function (a, b) {
      var ia = a.name ? text.indexOf(a.name) : -1, ib = b.name ? text.indexOf(b.name) : -1;
      return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
    });
  }
  function pubCard(p) {
    var faces = (faceOf && Array.isArray(p.memberUids) ? p.memberUids.map(faceOf).filter(Boolean) : []);
    faces = byAuthorOrder(faces, p.meta);
    var who = faces.length ? esc(faces[0].name) + (faces.length > 1 ? " 외 " + (faces.length - 1) + "명" : "") : "";
    var face = faces.slice(0, 3).map(function (f) { return '<span class="rx-face">' + f.html + "</span>"; }).join("");
    var link = p.link ? '<a class="rx-link" href="' + esc(p.link) + '" target="_blank" rel="noopener">보기 →</a>'
      : '<a class="rx-link" href="publications.html">자세히 →</a>';
    var src = coverSrc(p);
    return '<article class="rx-card rx-pub" aria-label="' + esc((TYPE_SHORT[p.type] || "") + " " + (p.year || "") + " " + (p.title || "")) + '">' +
      '<div class="rx-art' + (p.thumb ? " is-thumb" : "") + '" style="--art:url(\'' + esc(src).replace(/'/g, "%27") + '\')">' +
      '<div class="rx-top"><span class="rx-type">' + esc(TYPE_SHORT[p.type] || p.type || "성과") + "</span>" + (p.year ? '<span class="rx-year">' + esc(p.year) + "</span>" : "") + "</div>" +
      "</div>" +
      '<h3 class="rx-title">' + esc(p.title || "") + "</h3>" +
      '<div class="rx-bottom">' + (face ? '<span class="rx-faces">' + face + "</span>" : "") + (who ? '<span class="rx-who">' + who + "</span>" : "") + link + "</div>" +
      "</article>";
  }
  // 마지막 카드: 실적 카드와 같은 구성(위 그림 → 제목 → 버튼)으로 면담 신청을 권함
  function endCard() {
    var art; try { art = new URL("img/covers/talk-v2.webp", location.href).href; } catch (_) { art = "img/covers/talk-v2.webp"; }
    return '<article class="rx-card rx-pub rx-end" aria-label="교수님 면담 신청">' +
      '<div class="rx-art" style="--art:url(\'' + art + '\')"><div class="rx-top"><span class="rx-type">면담</span></div></div>' +
      '<h3 class="rx-title">이런 연구가 궁금하다면</h3>' +
      '<p class="rx-end-desc">교수님과 진학·연구 방향을 직접 이야기해 보세요.</p>' +
      '<div class="rx-bottom"><button type="button" class="btn btn-primary rx-apply" data-apply="prof">교수님 면담 신청 <span aria-hidden="true">→</span></button></div>' +
      "</article>";
  }

  var deckMode = function () { return window.matchMedia("(max-width: 640px)").matches; };
  var cards = [], top = 0;

  function render(animate) {
    var tab = tabs[active];
    var list = itemsFor(tab);
    if (!list) return;   // 아직 데이터 전(스켈레톤 유지)
    var html = list.map(pubCard);
    html.push(endCard());
    cards = html;
    top = 0;
    var total = tab.type === null ? pubs.length : pubs.filter(function (p) { return p.type === tab.type; }).length;
    if (countEl) countEl.textContent = total ? (tab.type === null ? "전체 실적 " : tab.label + " ") + total + "편" + (total > MAX ? " 중 최근 " + MAX + "편" : "") : "";
    if (deckMode()) renderDeck(animate); else renderRow(animate);
  }

  // ----- 넓은 화면: 가로로 나란히 -----
  function renderRow(animate) {
    stage.innerHTML = '<div class="rx-row' + (animate && !reduce ? " rx-in" : "") + '">' + cards.join("") + "</div>" +
      '<button type="button" class="rx-arrow prev" aria-label="이전 실적">‹</button><button type="button" class="rx-arrow next" aria-label="다음 실적">›</button>';
    var row = stage.querySelector(".rx-row");
    var step = function (d) { var c = row.querySelector(".rx-card"); row.scrollBy({ left: d * ((c ? c.offsetWidth : 300) + 16), behavior: reduce ? "auto" : "smooth" }); };
    stage.querySelector(".prev").addEventListener("click", function () { step(-1); });
    stage.querySelector(".next").addEventListener("click", function () { step(1); });
    var upd = function () {
      stage.querySelector(".prev").disabled = row.scrollLeft < 4;
      stage.querySelector(".next").disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 4;
    };
    row.addEventListener("scroll", upd, { passive: true }); upd();
  }

  // ----- 휴대폰: 카드 덱 (Swipe Deck) -----
  // 맨 위 카드는 손가락을 따라오고, 잡은 곳(위/아래)에 따라 반대로 기울어짐.
  // 끄는 만큼 뒤 카드들이 한 단계씩 떠오름. 멀리(110px) 또는 빠르게 던지면 날아가고
  // 덱 맨 뒤로 돌아가 끝없이 순환. 덜 던지면 스프링으로 출렁 복귀.
  // 스프링 값은 참고한 Swipe Deck과 같게 (끌기 900/50 · 복귀 280/16 · 깊이 260/22).
  var D = { drag: [900, 50], back: [280, 16], depth: [260, 22], th: 110 };
  var Sp = function (x, k, c) { return { x: x, v: 0, t: x, k: k, c: c }; };
  var tune = function (s, kc) { s.k = kc[0]; s.c = reduce ? 2 * Math.sqrt(kc[0]) : kc[1]; };
  var stp = function (s, dt) { var a = -s.k * (s.x - s.t) - s.c * s.v; s.v += a * dt; s.x += s.v * dt; };
  var deckCards = [], order = [], deckRaf = 0, deckLast = 0, deckDrag = null, timers = [];

  function renderDeck(animate) {
    stage.innerHTML = '<div class="rx-deck' + (animate && !reduce ? " rx-in" : "") + '"></div><div class="rx-dots" aria-hidden="true"></div>';
    var deck = stage.querySelector(".rx-deck");
    deckCards = cards.map(function (h, i) {
      var el = document.createElement("div");
      el.className = "rx-slot";
      el.innerHTML = h;
      deck.appendChild(el);
      return { el: el, i: i, x: Sp(0, D.drag[0], D.drag[1]), y: Sp(0, D.drag[0], D.drag[1]), d: Sp(animate && !reduce ? i + 1.2 : i, D.depth[0], D.depth[1]), sign: 1, flying: false };
    });
    order = deckCards.slice();
    timers = [];
    deckCards.forEach(function (c) {
      c.el.addEventListener("pointerdown", onDown);
      c.el.addEventListener("pointermove", onMove);
      c.el.addEventListener("pointerup", onUp);
      c.el.addEventListener("pointercancel", onUp);
    });
    paintDots();
    kickDeck();
  }

  function onDown(e) {
    var c = order[0];
    if (!c || e.currentTarget !== c.el || c.flying || e.button > 0 || e.target.closest("a, button")) return;
    var r = c.el.getBoundingClientRect();
    deckDrag = { c: c, id: e.pointerId, sx: e.clientX, sy: e.clientY, x0: e.clientX - c.x.x, y0: e.clientY - c.y.x, lx: e.clientX, ly: e.clientY, lt: performance.now(), vx: 0, vy: 0, live: false };
    c.sign = e.clientY < r.top + r.height / 2 ? 1 : -1;   // 위를 잡으면 한쪽, 아래를 잡으면 반대쪽으로 기울어짐
  }
  function onMove(e) {
    var g = deckDrag;
    if (!g || e.pointerId !== g.id) return;
    if (!g.live) {
      var mx = Math.abs(e.clientX - g.sx), my = Math.abs(e.clientY - g.sy);
      if (mx < 6 && my < 6) return;
      if (my > mx) { deckDrag = null; return; }   // 세로 손짓은 섹션 넘기기에 양보
      g.live = true;
      tune(g.c.x, D.drag); tune(g.c.y, D.drag);
      g.c.el.classList.add("rx-dragging");
      try { g.c.el.setPointerCapture(e.pointerId); } catch (_) {}
    }
    var now = performance.now(), dt = Math.max(1, now - g.lt) / 1000;
    g.vx = g.vx * 0.5 + ((e.clientX - g.lx) / dt) * 0.5;
    g.vy = g.vy * 0.5 + ((e.clientY - g.ly) / dt) * 0.5;
    g.lx = e.clientX; g.ly = e.clientY; g.lt = now;
    g.c.x.t = e.clientX - g.x0;
    g.c.y.t = (e.clientY - g.y0) * 0.6;
    kickDeck();
  }
  function onUp(e) {
    var g = deckDrag;
    if (!g || e.pointerId !== g.id) return;
    deckDrag = null;
    if (!g.live) return;
    var c = g.c, x = c.x.t, vx = g.vx;
    c.el.classList.remove("rx-dragging");
    var dir = Math.abs(x) > D.th ? Math.sign(x) : (Math.abs(vx) > 700 && Math.sign(vx) === Math.sign(x || vx) ? Math.sign(vx) : 0);
    if (dir) fling(dir, vx, g.vy);
    else { tune(c.x, D.back); tune(c.y, D.back); c.x.t = 0; c.y.t = 0; }
    kickDeck();
  }
  function fling(dir, vx, vy) {
    var c = order[0];
    if (!c || c.flying) return;
    // 끄는 동안 떠올랐던 뒤 카드들의 높이를 스프링에 그대로 옮겨, 맨 위 카드가 떠날 때 툭 떨어지지 않게
    var p = Math.max(0, Math.min(1, Math.abs(c.x.x) / (D.th * 1.6)));
    order.forEach(function (o) { if (o !== c) o.d.x = Math.max(0, o.d.x - p); });
    c.flying = true;
    tune(c.x, [70, 17]); tune(c.y, [70, 17]);
    c.x.v = dir * Math.max(Math.abs(vx || 0), 1500);
    c.x.t = dir * Math.max(window.innerWidth / 2 + 360, Math.abs(c.x.x) + 420);
    c.y.t = c.y.x + Math.max(-120, Math.min(120, (vy || 0) * 0.2));
    order = order.slice(1).concat([c]);   // 다음 카드가 바로 맨 위, 던진 카드는 맨 뒤로
    if (navigator.vibrate) { try { navigator.vibrate(6); } catch (_) {} }
    paintDots();
    timers.push({ t: 0.42, fn: function () {
      c.flying = false;
      tune(c.x, D.drag); tune(c.y, D.drag);
      c.x.x = c.x.t = c.x.v = 0; c.y.x = c.y.t = c.y.v = 0;
      c.d.x = order.length + 0.5;   // 맨 뒤 카드보다 더 깊은 곳에서 나타남
    } });
    kickDeck();
  }
  function paintDots() {
    var dots = stage.querySelector(".rx-dots");
    if (!dots || !order.length) return;
    var cur = order[0].i, n = order.length;
    dots.innerHTML = n > 1 ? deckCards.map(function (c) { return '<i class="' + (c.i === cur ? "on" : "") + '"></i>'; }).join("") + "<span>" + (cur + 1) + " / " + n + "</span>" : "";
    deckCards.forEach(function (c) {
      var top = c === order[0];
      c.el.setAttribute("aria-hidden", top ? "false" : "true");
      c.el.querySelectorAll("a, button").forEach(function (el) { el.tabIndex = top ? 0 : -1; });
    });
  }
  function renderCards() {
    var top = order[0];
    var p = top && !top.flying ? Math.max(0, Math.min(1, Math.abs(top.x.x) / (D.th * 1.6))) : 0;
    deckCards.forEach(function (c) {
      var isTop = c === top;
      c.el.classList.toggle("rx-topcard", isTop);
      var depth = Math.max(0, c.d.x - (isTop || c.flying ? 0 : p));
      var dd = Math.min(depth, 3);
      var sc = 1 - dd * 0.055, y = dd * 14;
      var rot = c.x.x * 0.065 * c.sign;
      c.el.style.transform = "translate(" + c.x.x.toFixed(2) + "px," + (c.y.x + y).toFixed(2) + "px) rotate(" + rot.toFixed(2) + "deg) scale(" + sc.toFixed(4) + ")";
      c.el.style.opacity = Math.max(0, Math.min(1, 3.6 - depth)).toFixed(3);
      // 그림자 대신 뒤 카드일수록 한 단계씩 어둡게 — 겹친 카드가 구분됨
      c.el.style.filter = depth > 0.01 ? "brightness(" + (1 - dd * 0.12).toFixed(3) + ")" : "";
      c.el.style.zIndex = String(c.flying ? 50 : 40 - Math.round(c.d.t));
    });
  }
  function kickDeck() {
    if (deckRaf) return;
    deckLast = performance.now();
    deckRaf = requestAnimationFrame(function loop(now) {
      var dt = Math.min(1 / 30, (now - deckLast) / 1000); deckLast = now;
      for (var k = timers.length - 1; k >= 0; k--) if ((timers[k].t -= dt) <= 0) timers.splice(k, 1)[0].fn();
      order.forEach(function (c, i) { c.d.t = i; });
      for (var s = 0; s < 4; s++) deckCards.forEach(function (c) { stp(c.x, dt / 4); stp(c.y, dt / 4); stp(c.d, dt / 4); });
      if (reduce) deckCards.forEach(function (c) { if (!c.flying) { c.x.x = c.x.t; c.y.x = c.y.t; } c.d.x = c.d.t; });
      renderCards();
      var moving = deckDrag || timers.length || deckCards.some(function (c) {
        return Math.abs(c.x.x - c.x.t) > 0.3 || Math.abs(c.x.v) > 2 || Math.abs(c.y.x - c.y.t) > 0.3 || Math.abs(c.d.x - c.d.t) > 0.002 || Math.abs(c.d.v) > 0.01;
      });
      deckRaf = moving ? requestAnimationFrame(loop) : 0;
    });
  }
  // 점을 누르면 그 카드가 맨 위로 (사이 카드들을 차례로 넘김)
  stage.addEventListener("click", function (e) {
    var dot = e.target.closest(".rx-dots i");
    if (!dot || !order.length) return;
    var want = Array.prototype.indexOf.call(dot.parentNode.querySelectorAll("i"), dot);
    var n = 0;
    (function next() { if (order[0].i === want || n++ > order.length) return; fling(-1, 0, 0); setTimeout(next, 90); })();
  });
  stage.addEventListener("keydown", function (e) {
    if (!deckMode() || !order.length) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); fling(-1, 0, 0); }
    if (e.key === "ArrowRight") { e.preventDefault(); fling(1, 0, 0); }
  });

  var mq = window.matchMedia("(max-width: 640px)");
  var onMq = function () { if (pubs) render(false); setTimeout(function () { movePill(active, true); }, 30); };
  if (mq.addEventListener) mq.addEventListener("change", onMq); else if (mq.addListener) mq.addListener(onMq);
  window.addEventListener("resize", function () { movePill(active, true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { movePill(active, true); });
  movePill(0, true);

  window.__researchData = function (list, faceFn) {
    pubs = (list || []).slice().sort(function (a, b) { return (parseInt(b.year) || 0) - (parseInt(a.year) || 0); });
    faceOf = faceFn || null;
    // 실적이 하나도 없는 종류의 칩은 숨기고, 처음엔 실적이 있는 첫 종류를 고름
    chips.forEach(function (c, i) {
      var t = tabs[i].type;
      c.hidden = !pubs.some(function (p) { return p.type === t; });
    });
    if (chips[active].hidden) {
      var first = chips.findIndex(function (c) { return !c.hidden; });
      chips[active].setAttribute("aria-selected", "false");
      active = first < 0 ? 0 : first;
      chips[active].setAttribute("aria-selected", "true");
    }
    movePill(active, true);
    render(true);
    try { document.dispatchEvent(new CustomEvent("lab:pubs", { detail: { pubs: pubs, coverOf: coverSrc, typeShort: TYPE_SHORT } })); } catch (_) {}
  };
  // 데이터가 끝내 오지 않으면(연결 실패) 분야 소개 카드로
  setTimeout(function () { if (!pubs) window.__researchData([], null); }, 9000);
})();
