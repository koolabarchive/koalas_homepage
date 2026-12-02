// 모바일 하단 독 — 로그인 상태·프로필 사진·안 읽은 메시지를 연결합니다.
// 화면 부분은 dock-ui.js. 모든 페이지에서 쓰도록 firebase-public.js와 admin.html이 불러옵니다.
import { auth, db, isConfigured } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, getDocs, collection, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { mountDock } from "./dock-ui.js";
import { avatarSvg, isAvatarSrc, avatarIndexOfSrc } from "./avatars.js";

if (isConfigured && !window.__labDock) {
  window.__labDock = true;
  const dock = mountDock({
    onLogout: async () => { await signOut(auth); location.href = "index.html"; },
  });
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  let unsubs = [];

  onAuthStateChanged(auth, async (user) => {
    unsubs.forEach((u) => u()); unsubs = [];
    if (!user) { dock.setUser(null); return; }
    let role = "pending", name = "";
    try {
      const s = await getDoc(doc(db, "users", user.uid));
      if (s.exists()) { role = s.data().role; name = s.data().name || ""; }
    } catch (_) {}
    if (role !== "member" && role !== "admin") { dock.setUser(null); return; }

    // 프로필 사진: 구성원 프로필의 사진 → 고른 그림 아바타 → 자동 배정 아바타
    let photoHtml = avatarSvg(user.uid);
    try {
      const m = await getDocs(query(collection(db, "members"), where("linkedUid", "==", user.uid)));
      const p = m.empty ? null : m.docs[0].data();
      const src = p ? (p.photoData || p.photoUrl || "") : "";
      if (isAvatarSrc(src)) photoHtml = avatarSvg("", { index: avatarIndexOfSrc(src) });
      else if (src) photoHtml = `<img src="${esc(src)}" alt="" />`;
    } catch (_) {}
    dock.setUser({ name, role, photoHtml });

    // 안 읽은 메시지 (1:1 + 팀 채팅)
    const counts = { dm: 0, room: 0 };
    const push = () => dock.setBadge(counts.dm + counts.room);
    unsubs.push(onSnapshot(query(collection(db, "dms"), where("participants", "array-contains", user.uid)), (snap) => {
      counts.dm = snap.docs.reduce((n, d) => n + ((d.data().unread || {})[user.uid] || 0), 0); push();
    }, () => {}));
    unsubs.push(onSnapshot(query(collection(db, "rooms"), where("members", "array-contains", user.uid)), (snap) => {
      counts.room = snap.docs.reduce((n, d) => n + ((d.data().unread || {})[user.uid] || 0), 0); push();
    }, () => {}));
  });
}
