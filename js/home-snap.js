// 홈 화면: 섹션 한 장씩 넘기기
//
// 히어로 · (최신 소식) · 주요 연구 분야 · 최근 연구 성과 · 공지사항이 각각 한 화면을
// 가득 채우고, 조금만 내려도 다음 섹션으로 딱 맞춰 넘어갑니다 (CSS scroll-snap).
// 새 섹션이 자리 잡으면 내용이 살짝 튕기듯(팅글) 들어옵니다.
(function () {
  var html = document.documentElement;
  if (!html.classList.contains("home-snap")) return;
  var header = document.querySelector(".site-header");

  // 상단 바 높이만큼 비워서 섹션 머리가 가려지지 않게
  // 섹션 높이 = 지금 실제로 보이는 화면 높이 - 상단 바 (iOS 툴바가 접히고 펼쳐져도 꼭 맞게)
  var lastIndex = 0;
  // iOS Safari는 아래 툴바가 내용 위에 떠 있어도 innerHeight를 툴바만큼 짧게 알려 줍니다.
  // 그 값으로 섹션 높이를 잡으면 섹션이 실제 화면보다 짧아져 앞 섹션이 위에 비칩니다.
  // 그래서 툴바가 접혔을 때의 큰 화면 높이(100lvh)와 innerHeight 중 큰 값을 씁니다.
  // (lvh는 스크롤 중 툴바가 움직여도 변하지 않아 섹션 높이가 들썩이지 않습니다)
  var probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:100vh;height:100lvh;visibility:hidden;pointer-events:none;";
  document.body.appendChild(probe);
  function measure() {
    var top = header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0;
    if (window.visualViewport && window.visualViewport.scale > 1.01) return;   // 확대 중에는 그대로
    var vh = Math.max(window.innerHeight, probe.offsetHeight || 0);
    html.style.setProperty("--snap-top", top + "px");
    html.style.setProperty("--snap-h", Math.round(vh - top) + "px");
  }
  measure();
  var reT = 0;
  var resizing = 0;
  function onResize() {
    // 높이가 바뀌면 보고 있던 섹션(lastIndex — 스크롤이 멈출 때마다 기억)에 다시 딱 맞춤
    resizing = Date.now();
    measure();
    clearTimeout(reT);
    reT = setTimeout(function () { reT = 0; var l = stops(); if (l[lastIndex] != null) window.scrollTo({ top: l[lastIndex], behavior: "instant" }); }, 120);
  }
  window.addEventListener("resize", onResize);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", onResize);

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var panels = Array.prototype.slice.call(document.querySelectorAll(".snap-panel"));
  var current = panels[0] || null;

  // ---------- 조금만 내려도(올려도) 한 섹션씩 넘김 ----------
  // 휠·트랙패드: 한 번 굴리면 다음 섹션으로 (굴리는 동안은 잠금)
  // 터치: 손가락을 40px 이상 쓸어 올리면/내리면 다음/이전 섹션으로
  var footer = document.querySelector(".site-footer");
  // 상단 바가 실제로 화면에서 끝나는 위치 (iOS 안전 영역 여백까지 포함)
  var snapTop = function () { return header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0; };
  var stops = function () {
    var list = panels.filter(function (p) { return p.offsetParent !== null || getComputedStyle(p).display !== "none"; })
      .filter(function (p) { return getComputedStyle(p).display !== "none"; })
      .map(function (p) { return Math.round(p.getBoundingClientRect().top + window.scrollY - snapTop()); });
    if (footer && getComputedStyle(footer).display !== "none") list.push(document.documentElement.scrollHeight - window.innerHeight);   // 맨 아래(푸터)
    return list;
  };
  var nearest = function (list) {
    var y = window.scrollY, best = 0, bd = Infinity;
    list.forEach(function (t, i) { var d = Math.abs(t - y); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  var locked = false, lockT = 0;
  // 스크롤이 멈출 때마다 지금 보고 있는 섹션 번호를 기억 (화면 크기가 바뀌는 중에는 제외)
  var scT = 0;
  window.addEventListener("scroll", function () {
    clearTimeout(scT);
    scT = setTimeout(function () {
      if (locked || Date.now() - resizing < 400 || (typeof drag !== "undefined" && drag)) return;
      if (busy()) return;   // 메뉴·시트가 열려 있으면 뒤 화면은 그대로
      var l = stops(), i = nearest(l);
      lastIndex = i;
      // 키보드·링크·찾기 등으로 섹션 사이에 멈췄으면 가장 가까운 섹션에 부드럽게 맞춤
      if (Math.abs(window.scrollY - l[i]) > 2) {
        locked = true; clearTimeout(lockT);
        lockT = setTimeout(function () { locked = false; }, reduce ? 100 : 600);
        window.scrollTo({ top: l[i], behavior: reduce ? "instant" : "smooth" });
      }
    }, 180);
  }, { passive: true });
  function go(dir, fromIndex) {
    var list = stops();
    var i = fromIndex != null ? fromIndex : nearest(list);
    var j = Math.max(0, Math.min(list.length - 1, i + dir));
    if (j === i && Math.abs(list[i] - window.scrollY) < 2) return false;
    locked = true; clearTimeout(lockT);
    lockT = setTimeout(function () { locked = false; }, reduce ? 150 : 750);
    lastIndex = j;
    window.scrollTo({ top: list[j], behavior: reduce ? "instant" : "smooth" });
    // 이동이 끝난 뒤 목표와 다르면(브라우저가 중간에 끊거나 밀어도) 정확히 다시 맞춤
    clearTimeout(go._fix);
    go._fix = setTimeout(function () {
      var l = stops(), t = l[lastIndex];
      if (t != null && Math.abs(window.scrollY - t) > 1) window.scrollTo({ top: t, behavior: "instant" });
    }, reduce ? 60 : 820);
    return true;
  }
  // 안쪽에서 따로 스크롤되는 곳(카드 가로 넘기기, 열린 메뉴·모달)은 건드리지 않음
  var busy = function (t) { return html.classList.contains("nav-open") || document.querySelector(".modal-backdrop.open") || (t && t.closest && t.closest(".gnb, .dock")); };

  // 섹션 안에 따로 스크롤되는 목록(.snap-scroll, 예: 자주 묻는 질문)이 그 방향으로 더 내려갈 수 있으면
  // 섹션 넘기기 대신 목록을 스크롤합니다.
  function innerCanScroll(t, dir) {
    var el = t && t.closest && t.closest(".snap-scroll");
    if (!el || el.scrollHeight <= el.clientHeight + 1) return false;
    return dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0;
  }
  var acc = 0, accT = 0;
  window.addEventListener("wheel", function (e) {
    if (e.ctrlKey || busy(e.target) || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (innerCanScroll(e.target, e.deltaY > 0 ? 1 : -1)) return;   // 목록 안에서 먼저 스크롤
    e.preventDefault();
    if (locked) return;
    acc += e.deltaY; clearTimeout(accT);
    accT = setTimeout(function () { acc = 0; }, 180);
    if (Math.abs(acc) >= 30) { var d = acc > 0 ? 1 : -1; acc = 0; go(d); }
  }, { passive: false });

  // ---------- 터치: 손가락을 따라 내용이 살짝 끌려오고, 아래 점 게이지가 차오름 ----------
  // Atlaskit 스피너를 응용한 고리: 끄는 만큼 호(arc)가 위에서부터 차오르고,
  // 다 차면 호가 늘었다 줄며 빙글 도는 스피너로 바뀌며 톡 튑니다(+ 짧은 진동).
  // 손을 떼면 다음 섹션으로.
  // 다 차기 전에 떼면 제자리로 돌아갑니다.
  var NEED = 96;                       // 이만큼(px) 끌면 넘어감
  var R = 14, C = 2 * Math.PI * R;     // 고리 반지름·둘레
  var gauge = document.createElement("div");
  gauge.className = "snap-gauge";
  gauge.setAttribute("aria-hidden", "true");
  gauge.innerHTML =
    '<svg class="snap-ring" viewBox="0 0 36 36" aria-hidden="true">' +
      '<circle class="snap-ring-track" cx="18" cy="18" r="' + R + '"/>' +
      '<circle class="snap-ring-arc" cx="18" cy="18" r="' + R + '" stroke-dasharray="' + C.toFixed(2) + '" stroke-dashoffset="' + C.toFixed(2) + '"/>' +
    '</svg>' +
    '<svg class="snap-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>';
  document.body.appendChild(gauge);
  var arc = gauge.querySelector(".snap-ring-arc");

  // 아래로 더 있다는 힌트: 첫 섹션에서만(다른 섹션은 내용과 겹침) 하단 가운데에 까딱이는 화살표 (누르면 다음 섹션)
  var hint = document.createElement("button");
  hint.type = "button";
  hint.className = "snap-hint";
  hint.setAttribute("aria-label", window.__lang === "en" ? "Next section" : "다음 섹션으로");
  hint.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  document.body.appendChild(hint);
  hint.addEventListener("click", function () { go(1); });
  var hintRaf = 0;
  function updateHint() {
    hintRaf = 0;
    var l = stops(), i = nearest(l);
    hint.classList.toggle("show", i === 0 && l.length > 1 && !gauge.classList.contains("show"));
  }
  var queueHint = function () { if (!hintRaf) hintRaf = requestAnimationFrame(updateHint); };
  window.addEventListener("scroll", queueHint, { passive: true });
  window.addEventListener("resize", queueHint);
  new MutationObserver(queueHint).observe(gauge, { attributes: true, attributeFilter: ["class"] });
  setTimeout(updateHint, 600);

  var drag = null;
  function setGauge(p, dir) {
    arc.setAttribute("stroke-dashoffset", (C * (1 - p)).toFixed(2));
    gauge.classList.toggle("up", dir < 0);
    gauge.style.setProperty("--p", p.toFixed(3));
  }
  function pullContent(px) {
    if (!drag || !drag.panel) return;
    var inner = drag.panel.querySelector(".container") || drag.panel;
    inner.style.transform = px ? "translateY(" + (-px).toFixed(1) + "px)" : "";
  }
  window.addEventListener("touchstart", function (e) {
    drag = null;
    if (e.touches.length !== 1 || busy(e.target) || locked) return;
    var list = stops(), i = nearest(list);
    drag = { y: e.touches[0].clientY, x: e.touches[0].clientX, axis: null, i: i, n: list.length,
      panel: panels.filter(function (p) { return getComputedStyle(p).display !== "none"; })[i] || null, full: false, dir: 0 };
  }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (!drag) return;
    if (e.touches.length !== 1) { cancel(); return; }
    var dy = drag.y - e.touches[0].clientY, dx = drag.x - e.touches[0].clientX;
    if (!drag.axis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (drag.axis === "x") { drag = null; return; }
      // 목록 안에서 스크롤할 수 있으면 이번 손짓은 목록에 양보
      if (innerCanScroll(e.target, dy > 0 ? 1 : -1)) { drag = null; return; }
    }
    e.preventDefault();                      // 한 섹션씩 넘기기를 직접 처리
    var dir = dy > 0 ? 1 : -1;
    var edge = (dir < 0 && drag.i === 0) || (dir > 0 && drag.i >= drag.n - 1);
    var p = edge ? 0 : Math.min(1, Math.abs(dy) / NEED);
    drag.dir = dir;
    // 손가락보다 덜 따라오는 고무줄 느낌 (끝 섹션에서는 더 뻑뻑하게)
    var pull = (edge ? 0.12 : 0.35) * dy;
    pull = Math.sign(pull) * Math.min(Math.abs(pull), 60);
    pullContent(pull);
    if (!edge) gauge.classList.add("show");
    setGauge(p, dir);
    if (p >= 1 && !drag.full) {
      drag.full = true;
      gauge.classList.remove("full"); void gauge.offsetWidth; gauge.classList.add("full");
      if (navigator.vibrate) { try { navigator.vibrate(10); } catch (_) {} }
    } else if (p < 1 && drag.full) {
      drag.full = false; gauge.classList.remove("full");
    }
  }, { passive: false });
  function cancel() {
    if (drag) {
      var inner = drag.panel && (drag.panel.querySelector(".container") || drag.panel);
      if (inner) { inner.classList.add("snap-return"); pullContent(0); setTimeout(function () { inner.classList.remove("snap-return"); }, 400); }
    }
    gauge.classList.remove("show", "full");
    setTimeout(function () { setGauge(0, 1); }, 200);
    drag = null;
  }
  window.addEventListener("touchend", function () {
    if (!drag || drag.axis !== "y") { drag = null; return; }
    var d = drag;
    if (d.full) {
      var inner = d.panel && (d.panel.querySelector(".container") || d.panel);
      if (inner) inner.style.transform = "";
      gauge.classList.add("go");
      setTimeout(function () { gauge.classList.remove("go"); }, 350);
      drag = null;
      gauge.classList.remove("show", "full");
      setTimeout(function () { setGauge(0, 1); }, 250);
      go(d.dir, d.i);
    } else cancel();
  }, { passive: true });
  window.addEventListener("touchcancel", cancel, { passive: true });

  // 진단: 주소 뒤에 ?snapdebug 를 붙이면 화면 수치를 보여 줌 (iOS에서 어긋남 확인용)
  if (/[?&]snapdebug/.test(location.search)) {
    var dbg = document.createElement("pre");
    dbg.style.cssText = "position:fixed;left:8px;top:50%;z-index:9999;margin:0;padding:8px 10px;border-radius:10px;background:rgba(0,0,0,.78);color:#fff;font:11px/1.45 ui-monospace,monospace;pointer-events:none;white-space:pre";
    document.body.appendChild(dbg);
    var show = function () {
      var vv = window.visualViewport, l = stops(), r = header ? header.getBoundingClientRect() : { top: 0, bottom: 0, height: 0 };
      var cur = panels.filter(function (p) { return getComputedStyle(p).display !== "none"; })[nearest(l)];
      dbg.textContent = "inner " + innerWidth + "x" + innerHeight + "  client " + html.clientHeight +
        "\nvv " + (vv ? Math.round(vv.height) + " top " + Math.round(vv.offsetTop) + " x" + vv.scale.toFixed(2) : "-") +
        "\nlvh " + probe.offsetHeight + "  header " + Math.round(r.top) + "~" + Math.round(r.bottom) + " (h " + Math.round(r.height) + ")" +
        "\nsnap-h " + getComputedStyle(html).getPropertyValue("--snap-h") + "  scrollY " + Math.round(scrollY) +
        "\nstop " + nearest(l) + " = " + l[nearest(l)] + "  panelTop " + (cur ? Math.round(cur.getBoundingClientRect().top) : "-");
    };
    show(); setInterval(show, 300);
  }

  if (!("IntersectionObserver" in window) || reduce) return;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.intersectionRatio < 0.6 || e.target === current) return;
      current = e.target;
      var inner = e.target.querySelector(".container") || e.target;
      inner.classList.remove("snap-tingle");
      void inner.offsetWidth;
      inner.classList.add("snap-tingle");
      if (navigator.vibrate && matchMedia("(pointer: coarse)").matches) { try { navigator.vibrate(6); } catch (_) {} }
    });
  }, { threshold: [0.6] });
  panels.forEach(function (p) { io.observe(p); });
})();
