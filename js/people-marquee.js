// 홈 '함께 성장하는 사람들': 얼굴 띠 두 줄이 각자 다른 속도로 왼쪽으로 천천히 흘러갑니다.
//
// 한 줄의 얼굴들을 화면 너비보다 길어질 때까지 반복해 한 묶음을 만들고, 그 묶음을 한 번 더
// 이어 붙인 뒤 정확히 한 묶음 길이만큼 왼쪽으로 옮기는 애니메이션을 되풀이합니다.
// 끝과 처음이 똑같이 생겨 이음매 없이 끝없이 이어집니다.
// 마우스를 올리거나 손가락으로 누르고 있으면 잠시 멈추고, 움직임 줄이기 설정이면 멈춰 있습니다.
// firebase-public.js가 얼굴을 그린 뒤 window.__peopleMarquee(상자)를 부릅니다.
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function build(box) {
    box.querySelectorAll(".pm-row").forEach(function (row) {
      var track = row.querySelector(".pm-track");
      if (!track) return;
      if (!row._orig) row._orig = Array.prototype.slice.call(track.children).map(function (n) { return n.cloneNode(true); });
      var orig = row._orig;
      if (!orig.length) return;
      track.innerHTML = "";
      track.style.animation = "none";
      // 한 묶음: 화면 너비 이상이 될 때까지 반복
      var setNodes = [];
      var guard = 0;
      do {
        orig.forEach(function (n) { var c = n.cloneNode(true); track.appendChild(c); setNodes.push(c); });
        guard++;
      } while (track.scrollWidth < row.clientWidth + 40 && guard < 30);
      var gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
      var setWidth = track.scrollWidth + gap;
      // 같은 묶음을 한 번 더 이어 붙임 (화면 읽기 프로그램·키보드에는 숨김)
      setNodes.forEach(function (n) {
        var c = n.cloneNode(true);
        c.setAttribute("aria-hidden", "true");
        track.appendChild(c);
      });
      var speed = parseFloat(row.getAttribute("data-speed")) || 24;   // px/초
      track.style.setProperty("--pm-shift", -setWidth + "px");
      track.style.setProperty("--pm-dur", (setWidth / speed).toFixed(2) + "s");
      void track.offsetWidth;
      track.style.animation = "";
      row.classList.toggle("pm-still", reduce);
    });
  }

  window.__peopleMarquee = function (box) {
    if (!box) return;
    build(box);
    if (!box._pmWired) {
      box._pmWired = true;
      var t = 0, w = box.clientWidth;
      window.addEventListener("resize", function () {
        clearTimeout(t);
        t = setTimeout(function () { if (Math.abs(box.clientWidth - w) > 4) { w = box.clientWidth; build(box); } }, 200);
      });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { build(box); });
    }
  };
})();
