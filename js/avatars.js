// 사진이 없는 구성원용 일러스트 아바타 (노션 아바타풍 선화)
//
// 외부 이미지 없이 인라인 SVG로 그립니다. 선과 머리카락은 currentColor,
// 얼굴·옷 면은 --surface라 다크 모드에서는 자동으로 반전됩니다.
// 같은 사람에게는 항상 같은 그림이 나오도록 아이디(또는 이름)로 고릅니다.
// (새로고침할 때마다 얼굴이 바뀌면 사람을 알아보기 어렵기 때문입니다.)

const L = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
const SKIN = 'fill="var(--surface)" stroke="currentColor" stroke-width="3" stroke-linejoin="round"';
const INK = 'fill="currentColor"';

// ----- 공통 부품 -----
const shoulders = (collar = "round") => `
  <path ${SKIN} d="M18 122 C21 100 38 92 60 92 C82 92 99 100 102 122 Z"/>
  ${collar === "v" ? `<path ${L} d="M50 93 L60 106 L70 93"/>`
    : collar === "shirt" ? `<path ${L} d="M49 93 L55 104 L60 96 L65 104 L71 93"/><path ${L} d="M60 104 V120"/>`
    : `<path ${L} d="M48 94 C52 100 68 100 72 94"/>`}`;
const neck = `<path ${SKIN} d="M51 76 V93 C55 96 65 96 69 93 V76 Z"/>`;
const ears = `<path ${SKIN} d="M38 58 C32 56 31 66 38 67"/><path ${SKIN} d="M82 58 C88 56 89 66 82 67"/>`;
const face = `<path ${SKIN} d="M38 52 C38 36 47 30 60 30 C73 30 82 36 82 52 L82 62 C82 76 72 85 60 85 C48 85 38 76 38 62 Z"/>`;
const nose = `<path ${L} stroke-width="2.4" d="M60 60 C58 65 57 68 61 69"/>`;

const eyes = {
  dot: `<circle cx="51" cy="58" r="2.6" ${INK}/><circle cx="69" cy="58" r="2.6" ${INK}/>`,
  smile: `<path ${L} stroke-width="2.6" d="M47 59 Q51 55 55 59"/><path ${L} stroke-width="2.6" d="M65 59 Q69 55 73 59"/>`,
  wide: `<circle cx="51" cy="58" r="3.4" ${INK}/><circle cx="69" cy="58" r="3.4" ${INK}/><circle cx="52.2" cy="56.8" r="1" fill="var(--surface)"/><circle cx="70.2" cy="56.8" r="1" fill="var(--surface)"/>`,
};
const brows = {
  flat: `<path ${L} stroke-width="2.6" d="M46 50 H55"/><path ${L} stroke-width="2.6" d="M65 50 H74"/>`,
  arch: `<path ${L} stroke-width="2.6" d="M46 51 Q50 47 55 49"/><path ${L} stroke-width="2.6" d="M65 49 Q70 47 74 51"/>`,
  none: "",
};
const mouths = {
  smile: `<path ${L} stroke-width="2.6" d="M54 74 Q60 79 66 74"/>`,
  grin: `<path fill="currentColor" d="M53 72 Q60 81 67 72 Z"/>`,
  flat: `<path ${L} stroke-width="2.6" d="M56 75 H64"/>`,
  o: `<ellipse cx="60" cy="75" rx="2.6" ry="3.2" ${INK}/>`,
};
const glasses = `<g ${L} stroke-width="2.4"><circle cx="51" cy="58" r="7"/><circle cx="69" cy="58" r="7"/><path d="M58 58 H62"/><path d="M44 57 L39 55"/><path d="M76 57 L81 55"/></g>`;
const blush = `<ellipse cx="46" cy="68" rx="3.6" ry="2.2" fill="currentColor" opacity="0.12"/><ellipse cx="74" cy="68" rx="3.6" ry="2.2" fill="currentColor" opacity="0.12"/>`;

// ----- 머리 모양 (뒤: 얼굴 뒤에 그림 / 앞: 얼굴 위에 그림) -----
const hair = {
  crop: { front: `<path ${INK} d="M37 55 C34 33 47 25 61 25 C76 25 87 34 83 55 C80 45 73 39 60 39 C49 39 41 44 37 55 Z"/>` },
  sidePart: { front: `<path ${INK} d="M36 57 C33 31 50 24 63 25 C78 26 88 37 83 57 C81 47 77 42 70 39 C60 44 48 44 40 47 C38 50 37 53 36 57 Z"/>` },
  bob: {
    back: `<path ${INK} d="M33 60 C30 30 48 23 60 23 C74 23 91 31 87 60 C87 70 88 78 84 83 L76 83 L76 54 L44 54 L44 83 L36 83 C32 78 33 70 33 60 Z"/>`,
    front: `<path ${INK} d="M37 54 C38 36 48 29 60 29 C72 29 82 36 83 54 C74 46 62 42 52 44 C46 45 41 49 37 54 Z"/>`,
  },
  long: {
    back: `<path ${INK} d="M34 58 C30 28 50 22 61 22 C76 22 92 31 86 60 L90 100 C84 104 76 103 72 98 L74 56 L46 56 L48 98 C44 103 36 104 30 100 Z"/>`,
    front: `<path ${INK} d="M38 55 C38 37 48 29 60 29 C70 29 79 34 82 46 C76 40 67 37 58 40 C50 43 43 48 38 55 Z"/>`,
  },
  bun: {
    back: `<circle cx="60" cy="20" r="10" ${INK}/>`,
    front: `<path ${INK} d="M37 55 C35 35 47 27 60 27 C73 27 85 35 83 55 C78 44 70 39 60 39 C50 39 42 44 37 55 Z"/>`,
  },
  curly: {
    front: `<g ${INK}><circle cx="42" cy="44" r="8"/><circle cx="49" cy="34" r="9"/><circle cx="60" cy="30" r="9.5"/><circle cx="71" cy="34" r="9"/><circle cx="78" cy="44" r="8"/><circle cx="38" cy="54" r="6"/><circle cx="82" cy="54" r="6"/></g>`,
  },
  ponytail: {
    back: `<path ${INK} d="M80 40 C96 42 100 62 92 80 C90 70 86 62 80 58 Z"/>`,
    front: `<path ${INK} d="M37 56 C34 34 47 26 61 26 C75 26 86 34 83 52 C77 44 68 40 58 41 C49 42 41 47 37 56 Z"/>`,
  },
  beanie: {
    front: `<path ${INK} d="M35 52 C33 30 46 21 60 21 C74 21 87 30 85 52 Z"/><path fill="var(--surface)" stroke="currentColor" stroke-width="3" d="M33 47 H87 V54 H33 Z" /><circle cx="60" cy="17" r="5" ${INK}/>`,
  },
};

// 어울리는 조합만 골라 둔 프리셋 (8가지)
const PRESETS = [
  { hair: "crop", eyes: "dot", brows: "flat", mouth: "smile", collar: "shirt" },
  { hair: "long", eyes: "smile", brows: "arch", mouth: "smile", collar: "round", blush: true },
  { hair: "sidePart", eyes: "dot", brows: "arch", mouth: "flat", collar: "v", glasses: true },
  { hair: "bob", eyes: "wide", brows: "none", mouth: "grin", collar: "round" },
  { hair: "curly", eyes: "dot", brows: "flat", mouth: "smile", collar: "round", blush: true },
  { hair: "bun", eyes: "smile", brows: "arch", mouth: "o", collar: "v" },
  { hair: "ponytail", eyes: "dot", brows: "arch", mouth: "grin", collar: "shirt", glasses: true },
  { hair: "beanie", eyes: "wide", brows: "none", mouth: "smile", collar: "round" },
];
export const AVATAR_COUNT = PRESETS.length;

// 문자열 → 0 이상 정수 (FNV-1a)
function hash(str) {
  let h = 2166136261;
  for (const ch of String(str || "")) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function avatarIndex(seed) { return hash(seed) % PRESETS.length; }

// seed(구성원 아이디·이름)로 고른 일러스트 SVG 문자열
export function avatarSvg(seed, { index } = {}) {
  const p = PRESETS[index ?? avatarIndex(seed)];
  const h = hair[p.hair];
  return `<svg class="avatar-illust" viewBox="8 9 104 104" role="img" aria-hidden="true" focusable="false">
    ${h.back || ""}
    ${shoulders(p.collar)}${neck}${ears}${face}
    ${h.front || ""}
    ${brows[p.brows]}${eyes[p.eyes]}${p.glasses ? glasses : ""}${nose}${p.blush ? blush : ""}${mouths[p.mouth]}
  </svg>`;
}

// 한 페이지에 여러 명이 나올 때 같은 그림이 겹치지 않게 배정합니다.
// 아이디 순으로 돌면서 각자 원래 그림(해시)을 우선 쓰고, 이미 쓰인 그림이면
// 다음 빈 그림으로 넘어갑니다. 8가지를 다 쓰면 다시 처음부터 채웁니다.
// 결과: Map(seed → 그림 번호)
export function assignAvatars(seeds) {
  const out = new Map();
  let used = new Set();
  [...new Set(seeds.map(String))].sort().forEach((seed) => {
    if (used.size >= PRESETS.length) used = new Set();
    let i = avatarIndex(seed);
    while (used.has(i)) i = (i + 1) % PRESETS.length;
    used.add(i);
    out.set(seed, i);
  });
  return out;
}
