// 홈 히어로 (토스 홈 참고)
//
// - 둥근 무대에 사진 한 장, 아래쪽에 핵심 문장 한 줄(2–3줄 구절)
// - 처음 열면: 사진이 살짝 크게(1.12)에서 제자리로, 문장은 줄마다 흐림에서 선명해지며 올라옴
//   (토스 실측: 24px · blur, 영상 scale 1.2 → 1)
// - 아래로 내리면 문장은 위로 흩어지며(−40px) 사라지고 무대는 살짝 작아짐
(function () {
  var hero = document.querySelector(".hero .hero-card");
  if (!hero) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var html = document.documentElement;
  var esc = function (s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); };

  // ---------- 처음 등장 ----------
  if (!reduce) {
    html.classList.add("hero-intro");
    requestAnimationFrame(function () { requestAnimationFrame(function () { html.classList.add("hero-in"); }); });
    setTimeout(function () { html.classList.remove("hero-intro", "hero-in"); html.classList.add("hero-done"); }, 2200);
  } else {
    html.classList.add("hero-done");
  }

  // ---------- 스크롤: 제목은 위로 흩어지고 무대는 살짝 작아짐 ----------
  if (reduce) return;
  var inner = hero.querySelector(".hero-inner"), photo = hero.querySelector(".hero-photo");
  var section = hero.closest(".hero") || hero;
  var pc = window.matchMedia("(min-width: 901px)");
  var raf = 0;
  function onScroll() {
    if (raf) return;
    raf = requestAnimationFrame(function () {
      raf = 0;
      var h = hero.offsetHeight || window.innerHeight;
      var k = Math.max(0, Math.min(1, window.scrollY / (h * 0.55)));
      // PC: 무대가 화면 가득 커짐 (토스 첫 스크롤) / 휴대폰: 지금처럼 살짝 작아짐
      var wide = pc.matches;
      section.style.setProperty("--hx", wide ? Math.min(1, window.scrollY / (h * 0.3)).toFixed(3) : "0");
      if (k <= 0.001) { inner.style.cssText = ""; if (photo) photo.style.transform = ""; hero.style.transform = ""; return; }
      inner.style.opacity = (1 - k).toFixed(3);
      inner.style.transform = "translateY(" + (-40 * k).toFixed(1) + "px)";
      if (photo) photo.style.transform = "scale(" + (1 + 0.06 * k).toFixed(4) + ")";
      hero.style.transform = wide ? "" : "scale(" + (1 - 0.04 * k).toFixed(4) + ")";
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
})();
