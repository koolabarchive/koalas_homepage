// 하단 독을 Firebase보다 먼저 그립니다.
// 지난번 로그인 정보(이름·역할·사진)를 기기에 저장해 두었다가 페이지가 열리자마자
// 그대로 그려, 페이지를 옮길 때 독이 사라졌다 늦게 다시 나타나는 끊김을 없앱니다.
// 실제 로그인 상태는 mobile-dock.js가 Firebase로 확인해 곧바로 고쳐 씁니다.
import { mountDock } from "./dock-ui.js";

const CACHE = "dockUser";
let cached = null;
try { cached = JSON.parse(localStorage.getItem(CACHE) || "null"); } catch (_) {}
const dock = mountDock();
if (cached && cached.role) {
  dock.setUser(cached);
  if (cached.badge) dock.setBadge(cached.badge);
}
