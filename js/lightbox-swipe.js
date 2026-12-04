// 사진 크게 보기의 손가락 동작 (연구실 사진) — Firebase 의존성 없는 순수 모듈
//  - 옆으로 끌면 사진이 손가락을 따라오고, 충분히 넘기면 이전·다음 사진으로
//  - 처음·끝에서는 고무줄처럼 덜 끌려옴
//  - 아래로 끌어 내리면 닫힘
export function attachLightboxSwipe(box, img, { canPrev, canNext, onPrev, onNext, onClose }) {
  let sx = 0, sy = 0, dx = 0, dy = 0, axis = "", active = false;
  const reset = (animate) => {
    img.style.transition = animate ? "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease" : "none";
    img.style.transform = "";
    img.style.opacity = "";
    box.style.backgroundColor = "";
  };
  box.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || e.target.closest("button")) { active = false; return; }
    active = true; axis = ""; dx = dy = 0;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    img.style.transition = "none";
  }, { passive: true });
  box.addEventListener("touchmove", (e) => {
    if (!active) return;
    dx = e.touches[0].clientX - sx; dy = e.touches[0].clientY - sy;
    if (!axis && Math.hypot(dx, dy) > 8) axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (!axis) return;
    e.preventDefault();
    if (axis === "x") {
      const blocked = (dx > 0 && !canPrev()) || (dx < 0 && !canNext());
      img.style.transform = "translateX(" + (blocked ? dx * 0.25 : dx) + "px)";
    } else if (dy > 0) {
      const k = Math.min(1, dy / 320);
      img.style.transform = "translateY(" + dy + "px) scale(" + (1 - k * 0.12) + ")";
      box.style.backgroundColor = "rgba(0, 0, 0, " + (0.97 * (1 - k * 0.7)).toFixed(3) + ")";
    }
  }, { passive: false });
  const end = () => {
    if (!active) return;
    active = false;
    if (axis === "x" && Math.abs(dx) > 60) {
      const next = dx < 0;
      if (next ? canNext() : canPrev()) {
        // 넘어가는 쪽으로 밀어내고, 새 사진을 반대쪽에서 들여옴
        const w = window.innerWidth;
        img.style.transition = "transform 0.16s ease-in, opacity 0.16s ease-in";
        img.style.transform = "translateX(" + (next ? -w : w) + "px)";
        img.style.opacity = "0";
        setTimeout(() => {
          (next ? onNext : onPrev)();
          img.style.transition = "none";
          img.style.transform = "translateX(" + (next ? w * 0.4 : -w * 0.4) + "px)";
          requestAnimationFrame(() => requestAnimationFrame(() => reset(true)));
        }, 160);
        return;
      }
    }
    if (axis === "y" && dy > 110) { reset(false); onClose(); return; }
    reset(true);
  };
  box.addEventListener("touchend", end);
  box.addEventListener("touchcancel", end);
}
