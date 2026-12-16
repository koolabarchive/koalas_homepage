// 홈 히어로 (토스 홈 참고)
//
// - 둥근 파란 무대 위에 흰 카드 세 장(최근 연구, 함께하는 사람들, 신청 열림)이 떠 있음
// - 처음 열면: 무대가 살짝 크게(1.08)에서 제자리로, 카드가 아래에서 하나씩 올라오고,
//   제목 줄이 흐림에서 선명해지며 한 줄씩 올라옴 (토스의 단어 등장과 같은 값: 24px·blur)
// - 아래로 내리면 제목은 위로 흩어지며(−40px) 사라지고 무대는 살짝 작아짐
// - 데이터: home-research.js가 "lab:pubs", firebase-public.js가 "lab:people"을 알려 줌
(function () {
  var hero = document.querySelector(".hero .hero-card");
  if (!hero) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var html = document.documentElement;
  var esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };
  var T = window.__t || function (s) { return s; };

  // ---------- 처음 등장 ----------
  if (!reduce) {
    html.classList.add("hero-intro");
    requestAnimationFrame(function () { requestAnimationFrame(function () { html.classList.add("hero-in"); }); });
    setTimeout(function () { html.classList.remove("hero-intro", "hero-in"); html.classList.add("hero-done"); }, 2200);
  } else {
    html.classList.add("hero-done");
  }

  // ---------- 데이터 채우기 ----------
  var paper = hero.querySelector(".hf-paper"), people = hero.querySelector(".hf-people");
  var COVER = { "학위논문": "img/covers/thesis-v2.webp", "포스터": "img/covers/poster-v2.webp", "학회발표": "img/covers/poster-v2.webp" };
  document.addEventListener("lab:pubs", function (e) {
    var list = (e.detail && e.detail.pubs) || [];
    var p = list[0];
    if (!p || !paper) return;
    var img = paper.querySelector(".hf-cover");
    var src = e.detail.coverOf ? e.detail.coverOf(p) : "";
    img.src = src || COVER[p.type] || "img/covers/journal-v2.webp";
    var short = (e.detail.typeShort && e.detail.typeShort[p.type]) || p.type || "연구";
    paper.querySelector(".hf-tag").textContent = [T(short), p.year].filter(Boolean).join(" · ");
    paper.querySelector(".hf-title").textContent = p.title || "";
  });
  document.addEventListener("lab:people", function (e) {
    var d = e.detail || {};
    if (!people || !d.now) return;
    if (d.faces && d.faces.length) people.querySelector(".hf-faces").innerHTML = d.faces.map(function (f) { return "<span>" + f + "</span>"; }).join("");
    people.querySelector(".hf-people-text").innerHTML = (window.__lang === "en")
      ? "<b>" + d.now + "</b> researchers together"
      : "<b>" + esc(d.now) + "명</b>이 함께 연구해요";
  });

  // ---------- 스크롤: 제목은 위로 흩어지고 무대는 살짝 작아짐 ----------
  if (reduce) return;
  var inner = hero.querySelector(".hero-inner"), floatBox = hero.querySelector(".hero-float");
  var raf = 0;
  function onScroll() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var h = hero.offsetHeight || window.innerHeight;
      var k = Math.max(0, Math.min(1, window.scrollY / (h * 0.55)));
      if (k <= 0.001) { inner.style.cssText = ""; floatBox.style.transform = ""; hero.style.transform = ""; return; }
      inner.style.opacity = (1 - k).toFixed(3);
      inner.style.transform = "translateY(" + (-40 * k).toFixed(1) + "px)";
      floatBox.style.transform = "translateY(" + (-24 * k).toFixed(1) + "px)";
      hero.style.transform = "scale(" + (1 - 0.04 * k).toFixed(4) + ")";
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
})();
