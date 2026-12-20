// 홈 화면: 자연스러운 스크롤 (토스 홈 참고)
//
// - 첫 화면(히어로)만 화면 높이에 맞추고, 아래 섹션은 내용만큼 이어서 스크롤
// - 섹션이 화면에 들어오면 내용이 아래에서 차례로 올라옴 (토스 실측: 80px · 흐림 없이)
(function () {
  var html = document.documentElement;
  if (!html.classList.contains("home-flow")) return;
  var header = document.querySelector(".site-header");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 첫 화면 높이 = 보이는 화면 - 상단 바 ----------
  // iOS 툴바가 접혔을 때의 큰 높이(100lvh)와 innerHeight 중 큰 값 (스크롤 중 들썩이지 않게)
  var probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:100vh;height:100lvh;visibility:hidden;pointer-events:none;";
  document.body.appendChild(probe);
  var lastW = 0;
  function measure() {
    if (window.visualViewport && window.visualViewport.scale > 1.01) return;
    // 휴대폰 주소창이 접히며 생기는 높이 변화에는 반응하지 않음 (가로 폭이 바뀔 때만 다시 잼)
    if (lastW && Math.abs(window.innerWidth - lastW) < 2 && html.style.getPropertyValue("--snap-h")) return;
    lastW = window.innerWidth;
    var top = header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0;
    var vh = Math.max(window.innerHeight, probe.offsetHeight || 0);
    html.style.setProperty("--snap-top", top + "px");
    html.style.setProperty("--snap-h", Math.round(vh - top) + "px");
  }
  measure();
  window.addEventListener("resize", measure);

  var sections = function () {
    return Array.prototype.filter.call(document.querySelectorAll(".snap-panel"), function (s) { return getComputedStyle(s).display !== "none"; });
  };
  // (상단 바가 내리면 숨고 올리면 나타나는 동작은 모든 페이지 공통으로 js/main.js에)

  // ---------- 섹션 내용이 아래에서 차례로 올라옴 ----------
  if (reduce || !("IntersectionObserver" in window)) return;
  var items = [];
  sections().slice(1).forEach(function (sec) {
    if (sec.hasAttribute("data-no-reveal")) return;   // 화면이 고정되는 섹션은 자체 등장 효과
    var box = sec.querySelector(".container") || sec;
    Array.prototype.forEach.call(box.children, function (el, i) {
      if (el.matches("script, style, [hidden]")) return;
      el.classList.add("rv");
      el.style.setProperty("--rv-d", Math.min(i, 5) * 0.08 + "s");
      items.push(el);
    });
  });

  // ---------- 섹션 제목: 단어가 하나씩 흐림에서 또렷하게 올라옴 (토스 실측: 24px + blur, 차례로) ----------
  sections().slice(1).forEach(function (sec) {
    var h2 = sec.querySelector(".section-head h2");
    if (!h2 || h2.classList.contains("wr")) return;
    var n = 0;
    Array.prototype.slice.call(h2.childNodes).forEach(function (node) {
      if (node.nodeType !== 3) return;
      var frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
        var w = document.createElement("span");
        w.className = "w";
        w.style.setProperty("--i", n++);
        w.textContent = part;
        frag.appendChild(w);
      });
      h2.replaceChild(frag, node);
    });
    h2.classList.add("wr");
    items.push(h2);
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.01 });
  items.forEach(function (el) { io.observe(el); });
})();
