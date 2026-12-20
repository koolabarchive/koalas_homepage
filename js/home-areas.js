// 홈: 연구 분야 무대 (토스 '자산 관리' 섹션 방식)
//
// PC(901px 이상): 화면이 잠시 고정된 채 스크롤하면 왼쪽 탭이 차례로 바뀜.
//   지금 탭만 진하고 설명이 펼쳐지며, 오른쪽 카드가 그 분야로 부드럽게 바뀜.
//   탭을 누르면 그 탭 자리로 스크롤.
// 휴대폰: 고정 없이 회색 카드가 세로로 쌓임.
// 분야 글은 관리자 '연구 분야'(ContentStore research), 관련 연구는 홈에서 불러온 실적(lab:pubs)에서
// 분야 낱말(keywords)이 들어간 것을 골라 보여 줌.
(function () {
  var root = document.getElementById("areas");
  if (!root || !window.ContentStore) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var areas = (window.ContentStore.load().research || []).filter(function (a) { return a && a.title; });
  if (!areas.length) { root.style.display = "none"; return; }
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pc = window.matchMedia("(min-width: 901px)");

  // 분야마다 진주빛 색 (카드 뒤 은은한 빛)
  var TINTS = ["#c9bfff", "#a9cbff", "#ffd2bf", "#bfe3ff", "#d8c8ff", "#b9d8ff"];

  var tabs = root.querySelector(".ra-tabs"), board = root.querySelector(".ra-board"), list = root.querySelector(".ra-list");
  tabs.innerHTML = areas.map(function (a, i) {
    return '<button type="button" class="ra-tab" role="tab" aria-selected="false" data-i="' + i + '">' +
      '<span class="ra-tab-title">' + esc(a.title) + '</span>' +
      '<span class="ra-tab-desc"><span>' + esc(a.desc || "") + '</span></span></button>';
  }).join("");
  function panel(a, i) {
    return '<div class="ra-card" style="--tint:' + TINTS[i % TINTS.length] + '">' +
      '<span class="ra-chip">' + esc(a.tag || a.label || "") + '</span>' +
      '<strong class="ra-title">' + esc(a.title) + '</strong>' +
      '<p class="ra-desc">' + esc(a.desc || "") + '</p>' +
      '<div class="ra-pubs" data-i="' + i + '"><span class="ra-pubs-head">관련 연구</span><span class="ra-empty">불러오는 중…</span></div>' +
      '</div>';
  }
  board.innerHTML = areas.map(function (a, i) { return '<div class="ra-panel" data-i="' + i + '">' + panel(a, i) + '</div>'; }).join("");
  list.innerHTML = areas.map(function (a, i) { return '<li class="ra-item">' + panel(a, i) + '</li>'; }).join("");
  root.style.setProperty("--ra-n", areas.length);

  // ---------- 관련 연구 (분야 낱말로 고름) ----------
  function fillPubs(pubs) {
    areas.forEach(function (a, i) {
      var keys = (a.keywords || []).map(function (k) { return String(k).toLowerCase(); }).filter(Boolean);
      var hits = (pubs || []).filter(function (p) {
        var t = ((p.title || "") + " " + (p.meta || "") + " " + (p.journal || "")).toLowerCase();
        return keys.some(function (k) { return t.indexOf(k) >= 0; });
      });
      var html = '<span class="ra-pubs-head">관련 연구' + (hits.length ? ' <b>' + hits.length + '편</b>' : "") + '</span>' +
        (hits.length ? hits.slice(0, 3).map(function (p) {
          return '<span class="ra-pub"><em>' + esc(p.year || "") + '</em>' + esc(p.title || "") + '</span>';
        }).join("") : '<span class="ra-empty">곧 소개할게요</span>');
      Array.prototype.forEach.call(root.querySelectorAll('.ra-pubs[data-i="' + i + '"]'), function (el) { el.innerHTML = html; });
    });
  }
  document.addEventListener("lab:pubs", function (e) { fillPubs(e.detail && e.detail.pubs); });
  setTimeout(function () { if (root.querySelector(".ra-empty") && root.querySelector(".ra-empty").textContent === "불러오는 중…") fillPubs([]); }, 8000);

  // ---------- 지금 탭 ----------
  var cur = -1, track = root.querySelector(".ra-track");
  function setActive(i) {
    if (i === cur) return;
    cur = i;
    Array.prototype.forEach.call(tabs.children, function (b, k) { b.classList.toggle("on", k === i); b.setAttribute("aria-selected", String(k === i)); });
    Array.prototype.forEach.call(board.children, function (p, k) { p.classList.toggle("on", k === i); });
  }
  setActive(0);
  var raf = 0;
  function update() {
    raf = 0;
    if (!pc.matches) return;
    var r = track.getBoundingClientRect(), span = track.offsetHeight - window.innerHeight;
    var prog = span > 0 ? Math.min(0.9999, Math.max(0, -r.top / span)) : 0;
    setActive(Math.floor(prog * areas.length));
  }
  window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  window.addEventListener("resize", update);
  update();
  tabs.addEventListener("click", function (e) {
    var b = e.target.closest(".ra-tab"); if (!b) return;
    var i = +b.dataset.i;
    if (!pc.matches) { setActive(i); return; }
    var span = track.offsetHeight - window.innerHeight;
    var y = track.getBoundingClientRect().top + window.scrollY + span * ((i + 0.5) / areas.length);
    window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  });
})();
