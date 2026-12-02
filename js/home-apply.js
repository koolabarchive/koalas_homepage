// 홈: 교수님 면담 · 재학생 커피챗 신청서
//
// [data-apply="prof" | "coffee"] 버튼을 누르면 신청서가 열립니다.
// 보내기를 누르면 받는 사람·제목·본문이 채워진 메일 앱이 열리고(mailto),
// 메일 앱이 없을 때를 위해 Gmail 작성 창 열기와 내용 복사도 함께 보여줍니다.
// 받는 메일 주소는 사이트 설정(관리자 > 사이트 설정)에서 바꿉니다.
(function () {
  var modal = document.getElementById("apply-modal");
  if (!modal) return;
  var $ = function (id) { return document.getElementById(id); };
  var form = $("apply-form"), done = $("apply-done");
  var cfg = function () {
    var c = window.__applyCfg || {};
    return { prof: c.profEmail || "hoonjungkoo@gmail.com", coffee: c.coffeeEmail || "koolab.archive@gmail.com" };
  };
  var TEXT = {
    prof: { title: "교수님 면담 신청", sub: "보내기를 누르면 교수님께 보낼 메일이 채워진 채 메일 앱이 열려요.", msg: "궁금한 점이나 면담에서 이야기하고 싶은 것을 자유롭게 적어 주세요.", tag: "면담 신청" },
    coffee: { title: "재학생 커피챗 신청", sub: "보내기를 누르면 연구실로 보낼 메일이 채워진 채 메일 앱이 열려요. 재학생이 답장으로 시간을 맞춰 드려요.", msg: "연구실 생활, 수업, 분위기 등 재학생에게 묻고 싶은 것을 적어 주세요.", tag: "커피챗 신청" },
  };
  var kind = "prof", last = null, opener = null;

  function open(k, from, topic) {
    kind = TEXT[k] ? k : "prof";
    if (topic) $("ap-topic").value = topic;   // 연구 카드에서 열면 관심 주제를 미리 채움
    opener = from || document.activeElement;
    $("apply-title").textContent = TEXT[kind].title;
    $("apply-sub").textContent = TEXT[kind].sub;
    $("ap-msg").placeholder = TEXT[kind].msg;
    $("apply-msg").textContent = "";
    form.hidden = false; done.hidden = true;
    modal.classList.add("open");
    setTimeout(function () { $("ap-name").focus(); }, 60);
  }
  function close() {
    modal.classList.remove("open");
    if (opener && opener.focus) opener.focus();
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-apply]");
    if (!b) return;
    e.preventDefault();
    open(b.getAttribute("data-apply"), b, b.getAttribute("data-topic"));
  });
  modal.addEventListener("click", function (e) {
    if (e.target === modal || (e.target.closest && e.target.closest("[data-close]"))) close();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal.classList.contains("open")) close(); });

  function compose() {
    var v = function (id) { return $(id).value.trim(); };
    var name = v("ap-name"), email = v("ap-email");
    var want = v("ap-school") + " " + v("ap-course");
    var subject = "[" + TEXT[kind].tag + "] " + name + (kind === "prof" ? " · " + want : "");
    var lines = [
      (kind === "prof" ? "교수님, 안녕하세요. 홈페이지를 통해 면담을 신청드립니다." : "안녕하세요. 홈페이지를 통해 재학생 커피챗을 신청합니다."),
      "",
      "■ 이름: " + name,
      "■ 답장 받을 이메일: " + email,
      "■ 지금 소속·학년: " + (v("ap-now") || "-"),
      "■ 희망 과정: " + want,
      "■ 관심 연구 주제: " + (v("ap-topic") || "-"),
      "",
      "■ 하고 싶은 이야기",
      v("ap-msg") || "-",
      "",
      "감사합니다.",
    ];
    return { to: cfg()[kind], subject: subject, body: lines.join("\n") };
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("ap-name").value.trim(), email = $("ap-email").value.trim();
    var msg = $("apply-msg");
    if (!name) { msg.textContent = "이름을 적어 주세요."; $("ap-name").focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "답장 받을 이메일을 확인해 주세요."; $("ap-email").focus(); return; }
    msg.textContent = "";
    last = compose();
    var enc = encodeURIComponent;
    $("apply-to").textContent = last.to;
    $("apply-gmail").href = "https://mail.google.com/mail/?view=cm&fs=1&to=" + enc(last.to) + "&su=" + enc(last.subject) + "&body=" + enc(last.body);
    form.hidden = true; done.hidden = false;
    done.querySelector("[data-close]").focus();
    window.location.href = "mailto:" + last.to + "?subject=" + enc(last.subject) + "&body=" + enc(last.body);
  });

  $("apply-copy").addEventListener("click", function () {
    if (!last) return;
    var text = "받는 사람: " + last.to + "\n제목: " + last.subject + "\n\n" + last.body;
    var btn = this;
    var ok = function () { btn.textContent = "복사했어요"; setTimeout(function () { btn.textContent = "내용 복사"; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () {});
    else { var t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); ok(); } catch (_) {} t.remove(); }
  });

  // 주소에 #contact 로 들어오면 그 화면으로
  if (location.hash === "#apply-prof") open("prof");
  if (location.hash === "#apply-coffee") open("coffee");
})();
