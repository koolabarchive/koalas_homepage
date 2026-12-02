// 홈 '여기서 함께하는 연구': 분야 칩 + 실제 연구 실적 카드
//
// - 위: 분야 칩(전체 · CBT · 트라우마 …). 고른 칩 뒤로 고무 알약이 따라감
//   (양 끝이 다른 스프링이라 옮겨 갈 때 늘어났다 줄어듦 — 하단 독과 같은 느낌)
// - 아래: 고른 분야의 실적(논문·발표 …)을 최근 순으로 최대 8장 + 마지막 '면담 신청' 카드
//   · 휴대폰: 카드 덱 — 맨 위 카드를 옆으로 던지면 다음 카드가 올라옴, 덜 던지면 출렁 복귀
//   · 넓은 화면: 카드가 가로로 나란히, 옆으로 넘겨 봄
// - 실적은 제목·서지정보의 낱말로 분야를 자동 분류합니다 (관리자 > 연구분야의 '자동 분류 낱말').
// 데이터는 firebase-public.js가 window.__researchData(실적, 얼굴찾기)로 넘겨 줍니다.
(function () {
  var chipsBox = document.getElementById("rx-chips");
  var stage = document.getElementById("rx-stage");
  if (!chipsBox || !stage) return;
  var countEl = document.getElementById("rx-count");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MAX = 8;
  var esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };

  // ---------- 분야 (저장본에 칩 이름·낱말이 없으면 기본값에서 같은 태그로 채움) ----------
  var defaults = (window.ContentStore && window.ContentStore.DEFAULTS.research) || [];
  var areas = (window.__researchAreas || defaults).map(function (a) {
    var d = defaults.filter(function (x) { return x.tag === a.tag; })[0] || {};
    return {
      tag: a.tag || "", title: a.title || "", desc: a.desc || "",
      label: a.label || d.label || a.tag || a.title,
      keywords: (a.keywords && a.keywords.length ? a.keywords : d.keywords) || [],
    };
  });
  var ALL = { label: "전체", title: "최근 연구 실적", desc: "", keywords: null };
  var tabs = [ALL].concat(areas);

  // 낱말 맞추기: 영문은 단어 시작에서(예: "AI"가 "said" 안에서 걸리지 않게), 한글은 포함
  function matcher(words) {
    var parts = (words || []).map(function (w) {
      var e = String(w).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (!e) return null;
      return /^[A-Za-z]/.test(w) ? "(?:^|[^A-Za-z])" + e : e;
    }).filter(Boolean);
    return parts.length ? new RegExp(parts.join("|"), "i") : null;
  }
  areas.forEach(function (a) { a.re = matcher(a.keywords); });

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
  var TYPE_SHORT = { "학술논문": "논문", "학위논문": "학위논문", "저서": "저서", "학회발표": "학회발표", "포스터": "포스터" };
  function itemsFor(tab) {
    if (!pubs) return null;
    var list = tab.keywords === null ? pubs.slice() : pubs.filter(function (p) { return tab.re && tab.re.test((p.title || "") + " " + (p.meta || "")); });
    return list.slice(0, MAX);
  }
  function pubCard(p) {
    var faces = (faceOf && Array.isArray(p.memberUids) ? p.memberUids.map(faceOf).filter(Boolean) : []);
    var who = faces.length ? esc(faces[0].name) + (faces.length > 1 ? " 외 " + (faces.length - 1) + "명" : "") : "";
    var face = faces.slice(0, 3).map(function (f) { return '<span class="rx-face">' + f.html + "</span>"; }).join("");
    var link = p.link ? '<a class="rx-link" href="' + esc(p.link) + '" target="_blank" rel="noopener">보기 →</a>'
      : '<a class="rx-link" href="publications.html">자세히 →</a>';
    return '<article class="rx-card">' +
      '<div class="rx-top"><span class="rx-type">' + esc(TYPE_SHORT[p.type] || p.type || "성과") + "</span>" + (p.year ? '<span class="rx-year">' + esc(p.year) + "</span>" : "") + "</div>" +
      '<h3 class="rx-title">' + esc(p.title || "") + "</h3>" +
      (p.meta ? '<p class="rx-meta">' + esc(p.meta) + "</p>" : "") +
      '<div class="rx-bottom">' + (face ? '<span class="rx-faces">' + face + "</span>" : "") + (who ? '<span class="rx-who">' + who + "</span>" : "") + link + "</div>" +
      "</article>";
  }
  function areaCard(a) {
    return '<article class="rx-card rx-area">' +
      '<div class="rx-top"><span class="rx-type">' + esc(a.label) + "</span></div>" +
      '<h3 class="rx-title">' + esc(a.title) + "</h3>" +
      '<p class="rx-desc">' + esc(a.desc) + "</p>" +
      '<p class="rx-note">이 분야의 실적은 곧 소개할게요.</p>' +
      "</article>";
  }
  function endCard(tab) {
    var topic = tab.keywords === null ? "" : tab.label;
    return '<article class="rx-card rx-end">' +
      '<span class="rx-end-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12Z"/></svg></span>' +
      '<h3 class="rx-title">' + (topic ? esc(topic) + " 연구가 궁금하다면" : "이런 연구가 궁금하다면") + "</h3>" +
      '<p class="rx-desc">교수님과 진학·연구 방향을 직접 이야기해 보세요.</p>' +
      '<button type="button" class="btn btn-primary rx-apply" data-apply="prof"' + (topic ? ' data-topic="' + esc(topic) + '"' : "") + ">이 주제로 면담 신청</button>" +
      "</article>";
  }

  var deckMode = function () { return window.matchMedia("(max-width: 640px)").matches; };
  var cards = [], top = 0;

  function render(animate) {
    var tab = tabs[active];
    var list = itemsFor(tab);
    if (!list) return;   // 아직 데이터 전(스켈레톤 유지)
    var html = list.map(pubCard);
    if (!list.length) html = tab.keywords === null ? [] : [areaCard(tab)];
    html.push(endCard(tab));
    cards = html;
    top = 0;
    if (countEl) countEl.textContent = list.length ? (tab.keywords === null ? "최근 실적 " : tab.label + " 실적 ") + list.length + "편" : "";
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

  // ----- 휴대폰: 카드 덱 -----
  function renderDeck(animate) {
    stage.innerHTML = '<div class="rx-deck' + (animate && !reduce ? " rx-in" : "") + '"></div><div class="rx-dots" aria-hidden="true"></div>';
    var deck = stage.querySelector(".rx-deck");
    cards.forEach(function (h, i) {
      var w = document.createElement("div");
      w.className = "rx-slot";
      w.innerHTML = h;
      w.dataset.i = i;
      deck.appendChild(w);
    });
    layout();
    wireDeck(deck);
  }
  function layout() {
    var slots = stage.querySelectorAll(".rx-slot");
    var n = slots.length;
    Array.prototype.forEach.call(slots, function (s, i) {
      var d = (i - top + n) % n;   // 0 = 맨 위
      s.style.zIndex = String(n - d);
      s.classList.toggle("rx-topcard", d === 0);
      s.setAttribute("aria-hidden", d === 0 ? "false" : "true");
      s.querySelectorAll("a, button").forEach(function (el) { el.tabIndex = d === 0 ? 0 : -1; });
      if (!s.classList.contains("rx-flying")) {
        s.style.transform = d < 3 ? "translateY(" + d * 12 + "px) scale(" + (1 - d * 0.045) + ")" : "translateY(36px) scale(0.86)";
        s.style.opacity = d < 3 ? String(1 - d * 0.18) : "0";
      }
    });
    var dots = stage.querySelector(".rx-dots");
    if (dots) dots.innerHTML = n > 1 ? Array.prototype.map.call(slots, function (_, i) { return '<i class="' + (i === top ? "on" : "") + '"></i>'; }).join("") + '<span>' + (top + 1) + " / " + n + "</span>" : "";
  }
  function wireDeck(deck) {
    var d = null;
    deck.addEventListener("pointerdown", function (e) {
      var slot = e.target.closest(".rx-slot.rx-topcard");
      if (!slot || e.button > 0 || e.target.closest("a, button")) return;
      d = { slot: slot, x0: e.clientX, y0: e.clientY, x: 0, t0: performance.now(), lastX: e.clientX, lastT: performance.now(), v: 0, live: false, id: e.pointerId };
    });
    deck.addEventListener("pointermove", function (e) {
      if (!d || e.pointerId !== d.id) return;
      var dx = e.clientX - d.x0, dy = e.clientY - d.y0;
      if (!d.live) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) { d = null; return; }   // 세로는 섹션 넘기기에 양보
        d.live = true;
        try { deck.setPointerCapture(e.pointerId); } catch (_) {}
        d.slot.classList.add("rx-dragging");
      }
      var now = performance.now();
      d.v = (e.clientX - d.lastX) / Math.max(1, now - d.lastT); d.lastX = e.clientX; d.lastT = now;
      d.x = dx;
      d.slot.style.transform = "translateX(" + dx + "px) rotate(" + (dx * 0.05).toFixed(2) + "deg)";
    });
    var end = function (e) {
      if (!d || e.pointerId !== d.id) return;
      var g = d; d = null;
      if (!g.live) return;
      g.slot.classList.remove("rx-dragging");
      var thrown = Math.abs(g.x) > 90 || Math.abs(g.v) > 0.55;
      if (thrown) {
        var dir = (Math.abs(g.v) > 0.55 ? Math.sign(g.v) : Math.sign(g.x)) || -1;
        g.slot.classList.add("rx-flying");
        g.slot.style.transform = "translateX(" + dir * (window.innerWidth + 80) + "px) rotate(" + dir * 18 + "deg)";
        g.slot.style.opacity = "0";
        if (navigator.vibrate) { try { navigator.vibrate(6); } catch (_) {} }
        var n = stage.querySelectorAll(".rx-slot").length;
        top = (top + 1) % n;
        layout();
        setTimeout(function () {
          g.slot.classList.remove("rx-flying");
          g.slot.classList.add("rx-reset");
          layout();
          setTimeout(function () { g.slot.classList.remove("rx-reset"); }, 30);
        }, reduce ? 0 : 320);
      } else {
        layout();   // 덜 던지면 제자리로 출렁 (CSS 전환)
      }
    };
    deck.addEventListener("pointerup", end);
    deck.addEventListener("pointercancel", end);
    // 점을 누르면 그 카드로
    stage.addEventListener("click", function (e) {
      var dot = e.target.closest(".rx-dots i");
      if (!dot) return;
      top = Array.prototype.indexOf.call(dot.parentNode.querySelectorAll("i"), dot);
      layout();
    });
  }

  var mq = window.matchMedia("(max-width: 640px)");
  var onMq = function () { if (pubs) render(false); setTimeout(function () { movePill(active, true); }, 30); };
  if (mq.addEventListener) mq.addEventListener("change", onMq); else if (mq.addListener) mq.addListener(onMq);
  window.addEventListener("resize", function () { movePill(active, true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { movePill(active, true); });
  movePill(0, true);

  window.__researchData = function (list, faceFn) {
    pubs = (list || []).slice().sort(function (a, b) { return (parseInt(b.year) || 0) - (parseInt(a.year) || 0); });
    faceOf = faceFn || null;
    render(true);
  };
  // 데이터가 끝내 오지 않으면(연결 실패) 분야 소개 카드로
  setTimeout(function () { if (!pubs) window.__researchData([], null); }, 9000);
})();
