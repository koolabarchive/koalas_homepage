// 모바일 하단 독 — 로그인 상태·프로필 사진·안 읽은 메시지를 연결합니다.
// 화면 부분은 dock-ui.js. 모든 페이지에서 쓰도록 firebase-public.js와 admin.html이 불러옵니다.
import { auth, db, isConfigured } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, getDocs, collection, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { mountDock } from "./dock-ui.js";
import { avatarSvg, isAvatarSrc, avatarIndexOfSrc } from "./avatars.js";

if (isConfigured && !window.__labDock) {
  window.__labDock = true;
  // dock-boot.js가 먼저 그려 둔 독을 이어받음 (없으면 새로 그림)
  const dock = mountDock();
  // 다음 페이지에서 독을 즉시 그리기 위한 기기 저장본 (dock-boot.js가 읽음)
  const CACHE = "dockUser";
  const save = (u) => { try { if (u) localStorage.setItem(CACHE, JSON.stringify(u)); else localStorage.removeItem(CACHE); } catch (_) {} };
  let current = null;
  dock.setLogout(async () => { save(null); await signOut(auth); location.href = "index.html"; });
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  let unsubs = [];

  onAuthStateChanged(auth, async (user) => {
    unsubs.forEach((u) => u()); unsubs = [];
    if (!user) { save(null); dock.setUser(null); return; }
    let role = "pending", name = "";
    try {
      const s = await getDoc(doc(db, "users", user.uid));
      if (s.exists()) { role = s.data().role; name = s.data().name || ""; }
    } catch (_) {}
    if (role !== "member" && role !== "admin") { save(null); dock.setUser(null); return; }

    // 프로필 사진: 구성원 프로필의 사진 → 고른 그림 아바타 → 자동 배정 아바타
    let photoHtml = avatarSvg(user.uid);
    try {
      const m = await getDocs(query(collection(db, "members"), where("linkedUid", "==", user.uid)));
      const p = m.empty ? null : m.docs[0].data();
      const src = p ? (p.photoData || p.photoUrl || "") : "";
      if (isAvatarSrc(src)) photoHtml = avatarSvg("", { index: avatarIndexOfSrc(src) });
      else if (src) photoHtml = `<img src="${esc(src)}" alt="" />`;
    } catch (_) {}
    current = { name, role, photoHtml };
    dock.setUser(current);
    save(current);

    // 안 읽은 메시지 (1:1 + 팀 채팅)
    const counts = { dm: 0, room: 0 };
    const push = () => { const n = counts.dm + counts.room; dock.setBadge(n); save({ ...current, badge: n }); };
    unsubs.push(onSnapshot(query(collection(db, "dms"), where("participants", "array-contains", user.uid)), (snap) => {
      counts.dm = snap.docs.reduce((n, d) => n + ((d.data().unread || {})[user.uid] || 0), 0); push();
    }, () => {}));
    unsubs.push(onSnapshot(query(collection(db, "rooms"), where("members", "array-contains", user.uid)), (snap) => {
      counts.room = snap.docs.reduce((n, d) => n + ((d.data().unread || {})[user.uid] || 0), 0); push();
    }, () => {}));
  });
}
