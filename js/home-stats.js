// 홈: 숫자로 보는 Koo Lab + 굴러가는 낱말 (토스 홈 참고)
//
// 1) 숫자로 보는 Koo Lab (검은 섹션)
//    - 홈에서 불러온 실적(lab:pubs)과 구성원(lab:people)으로 숫자를 채움
//    - 화면에 들어오면 숫자가 0부터 올라가고, 해마다의 실적 막대가 차례로 자람
//      (토스 쇼핑 섹션: height .4s cubic-bezier(.175,.885,.32,1.1), 순서대로)
//    - 실적이 없으면 섹션을 숨긴 채로 둠
// 2) 굴러가는 낱말: <span class="roll" data-words="가,나,다"> 안의 낱말이 2.4초마다 위로 넘어감
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 1) 숫자로 보는 Koo Lab ----------
  var sec = document.getElementById("numbers");
  if (sec) {
    var data = { pubs: null, now: null, alumni: null }, years = [];
    var bars = sec.querySelector(".st-bars"), shown = false, played = false;

    function render() {
      if (!data.pubs) return;
      // 최근 6년 (가장 최근 실적 연도까지)
      var byYear = {};
      data.pubs.forEach(function (p) { var y = parseInt(p.year, 10); if (y > 1990) byYear[y] = (byYear[y] || 0) + 1; });
      var ys = Object.keys(byYear).map(Number);
      if (!ys.length) return;
      var last = Math.max.apply(null, ys), first = last - 5;
      years = [];
      for (var y = first; y <= last; y++) years.push({ y: y, n: byYear[y] || 0 });
      var max = Math.max.apply(null, years.map(function (d) { return d.n; })) || 1;
      bars.innerHTML = years.map(function (d, i) {
        return '<div class="st-bar" role="listitem" style="--h:' + (d.n / max * 100).toFixed(1) + '%;--i:' + i + '" title="' + d.y + '년 ' + d.n + '편" aria-label="' + d.y + '년 ' + d.n + '편">' +
          '<span class="st-val">' + d.n + '</span><i></i><span class="st-year">' + d.y + '</span></div>';
      }).join("");
      if (!shown) { shown = true; sec.hidden = false; observe(); }
      if (played) { setNums(1); sec.classList.add("st-in"); }
    }
    function setNums(k) {
      Array.prototype.forEach.call(sec.querySelectorAll("[data-count]"), function (el) {
        var v = data[el.getAttribute("data-count")];
        if (v == null) { el.closest(".st-num").style.display = "none"; return; }
        el.closest(".st-num").style.display = "";
        var n = el.getAttribute("data-count") === "pubs" ? v.length : v;
        el.textContent = Math.round(n * k).toLocaleString("ko-KR");
      });
    }
    // 화면에 들어오면 숫자 올리기 + 막대 자라기
    function play() {
      if (played) return; played = true;
      sec.classList.add("st-in");
      if (reduce) { setNums(1); return; }
      var t0 = performance.now(), D = 1200;
      (function step(now) {
        var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3);
        setNums(e);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }
    function observe() {
      if (!("IntersectionObserver" in window)) { play(); return; }
      var io = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { play(); io.disconnect(); }
      }, { threshold: 0.35 });
      io.observe(sec);
    }
    document.addEventListener("lab:pubs", function (e) { data.pubs = (e.detail && e.detail.pubs) || []; if (!data.pubs.length) return; render(); if (played) setNums(1); });
    document.addEventListener("lab:people", function (e) {
      var d = e.detail || {}; data.now = d.now; data.alumni = d.alumni || 0;
      if (played) setNums(1);
    });
  }

  // ---------- 2) 굴러가는 낱말 ----------
  Array.prototype.forEach.call(document.querySelectorAll(".roll[data-words]"), function (roll) {
    var words = roll.getAttribute("data-words").split(",").map(function (w) { return w.trim(); }).filter(Boolean);
    if (words.length < 2 || reduce) return;
    var i = 0;
    var fit = function (el) { roll.style.width = el.offsetWidth + "px"; };
    fit(roll.firstElementChild);
    setInterval(function () {
      if (document.hidden) return;
      var old = roll.querySelector(".roll-in:not(.roll-out)");
      i = (i + 1) % words.length;
      var nu = document.createElement("span");
      nu.className = "roll-in roll-enter";
      nu.textContent = words[i];
      roll.appendChild(nu);
      fit(nu);
      requestAnimationFrame(function () { requestAnimationFrame(function () { nu.classList.remove("roll-enter"); }); });
      if (old) { old.classList.add("roll-out"); setTimeout(function () { old.remove(); }, 600); }
    }, 2400);
  });
})();
