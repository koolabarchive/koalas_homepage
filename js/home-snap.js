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
  function measure() {
    if (header) html.style.setProperty("--snap-top", header.offsetHeight + "px");
  }
  measure();
  window.addEventListener("resize", measure);

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var panels = Array.prototype.slice.call(document.querySelectorAll(".snap-panel"));
  var current = panels[0] || null;

  // ---------- 조금만 내려도(올려도) 한 섹션씩 넘김 ----------
  // 휠·트랙패드: 한 번 굴리면 다음 섹션으로 (굴리는 동안은 잠금)
  // 터치: 손가락을 40px 이상 쓸어 올리면/내리면 다음/이전 섹션으로
  var footer = document.querySelector(".site-footer");
  var snapTop = function () { return header ? header.offsetHeight : 0; };
  var stops = function () {
    var list = panels.filter(function (p) { return p.offsetParent !== null || getComputedStyle(p).display !== "none"; })
      .filter(function (p) { return getComputedStyle(p).display !== "none"; })
      .map(function (p) { return Math.round(p.getBoundingClientRect().top + window.scrollY - snapTop()); });
    if (footer) list.push(document.documentElement.scrollHeight - window.innerHeight);   // 맨 아래(푸터)
    return list;
  };
  var nearest = function (list) {
    var y = window.scrollY, best = 0, bd = Infinity;
    list.forEach(function (t, i) { var d = Math.abs(t - y); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  var locked = false, lockT = 0;
  function go(dir, fromIndex) {
    var list = stops();
    var i = fromIndex != null ? fromIndex : nearest(list);
    var j = Math.max(0, Math.min(list.length - 1, i + dir));
    if (j === i && Math.abs(list[i] - window.scrollY) < 2) return false;
    locked = true; clearTimeout(lockT);
    lockT = setTimeout(function () { locked = false; }, reduce ? 150 : 750);
    window.scrollTo({ top: list[j], behavior: reduce ? "auto" : "smooth" });
    return true;
  }
  // 안쪽에서 따로 스크롤되는 곳(카드 가로 넘기기, 열린 메뉴·모달)은 건드리지 않음
  var busy = function (t) { return html.classList.contains("nav-open") || document.querySelector(".modal-backdrop.open") || (t && t.closest && t.closest(".grid-3, .news-slider, .gnb, .dock")); };

  var acc = 0, accT = 0;
  window.addEventListener("wheel", function (e) {
    if (e.ctrlKey || busy(e.target) || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (locked) return;
    acc += e.deltaY; clearTimeout(accT);
    accT = setTimeout(function () { acc = 0; }, 180);
    if (Math.abs(acc) >= 30) { var d = acc > 0 ? 1 : -1; acc = 0; go(d); }
  }, { passive: false });

  var ty = null, tx = 0, tStart = 0;
  window.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1 || busy(e.target)) { ty = null; return; }
    ty = e.touches[0].clientY; tx = e.touches[0].clientX;
    tStart = nearest(stops());
  }, { passive: true });
  window.addEventListener("touchend", function (e) {
    if (ty == null) return;
    var t = e.changedTouches[0], dy = ty - t.clientY, dx = tx - t.clientX;
    ty = null;
    if (Math.abs(dy) < 40 || Math.abs(dx) > Math.abs(dy)) return;
    go(dy > 0 ? 1 : -1, tStart);
  }, { passive: true });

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
