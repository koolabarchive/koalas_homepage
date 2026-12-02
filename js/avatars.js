// 사진이 없는 구성원용 일러스트 아바타
//
// img/avatars/av-01.webp … av-08.webp — 손으로 그린 마커 낙서풍 얼굴 8종
// (Codex 이미지 생성으로 이 사이트용으로 새로 그린 원본 일러스트)
// 같은 사람에게는 항상 같은 그림이 나오도록 아이디(또는 이름)로 고르고,
// 한 페이지 안에서는 assignAvatars로 겹치지 않게 배정합니다.

const AVATARS = Array.from({ length: 8 }, (_, i) => `img/avatars/av-${String(i + 1).padStart(2, "0")}.webp`);
export const AVATAR_COUNT = AVATARS.length;

// 문자열 → 0 이상 정수 (FNV-1a)
function hash(str) {
  let h = 2166136261;
  for (const ch of String(str || "")) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function avatarIndex(seed) { return hash(seed) % AVATARS.length; }

// seed(구성원 아이디·이름)로 고른 일러스트 <img> 문자열
export function avatarSvg(seed, { index } = {}) {
  const src = AVATARS[index ?? avatarIndex(seed)];
  return `<img class="avatar-illust" src="${src}" alt="" loading="lazy" decoding="async" width="480" height="480" />`;
}

// 한 페이지에 여러 명이 나올 때 같은 그림이 겹치지 않게 배정합니다.
// 아이디 순으로 돌면서 각자 원래 그림(해시)을 우선 쓰고, 이미 쓰인 그림이면
// 다음 빈 그림으로 넘어갑니다. 8가지를 다 쓰면 다시 처음부터 채웁니다.
// 결과: Map(seed → 그림 번호)
export function assignAvatars(seeds) {
  const out = new Map();
  let used = new Set();
  [...new Set(seeds.map(String))].sort().forEach((seed) => {
    if (used.size >= AVATARS.length) used = new Set();
    let i = avatarIndex(seed);
    while (used.has(i)) i = (i + 1) % AVATARS.length;
    used.add(i);
    out.set(seed, i);
  });
  return out;
}
