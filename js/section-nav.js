// 홈 화면: 왼쪽 섹션 진행 표시 (토스 홈 참고, PC 전용)
//
// - 화면 왼쪽 가운데에 섹션마다 가는 가로선 하나. 지금 보고 있는 섹션의 선만 진하게.
// - 마우스를 올리면 커서에 가까운 선일수록 길어지고(맥 Dock처럼), 오른쪽에 섹션 이름이 따라다님.
// - 누르면 그 섹션으로 이동. 사진 위(첫 화면)에서는 흰 선으로 바뀜.
// 수치는 토스 실측값(_toss-ref/v2/REPORT.md §2): 선 40px × 0.35 = 14px, 12px 간격, 라벨 15px/600.
(function () {
  var html = document.documentElement;
  if (!html.classList.contains("home-flow")) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var all = Array.prototype.slice.call(document.querySelectorAll(".snap-panel[data-nav]"));
  if (all.length < 2) return;

  var nav = document.createElement("nav");
  nav.className = "sec-nav";
  nav.setAttribute("aria-label", "섹션 이동");
  var label = document.createElement("span");
  label.className = "sn-label";
  label.setAttribute("aria-hidden", "true");
  nav.appendChild(label);
  document.body.appendChild(nav);

  var links = [];
  var visible = [];
  // 숨겨진 섹션(예: 공지가 없을 때의 최신 소식)은 빼고 다시 그림
  function build() {
    var now = all.filter(function (s) { return getComputedStyle(s).display !== "none"; });
    if (now.length === visible.length && now.every(function (s, i) { return s === visible[i]; })) return;
    visible = now;
    links.forEach(function (a) { a.remove(); });
    links = visible.map(function (sec) {
      var a = document.createElement("a");
      a.href = "#";
      a.setAttribute("aria-label", sec.getAttribute("data-nav"));
      a.appendChild(document.createElement("i"));
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var top = sec.classList.contains("hero") ? 0 : sec.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top, behavior: reduce ? "auto" : "smooth" });
      });
      a.addEventListener("focus", function () { showLabel(a); });
      a.addEventListener("blur", hideLabel);
      nav.appendChild(a);
      return a;
    });
    update();
  }

  // ---------- 지금 섹션 ----------
  var current = -1, raf = 0;
  function update() {
    raf = 0;
    var line = window.innerHeight * 0.4, idx = 0;
    visible.forEach(function (s, i) { if (s.getBoundingClientRect().top <= line) idx = i; });
    // 맨 아래까지 내렸으면 마지막 섹션
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) idx = visible.length - 1;
    if (idx !== current) {
      current = idx;
      links.forEach(function (a, i) {
        if (i === idx) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
    }
    // 사진 위(첫 화면)에서는 흰 선
    var hero = visible[0] && visible[0].classList.contains("hero") ? visible[0] : null;
    var onPhoto = !!hero && idx === 0 && hero.getBoundingClientRect().bottom > window.innerHeight * 0.55;
    nav.classList.toggle("on-dark", onPhoto);
    // 푸터가 화면 아래쪽에 들어오면 숨김 (푸터 링크와 겹치지 않게)
    var foot = document.querySelector(".site-footer");
    var navBottom = nav.getBoundingClientRect().bottom + 24;
    var onFoot = !!foot && getComputedStyle(foot).display !== "none" && foot.getBoundingClientRect().top < navBottom;
    nav.classList.toggle("sn-hide", onFoot);
  }
  var queue = function () { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);

  // ---------- 마우스: Dock처럼 확대 + 라벨 ----------
  // 토스 실측 배율(가운데 1 → 바깥 0.49)에 맞춘 가우시안, σ ≈ 34px
  var SIGMA = 34, MIN = 0.35;
  function magnify(y) {
    var nearest = null, best = Infinity;
    links.forEach(function (a) {
      var r = a.getBoundingClientRect(), c = r.top + r.height / 2, d = Math.abs(y - c);
      a.style.setProperty("--s", (MIN + (1 - MIN) * Math.exp(-(d * d) / (2 * SIGMA * SIGMA))).toFixed(3));
      if (d < best) { best = d; nearest = a; }
    });
    if (nearest) showLabel(nearest);
  }
  function showLabel(a) {
    var nr = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
    label.textContent = a.getAttribute("aria-label");
    label.style.top = (r.top + r.height / 2 - nr.top) + "px";
    label.classList.add("show");
  }
  function hideLabel() {
    label.classList.remove("show");
  }
  nav.addEventListener("mousemove", function (e) { magnify(e.clientY); });
  nav.addEventListener("mouseleave", function () {
    links.forEach(function (a) { a.style.removeProperty("--s"); });
    hideLabel();
  });

  build();
  // 최신 소식처럼 나중에 보였다 숨는 섹션 반영
  var mo = new MutationObserver(build);
  all.forEach(function (s) { mo.observe(s, { attributes: true, attributeFilter: ["style", "class", "hidden"] }); });
})();
