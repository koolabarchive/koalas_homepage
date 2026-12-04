// 모바일 전체화면 글쓰기 (공지·게시글) — Firebase 의존성이 없는 순수 UI 모듈
//
// 화면 전체가 글쓰기 화면으로 바뀝니다.
//  - 위: 닫기 · "글쓰기" · 완료
//  - 본문: 글 블록과 사진 블록이 위에서 아래로 이어집니다. 사진은 커서가 있던 자리에 들어갑니다.
//  - 아래 도구 줄: 사진 · 파일 · 설정(작성자·날짜·홈 슬라이더)
//  - 사진을 꾹 누르면(또는 ⋯) 순서 편집 · 회전 · 삭제
//  - 순서 편집: 오른쪽 손잡이를 끌어 글·사진 순서를 바꿉니다.
//
// 저장 형식은 기존과 같습니다: content(마크다운) + attachments.
// 본문 사진은 content 안에 `![이름](att:파일아이디)` 한 줄로 들어갑니다.
//
// openComposer({ post, me, noun, badges, loadBlob, onSave })
//   loadBlob(att) → Promise<Blob>           기존 첨부 사진 미리보기용
//   onSave(draft, progress) → Promise        실제 업로드·저장은 호출부(notice-form.js) 몫
//     draft = { title, authorName, date(YYYY-MM-DD), scope, badge, slider,
//               blocks: [{type:"text", value} | {type:"image", file?, att?, name}],
//               files: [File], keptFiles: [att] }

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmtSize = (b) => b == null ? "" : b < 1024 ? b + "B" : b < 1048576 ? (b / 1024).toFixed(0) + "KB" : (b / 1048576).toFixed(1) + "MB";

export const INLINE_IMG_RE = /^!\[([^\]]*)\]\(att:([\w-]+)\)$/;
export const MAX_ITEMS = 10;                  // 사진 + 파일 합계
const MAX_FILE = 10 * 1024 * 1024;
const IMG_MAX = 1600;                          // 본문 사진 긴 변(px) — 빨리 뜨도록 줄여서 올림

// content(마크다운) → 블록
export function parseBlocks(content, atts) {
  const byId = {};
  (atts || []).forEach((a) => { byId[a.fileId] = a; });
  const blocks = [];
  let buf = [];
  const flush = () => { const v = buf.join("\n").trim(); if (v) blocks.push({ type: "text", value: v }); buf = []; };
  String(content || "").split(/\r?\n/).forEach((line) => {
    const m = INLINE_IMG_RE.exec(line.trim());
    if (m && byId[m[2]]) { flush(); blocks.push({ type: "image", att: byId[m[2]], name: m[1] || byId[m[2]].name }); }
    else buf.push(line);
  });
  flush();
  return blocks;
}
// 블록 → content(마크다운). idOf(block) = 사진 블록의 파일 아이디
export function blocksToMarkdown(blocks, idOf) {
  return blocks.map((b) => b.type === "text"
    ? b.value.trim()
    : `![${String(b.name || "사진").replace(/[\[\]\n]/g, " ")}](att:${idOf(b)})`
  ).filter(Boolean).join("\n\n");
}

// 큰 사진은 긴 변 1600px JPEG로 줄임 (작은 사진·GIF는 그대로)
async function shrink(file, rotate = 0) {
  if (!rotate && (file.size < 400 * 1024 || file.type === "image/gif")) return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, IMG_MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const turn = rotate % 180 !== 0;
    const c = document.createElement("canvas");
    c.width = turn ? h : w; c.height = turn ? w : h;
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.translate(c.width / 2, c.height / 2); g.rotate(rotate * Math.PI / 180);
    g.drawImage(img, -w / 2, -h / 2, w, h);
    const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.86));
    if (!blob) return file;
    return new File([blob], (file.name || "photo").replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch (_) { return file; }
  finally { URL.revokeObjectURL(url); }
}

const IC = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3.5"/><circle cx="8.6" cy="9.4" r="1.6"/><path d="M4 17l4.6-4.4 3.4 3.2 2.6-2.4L20 17.6"/></svg>',
  clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.2-8.2a3.4 3.4 0 0 1 4.8 4.8l-8.1 8.1a1.8 1.8 0 0 1-2.5-2.5l7.3-7.3"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l1.8-1.4-1.9-3.3-2.1.9a7.6 7.6 0 0 0-2.6-1.500L14.3 3h-3.800l-.3 2.200a7.6 7.6 0 0 0-2.6 1.500l-2.1-.9-1.9 3.3 1.8 1.400a7.6 7.6 0 0 0 0 3l-1.8 1.4 1.9 3.3 2.1-.9a7.6 7.6 0 0 0 2.6 1.500l.3 2.200h3.800l.3-2.200a7.6 7.6 0 0 0 2.6-1.500l2.1.9 1.9-3.300z"/></svg>',
  lockOpen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9.5" rx="2.8"/><path d="M8.2 11V7.800a3.8 3.8 0 0 1 7.3-1.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9.5" rx="2.8"/><path d="M8.2 11V7.800a3.8 3.8 0 0 1 7.6 0V11"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/></svg>',
  grip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 8.500h14M5 12h14M5 15.500h14"/></svg>',
};

let current = null;   // 한 번에 하나만

export function openComposer({ post = null, me = null, noun = "공지", badges = [], loadBlob = null, onSave }) {
  if (current) current.destroy();
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  // ---------- 상태 ----------
  const allAtts = post ? [...(post.attachments || [])] : [];
  let blocks = post ? parseBlocks(post.content, allAtts) : [];
  const inlineIds = new Set(blocks.filter((b) => b.type === "image").map((b) => b.att.fileId));
  let keptFiles = allAtts.filter((a) => !inlineIds.has(a.fileId));   // 본문에 안 쓰인 기존 첨부
  let files = [];                                                    // 새로 붙인 파일
  const st = {
    scope: post && post.scope === "member" ? "member" : "public",
    badge: post ? (post.badge || "") : "",
    author: post ? (post.authorName || me?.name || "") : (me?.name || ""),
    date: post ? String(post.date || "").trim().replaceAll(".", "-") || today() : today(),
    slider: post ? !!post.slider : false,
  };
  let dirty = false, busy = false, mode = "write";   // write | order
  let lastFocus = null;                              // { block, pos } 사진이 들어갈 자리
  const urls = new Map();                            // block → 미리보기 주소

  // ---------- 뼈대 ----------
  const root = document.createElement("div");
  root.className = "cmp";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", noun + " 글쓰기");
  root.innerHTML = `
    <header class="cmp-top">
      <button type="button" class="cmp-round cmp-back" aria-label="닫기">${IC.back}</button>
      <div class="cmp-heading"><strong>${post ? "글 수정" : "글쓰기"}</strong><span>${esc(noun)}</span></div>
      <button type="button" class="cmp-done">완료</button>
    </header>
    <div class="cmp-scroll">
      <div class="cmp-chips">
        <button type="button" class="cmp-chip" data-act="scope"></button>
      </div>
      <div class="cmp-title-row">
        <div class="cmp-badge">
          <button type="button" class="cmp-badge-btn" data-act="badge" aria-haspopup="listbox" aria-expanded="false"><span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
          <ul class="cmp-badge-menu" role="listbox" aria-label="말머리" hidden></ul>
        </div>
        <textarea class="cmp-title" rows="1" placeholder="제목" aria-label="제목"></textarea>
      </div>
      <div class="cmp-blocks"></div>
      <div class="cmp-files"></div>
      <p class="cmp-msg" role="status"></p>
    </div>
    <footer class="cmp-bar">
      <div class="cmp-tools">
        <button type="button" data-act="photo" aria-label="사진 넣기">${IC.photo}</button>
        <button type="button" data-act="file" aria-label="파일 첨부">${IC.clip}</button>
      </div>
      <div class="cmp-tools">
        <button type="button" data-act="settings" aria-label="글쓰기 설정">${IC.gear}</button>
      </div>
    </footer>
    <input type="file" class="cmp-pick-photo" accept="image/*" multiple hidden />
    <input type="file" class="cmp-pick-file" multiple hidden />
    <div class="cmp-dim" hidden><div class="cmp-sheet" role="menu"></div></div>`;
  const q = (s) => root.querySelector(s);
  const titleEl = q(".cmp-title"), blocksEl = q(".cmp-blocks"), filesEl = q(".cmp-files"), msgEl = q(".cmp-msg");
  const dim = q(".cmp-dim"), sheet = q(".cmp-sheet"), doneBtn = q(".cmp-done"), scroller = q(".cmp-scroll");
  titleEl.value = post ? (post.title || "") : "";

  const grow = (ta) => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + "px"; };
  const say = (t, err) => { msgEl.textContent = t || ""; msgEl.classList.toggle("error", !!err); if (t) msgEl.scrollIntoView({ block: "nearest" }); };
  const touch = () => { dirty = true; say(""); };
  const count = () => blocks.filter((b) => b.type === "image").length + files.length + keptFiles.length;

  // 블록 정리: 맨 끝은 항상 글 블록(계속 쓸 수 있게), 글 블록이 연달아 있으면 합침
  function normalize() {
    const out = [];
    blocks.forEach((b) => {
      const prev = out[out.length - 1];
      if (b.type === "text" && prev && prev.type === "text") prev.value = [prev.value, b.value].filter((v) => v.trim()).join("\n\n");
      else out.push(b);
    });
    if (!out.length || out[out.length - 1].type !== "text") out.push({ type: "text", value: "" });
    blocks = out;
  }

  function previewOf(b, img) {
    if (urls.has(b)) { img.src = urls.get(b); return; }
    if (b.file) { const u = URL.createObjectURL(b.file); urls.set(b, u); img.src = u; return; }
    if (b.att && loadBlob) loadBlob(b.att).then((blob) => { const u = URL.createObjectURL(blob); urls.set(b, u); img.src = u; }).catch(() => { img.alt = "사진을 불러오지 못했습니다"; });
  }

  // ---------- 그리기 ----------
  function renderChips() {
    const sc = q('[data-act="scope"]'), bd = q('[data-act="badge"]');
    sc.innerHTML = (st.scope === "member" ? IC.lock + "멤버 전용" : IC.lockOpen + "전체공개");
    sc.classList.toggle("on", st.scope === "member");
    sc.setAttribute("aria-pressed", String(st.scope === "member"));
    bd.firstElementChild.textContent = st.badge || "말머리";
    bd.classList.toggle("on", !!st.badge);
  }
  function renderBlocks() {
    normalize();
    blocksEl.innerHTML = "";
    blocksEl.classList.toggle("order", mode === "order");
    blocks.forEach((b, i) => {
      if (mode === "order" && b.type === "text" && !b.value.trim()) return;
      const el = document.createElement("div");
      el.className = "cmp-block " + b.type;
      el._block = b;
      if (b.type === "text") {
        if (mode === "order") el.innerHTML = `<p class="cmp-text-peek">${esc(b.value)}</p>`;
        else {
          const ta = document.createElement("textarea");
          ta.rows = 1;
          ta.value = b.value;
          ta.setAttribute("aria-label", "내용");
          if (blocks.length === 1) ta.placeholder = "여기를 눌러 내용을 입력하세요.";
          ta.addEventListener("input", () => { b.value = ta.value; grow(ta); touch(); });
          const mark = () => { lastFocus = { block: b, pos: ta.selectionStart }; };
          ["focus", "keyup", "click", "input", "blur"].forEach((ev) => ta.addEventListener(ev, mark));
          el.appendChild(ta);
        }
      } else {
        const img = document.createElement("img");
        img.alt = b.name || "사진";
        img.draggable = false;
        previewOf(b, img);
        el.appendChild(img);
        if (mode !== "order") {
          const more = document.createElement("button");
          more.type = "button"; more.className = "cmp-img-more"; more.setAttribute("aria-label", "사진 메뉴"); more.innerHTML = IC.more;
          more.addEventListener("click", () => imageMenu(b));
          el.appendChild(more);
          bindLongPress(el, () => imageMenu(b));
        }
      }
      if (mode === "order") {
        const h = document.createElement("button");
        h.type = "button"; h.className = "cmp-grip"; h.setAttribute("aria-label", "끌어서 순서 바꾸기"); h.innerHTML = IC.grip;
        el.appendChild(h);
        bindDrag(el, h);
      }
      blocksEl.appendChild(el);
    });
    blocksEl.querySelectorAll("textarea").forEach(grow);
  }
  function renderFiles() {
    const rows = keptFiles.map((a, i) => ({ name: a.name, size: a.size, k: "k" + i })).concat(files.map((f, i) => ({ name: f.name, size: f.size, k: "n" + i })));
    filesEl.innerHTML = rows.map((r) => `<div class="cmp-file">${IC.clip}<span class="cmp-file-name">${esc(r.name)}</span><small>${fmtSize(r.size)}</small><button type="button" data-rm="${r.k}" aria-label="${esc(r.name)} 빼기">✕</button></div>`).join("");
  }
  function renderTop() {
    q(".cmp-heading strong").textContent = mode === "order" ? "순서 편집" : (post ? "글 수정" : "글쓰기");
    q(".cmp-heading span").hidden = mode === "order";
    doneBtn.textContent = mode === "order" ? "확인" : "완료";
    root.classList.toggle("ordering", mode === "order");
  }
  function renderAll() { renderTop(); renderChips(); renderBlocks(); renderFiles(); grow(titleEl); }

  // ---------- 꾹 누르기 ----------
  function bindLongPress(el, fn) {
    let t = 0, sx = 0, sy = 0;
    const clear = () => { clearTimeout(t); t = 0; el.classList.remove("pressing"); };
    el.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".cmp-img-more")) return;
      sx = e.clientX; sy = e.clientY;
      el.classList.add("pressing");
      t = setTimeout(() => { clear(); if (navigator.vibrate) { try { navigator.vibrate(8); } catch (_) {} } fn(); }, 480);
    });
    el.addEventListener("pointermove", (e) => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) clear(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => el.addEventListener(ev, clear));
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  // ---------- 순서 편집: 손잡이 끌기 ----------
  function bindDrag(el, handle) {
    let grab = 0, active = false;
    const naturalTop = () => { el.style.transform = "none"; return el.getBoundingClientRect().top; };
    handle.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      active = true;
      grab = e.clientY - el.getBoundingClientRect().top;
      handle.setPointerCapture(e.pointerId);
      el.classList.add("dragging");
    });
    handle.addEventListener("pointermove", (e) => {
      if (!active) return;
      const mid = e.clientY - grab + el.offsetHeight / 2;
      const prev = el.previousElementSibling, next = el.nextElementSibling;
      if (prev) { const r = prev.getBoundingClientRect(); if (mid < r.top + r.height / 2) blocksEl.insertBefore(el, prev); }
      if (next && el.nextElementSibling === next) { const r = next.getBoundingClientRect(); if (mid > r.top + r.height / 2) blocksEl.insertBefore(next, el); }
      el.style.transform = "translateY(" + (e.clientY - grab - naturalTop()) + "px)";
      // 화면 끝에 닿으면 따라 내려가기
      const sr = scroller.getBoundingClientRect();
      if (e.clientY > sr.bottom - 50) scroller.scrollTop += 12; else if (e.clientY < sr.top + 50) scroller.scrollTop -= 12;
    });
    const end = () => {
      if (!active) return;
      active = false;
      el.classList.remove("dragging");
      el.style.transform = "";
      // 화면 순서를 블록 순서로 (빈 글 블록은 화면에 없으므로 버림 — normalize가 끝에 다시 붙임)
      blocks = [...blocksEl.children].map((c) => c._block);
      touch();
    };
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  // ---------- 아래에서 올라오는 선택 창 ----------
  function openSheet(html, onClick) {
    sheet.innerHTML = html;
    dim.hidden = false;
    requestAnimationFrame(() => dim.classList.add("on"));
    sheet.onclick = (e) => { const b = e.target.closest("[data-v]"); if (b) onClick(b.dataset.v, b); };
  }
  function closeSheet() { dim.classList.remove("on"); setTimeout(() => { dim.hidden = true; sheet.innerHTML = ""; }, 180); }
  dim.addEventListener("click", (e) => { if (e.target === dim) closeSheet(); });

  function imageMenu(b) {
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
    openSheet(
      `<button type="button" data-v="order">순서 편집</button>
       <button type="button" data-v="rotate">사진 회전</button>
       <button type="button" data-v="del" class="danger">삭제</button>
       <button type="button" data-v="cancel">취소</button>`,
      async (v) => {
        closeSheet();
        if (v === "order") { mode = "order"; renderAll(); }
        else if (v === "del") { blocks = blocks.filter((x) => x !== b); touch(); renderBlocks(); }
        else if (v === "rotate") {
          try {
            let f = b.file;
            if (!f && b.att && loadBlob) { const blob = await loadBlob(b.att); f = new File([blob], b.att.name || "photo.jpg", { type: b.att.type || blob.type }); }
            if (!f) return;
            const turned = await shrink(f, 90);
            if (urls.has(b)) { URL.revokeObjectURL(urls.get(b)); urls.delete(b); }
            b.file = turned; delete b.att;       // 기존 첨부였다면 저장할 때 새 사진으로 바뀜
            touch(); renderBlocks();
          } catch (_) { say("사진을 회전하지 못했습니다.", true); }
        }
      });
  }
  // 말머리: 제목 앞 버튼을 누르면 바로 아래로 목록이 펼쳐짐
  const badgeList = q(".cmp-badge-menu");
  function badgeMenu(open) {
    const show = open ?? badgeList.hidden;
    if (show) {
      badgeList.innerHTML = [""].concat(badges).map((v) => `<li role="option" tabindex="0" data-v="${esc(v)}" aria-selected="${v === st.badge}">${v ? esc(v) : "없음"}</li>`).join("");
    }
    badgeList.hidden = !show;
    q('[data-act="badge"]').setAttribute("aria-expanded", String(show));
  }
  const pickBadge = (li) => { st.badge = li.dataset.v; touch(); renderChips(); badgeMenu(false); };
  badgeList.addEventListener("click", (e) => { const li = e.target.closest("li"); if (li) pickBadge(li); });
  badgeList.addEventListener("keydown", (e) => { const li = e.target.closest("li"); if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pickBadge(li); } else if (e.key === "Escape") badgeMenu(false); });
  root.addEventListener("pointerdown", (e) => { if (!badgeList.hidden && !e.target.closest(".cmp-badge")) badgeMenu(false); });
  function settingsMenu() {
    openSheet(
      `<p class="cmp-sheet-title">글쓰기 설정</p>
       <label class="cmp-field"><span>작성자</span><input type="text" data-f="author" value="${esc(st.author)}" placeholder="이름" /></label>
       <label class="cmp-field"><span>날짜</span><input type="date" data-f="date" value="${esc(st.date)}" /></label>
       <label class="cmp-field row"><span>홈 화면 최신 소식에 노출<small>전체공개 글만 · 첫 사진이 배경</small></span><input type="checkbox" data-f="slider"${st.slider ? " checked" : ""} /></label>
       <button type="button" data-v="ok" class="sel">확인</button>`,
      (v) => { if (v === "ok") closeSheet(); });
    sheet.querySelectorAll("[data-f]").forEach((inp) => inp.addEventListener("input", () => {
      const k = inp.dataset.f;
      st[k] = inp.type === "checkbox" ? inp.checked : inp.value;
      touch();
    }));
  }

  // ---------- 사진·파일 넣기 ----------
  async function addPhotos(list) {
    const picked = [...list].filter((f) => f.type.startsWith("image/"));
    if (!picked.length) return;
    const room = MAX_ITEMS - count();
    if (room <= 0) return say(`사진과 파일은 합쳐서 ${MAX_ITEMS}개까지 넣을 수 있습니다.`, true);
    const use = picked.slice(0, room);
    say("사진을 준비하는 중…");
    const made = [];
    for (const f of use) {
      const s = await shrink(f);
      if (s.size > MAX_FILE) { say(`"${f.name}" 사진이 10MB를 넘습니다.`, true); continue; }
      made.push({ type: "image", file: s, name: (f.name || "사진").replace(/\.[^.]+$/, "") });
    }
    if (!made.length) return;
    // 커서가 있던 글 블록을 그 자리에서 둘로 나누고 사이에 사진을 넣음
    const at = lastFocus && blocks.indexOf(lastFocus.block);
    if (lastFocus && at >= 0) {
      const b = blocks[at], pos = Math.min(lastFocus.pos ?? b.value.length, b.value.length);
      const before = b.value.slice(0, pos).replace(/\s+$/, ""), after = b.value.slice(pos).replace(/^\s+/, "");
      const mid = [];
      if (before) mid.push({ type: "text", value: before });
      mid.push(...made, { type: "text", value: after });
      blocks.splice(at, 1, ...mid);
      lastFocus = { block: mid[mid.length - 1], pos: 0 };
    } else {
      blocks.push(...made);
    }
    touch();
    say(picked.length > use.length ? `${MAX_ITEMS}개까지만 넣을 수 있어 ${use.length}장만 넣었습니다.` : "");
    renderBlocks();
    const lastImg = [...blocksEl.querySelectorAll(".cmp-block.image")].find((el) => el._block === made[made.length - 1]);
    if (lastImg) lastImg.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  function addFiles(list) {
    const picked = [...list];
    const room = MAX_ITEMS - count();
    if (room <= 0) return say(`사진과 파일은 합쳐서 ${MAX_ITEMS}개까지 넣을 수 있습니다.`, true);
    const big = picked.find((f) => f.size > MAX_FILE);
    if (big) return say(`"${big.name}" 파일이 10MB를 넘습니다.`, true);
    files.push(...picked.slice(0, room));
    touch(); renderFiles();
    filesEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  q(".cmp-pick-photo").addEventListener("change", (e) => { addPhotos(e.target.files); e.target.value = ""; });
  q(".cmp-pick-file").addEventListener("change", (e) => { addFiles(e.target.files); e.target.value = ""; });
  filesEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-rm]"); if (!b) return;
    const k = b.dataset.rm, i = Number(k.slice(1));
    if (k[0] === "k") keptFiles.splice(i, 1); else files.splice(i, 1);
    touch(); renderFiles();
  });

  // ---------- 버튼 ----------
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"); if (!b || busy) return;
    const a = b.dataset.act;
    if (a === "scope") { st.scope = st.scope === "member" ? "public" : "member"; touch(); renderChips(); }
    else if (a === "badge") badgeMenu();
    else if (a === "settings") settingsMenu();
    else if (a === "photo") q(".cmp-pick-photo").click();
    else if (a === "file") q(".cmp-pick-file").click();
  });
  titleEl.addEventListener("input", () => { grow(titleEl); touch(); });
  titleEl.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const ta = blocksEl.querySelector("textarea"); if (ta) ta.focus();
  });
  // 본문 아래 빈 곳을 누르면 마지막 글 블록으로
  scroller.addEventListener("click", (e) => {
    if (e.target !== scroller || mode !== "write") return;
    const tas = blocksEl.querySelectorAll("textarea"), ta = tas[tas.length - 1];
    if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
  });

  q(".cmp-back").addEventListener("click", () => {
    if (busy) return;
    if (mode === "order") { mode = "write"; renderAll(); return; }
    if (dirty && !confirm("작성 중인 내용이 사라집니다. 닫을까요?")) return;
    destroy();
  });
  doneBtn.addEventListener("click", async () => {
    if (busy) return;
    if (mode === "order") { mode = "write"; renderAll(); return; }
    const title = titleEl.value.trim();
    if (!title) { say("제목을 입력해 주세요.", true); titleEl.focus(); return; }
    normalize();
    const out = blocks.filter((b) => b.type === "image" || b.value.trim());
    busy = true; root.classList.add("busy"); doneBtn.disabled = true;
    try {
      await onSave({
        title, authorName: st.author.trim(), date: st.date || today(), scope: st.scope, badge: st.badge, slider: st.slider,
        blocks: out, files: [...files], keptFiles: [...keptFiles],
      }, (t) => { doneBtn.textContent = t; });
      destroy();
    } catch (err) {
      say("저장 실패: " + (err && err.message || err), true);
      doneBtn.textContent = "완료";
    } finally { busy = false; root.classList.remove("busy"); doneBtn.disabled = false; }
  });

  // ---------- 화면 높이: 키보드가 올라오면 도구 줄이 그 위에 ----------
  const vv = window.visualViewport;
  const fit = () => {
    root.style.height = (vv ? vv.height : window.innerHeight) + "px";
    root.style.top = (vv ? vv.offsetTop : 0) + "px";
  };
  if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
  window.addEventListener("resize", fit);

  function destroy() {
    if (vv) { vv.removeEventListener("resize", fit); vv.removeEventListener("scroll", fit); }
    window.removeEventListener("resize", fit);
    urls.forEach((u) => URL.revokeObjectURL(u));
    document.documentElement.classList.remove("composer-open");
    root.remove();
    if (current && current.root === root) current = null;
  }

  document.body.appendChild(root);
  document.documentElement.classList.add("composer-open");
  fit();
  renderAll();
  current = { root, destroy };
  if (!post) setTimeout(() => titleEl.focus(), 60);
  return current;
}
