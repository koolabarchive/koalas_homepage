// 성과 페이지: 대시보드(요약 숫자 + 연도별 그래프) → 연도별로 묶은 목록 + 분류 필터
//
// firebase-public.js가 공개 성과를 받아 window.__pubsPage(성과목록, 한 줄 그리는 함수)를 부릅니다.
//  - 요약 숫자: 전체 / 학술논문 / 학위논문 / 학회·포스터 발표 (+ 올해 몇 편)
//  - 그래프: 연도별 편수를 종류별로 쌓은 막대 (막대를 누르거나 올리면 그 해 종류별 편수)
//  - 목록: 연도 제목 아래에 그 해 성과를 묶음 (성과마다 연도를 반복하지 않음)
//  - 분류: 필터 버튼을 누르면 선택 목록이 열림 (전체·학술논문·학위논문·저서·학회발표·포스터)
(function () {
  var list = document.getElementById("pub-list");
  if (!list || !document.getElementById("pub-dash")) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var T = function (s) { return s; };   // (예전 번역 기능 자리 — 지금은 한국어 그대로)

  // 종류: 색은 종류에 고정(필터로 줄어도 남은 종류의 색이 바뀌지 않음)
  var TYPES = [
    { key: "학술논문", label: "학술논문", c: 1 },
    { key: "학위논문", label: "학위논문", c: 2 },
    { key: "저서", label: "저서", c: 3 },
    { key: "학회발표", label: "학회발표", c: 4 },
    { key: "포스터", label: "포스터", c: 5 },
  ];
  var pubs = [], itemHtml = null, filter = "all";
  var yearOf = function (p) { return String(p.year || "").trim() || "연도 미상"; };

  // ---------- 요약 숫자 ----------
  function renderTiles() {
    var n = function (k) { return pubs.filter(function (p) { return p.type === k; }).length; };
    var thisYear = String(new Date().getFullYear());
    var recent = pubs.filter(function (p) { return yearOf(p) === thisYear; }).length;
    var years = pubs.map(function (p) { return parseInt(p.year); }).filter(Boolean);
    var span = years.length ? Math.min.apply(null, years) + "–" + Math.max.apply(null, years) : "";
    var tiles = [
      ["전체 성과", pubs.length, span],
      ["학술논문", n("학술논문"), ""],
      ["학위논문", n("학위논문"), ""],
      ["학회 · 포스터 발표", n("학회발표") + n("포스터"), ""],
    ];
    if (n("저서")) tiles.push(["저서", n("저서"), ""]);
    $("pd-tiles").innerHTML = tiles.map(function (t, i) {
      return '<div class="pd-tile' + (i === 0 ? " main" : "") + '"><span class="pd-k">' + esc(T(t[0])) + '</span><span class="pd-v">' + t[1] + '<small>편</small></span>' +
        (i === 0 ? '<span class="pd-s">' + (span ? esc(span) : "") + (recent ? " · 올해 " + recent + "편" : "") + "</span>" : "") + "</div>";
    }).join("");
    $("pub-dash").removeAttribute("aria-busy");
  }

  // ---------- 연도별 쌓은 막대 ----------
  function renderChart() {
    var fig = $("pd-chart"), plot = $("pd-plot"), tip = $("pd-tip");
    var ys = Array.from(new Set(pubs.map(function (p) { return parseInt(p.year); }).filter(Boolean))).sort(function (a, b) { return a - b; });
    if (ys.length < 2) { fig.hidden = true; return; }
    // 가운데 빈 해도 0으로 보여 주고, 너무 길면 최근 10년만
    var from = Math.max(ys[0], ys[ys.length - 1] - 9), years = [];
    for (var y = from; y <= ys[ys.length - 1]; y++) years.push(y);
    var used = TYPES.filter(function (t) { return pubs.some(function (p) { return p.type === t.key; }); });
    var rows = years.map(function (y) {
      var o = { y: y, total: 0, parts: [] };
      used.forEach(function (t) {
        var c = pubs.filter(function (p) { return parseInt(p.year) === y && p.type === t.key; }).length;
        if (c) { o.parts.push({ t: t, n: c }); o.total += c; }
      });
      return o;
    });
    var max = Math.max.apply(null, rows.map(function (r) { return r.total; })) || 1;
    $("pd-legend").innerHTML = used.map(function (t) { return '<span><i class="s' + t.c + '"></i>' + esc(T(t.label)) + "</span>"; }).join("");
    plot.innerHTML = rows.map(function (r, i) {
      var segs = r.parts.map(function (p) { return '<i class="s' + p.t.c + '" style="flex:' + p.n + '"></i>'; }).join("");
      return '<button type="button" class="pd-col" data-i="' + i + '" aria-label="' + r.y + "년 " + r.total + '편">' +
        '<span class="pd-n">' + (r.total || "") + "</span>" +
        '<span class="pd-stack" style="height:' + (r.total / max * 100).toFixed(1) + '%">' + segs + "</span>" +
        '<span class="pd-y">' + (years.length > 6 ? "'" + String(r.y).slice(2) : r.y) + "</span></button>";
    }).join("");
    plot.setAttribute("aria-label", "연도별 성과 편수: " + rows.map(function (r) { return r.y + "년 " + r.total + "편"; }).join(", "));
    fig.hidden = false;
    var show = function (col) {
      var r = rows[+col.dataset.i];
      tip.innerHTML = "<strong>" + r.y + "년 · " + r.total + "편</strong>" + (r.parts.length ? r.parts.map(function (p) { return '<span><i class="s' + p.t.c + '"></i>' + esc(T(p.t.label)) + " <b>" + p.n + "</b></span>"; }).join("") : "<span>성과 없음</span>");
      tip.hidden = false;
      var pr = fig.getBoundingClientRect(), cr = col.getBoundingClientRect();
      var x = cr.left + cr.width / 2 - pr.left;
      tip.style.left = Math.max(70, Math.min(pr.width - 70, x)) + "px";
      plot.querySelectorAll(".pd-col").forEach(function (c) { c.classList.toggle("on", c === col); });
    };
    var hide = function () { tip.hidden = true; plot.querySelectorAll(".pd-col.on").forEach(function (c) { c.classList.remove("on"); }); };
    plot.onpointerover = function (e) { var c = e.target.closest(".pd-col"); if (c) show(c); };
    plot.onfocusin = plot.onpointerover;
    plot.onpointerleave = hide;
    plot.onfocusout = hide;
    plot.onclick = function (e) {
      var c = e.target.closest(".pd-col"); if (!c) return;
      show(c);
      // 막대를 누르면 그 해 묶음으로 이동
      var g = document.getElementById("py-" + rows[+c.dataset.i].y);
      if (g) g.scrollIntoView({ behavior: "smooth", block: "start" });
    };
  }

  // ---------- 연도별 묶음 목록 ----------
  function renderList() {
    var shown = filter === "all" ? pubs : pubs.filter(function (p) { return p.type === filter; });
    var groups = [], by = {};
    shown.forEach(function (p) { var y = yearOf(p); if (!by[y]) { by[y] = []; groups.push(y); } by[y].push(p); });
    groups.sort(function (a, b) { return (parseInt(b) || 0) - (parseInt(a) || 0); });
    list.classList.add("pub-years");
    list.innerHTML = groups.length ? groups.map(function (y) {
      return '<section class="py-group" id="py-' + esc(y) + '"><h3 class="py-head"><span>' + esc(y) + '</span><small>' + by[y].length + "편</small></h3>" +
        '<div class="py-items">' + by[y].map(itemHtml).join("") + "</div></section>";
    }).join("") : '<p class="py-empty">이 분류의 성과가 아직 없습니다.</p>';
    $("pub-count").textContent = shown.length + "편";
  }

  // ---------- 분류 선택 (필터 버튼 → 목록) ----------
  var btn = $("pub-pick-btn"), menu = $("pub-pick-menu");
  function renderMenu() {
    var opts = [{ key: "all", label: "전체", n: pubs.length }].concat(TYPES.map(function (t) {
      return { key: t.key, label: t.label, n: pubs.filter(function (p) { return p.type === t.key; }).length };
    }).filter(function (o) { return o.n; }));
    menu.innerHTML = opts.map(function (o) {
      return '<li role="option" tabindex="0" data-key="' + esc(o.key) + '" aria-selected="' + (o.key === filter) + '"><span>' + esc(T(o.label)) + "</span><small>" + o.n + '</small><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg></li>';
    }).join("");
    var cur = opts.filter(function (o) { return o.key === filter; })[0];
    $("pub-pick-label").textContent = T(cur ? cur.label : "전체");
    btn.classList.toggle("active", filter !== "all");
  }
  function openMenu(v) {
    menu.hidden = !v;
    btn.setAttribute("aria-expanded", String(v));
    if (v) { var s = menu.querySelector('[aria-selected="true"]'); if (s) s.focus(); }
  }
  btn.addEventListener("click", function (e) { e.stopPropagation(); openMenu(menu.hidden); });
  var choose = function (li) { filter = li.dataset.key; renderMenu(); renderList(); openMenu(false); btn.focus(); };
  menu.addEventListener("click", function (e) { var li = e.target.closest("li"); if (li) choose(li); });
  menu.addEventListener("keydown", function (e) {
    var li = e.target.closest("li"); if (!li) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(li); }
    else if (e.key === "ArrowDown" && li.nextElementSibling) { e.preventDefault(); li.nextElementSibling.focus(); }
    else if (e.key === "ArrowUp" && li.previousElementSibling) { e.preventDefault(); li.previousElementSibling.focus(); }
    else if (e.key === "Escape") { openMenu(false); btn.focus(); }
  });
  document.addEventListener("click", function (e) { if (!menu.hidden && !e.target.closest("#pub-pick")) openMenu(false); });

  window.__pubsPage = function (data, rowHtml) {
    pubs = (data || []).slice();
    itemHtml = rowHtml;
    renderTiles(); renderChart(); renderMenu(); renderList();
  };
})();
