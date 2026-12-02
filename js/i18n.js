// 언어 전환 (한국어 ⇄ English) — 1차: 메뉴·홈·하단 독·신청서 등 공통 화면의 글자
//
// 방식: 화면에 그려진 한국어 글자를 사전(DICT)에서 찾아 영어로 바꿉니다.
//  - 글자(text node)와 placeholder · aria-label · title · data-label 속성을 바꿉니다.
//  - 스크립트가 나중에 그리는 내용도 MutationObserver로 따라가며 바꿉니다.
//  - 사전에 없는 글자(논문 제목·이름 등 데이터)는 한국어 그대로 둡니다.
// 고른 언어는 localStorage "lang"("ko" | "en")에 기억합니다. 버튼은 js/main.js(.lang-toggle).
(function () {
  var lang = "ko";
  try { lang = localStorage.getItem("lang") === "en" ? "en" : "ko"; } catch (_) {}
  window.__lang = lang;
  if (lang !== "en") return;
  document.documentElement.lang = "en";

  var DICT = {
    // 헤더 · 메뉴
    "한신대학교 심리학과": "Hanshin University Psychology",
    "구훈정 교수님 임상 및 상담심리 연구실": "Prof. Hoonjung Koo's Clinical & Counseling Psychology Lab",
    "한신대학교 임상심리 연구실": "Hanshin University Clinical Psychology Lab",
    "메뉴": "Menu", "메뉴 열기": "Open menu", "메뉴 닫기": "Close menu", "주 메뉴": "Main menu",
    "소개": "About", "연구실 소개": "About the Lab", "지도교수": "Professor", "구성원": "People",
    "연구": "Research", "성과": "Publications", "공지": "Notice", "공지사항": "Notices",
    "자료실": "Resources", "연구실 사진": "Lab Photos",
    "멤버 로그인": "Member Login", "로그인": "Log in", "로그아웃": "Log out",
    "마이페이지": "My Page", "스터디": "Study", "메시지": "Messages", "관리자": "Admin", "홈": "Home",
    "눌러서 멤버 로그인할 수 있어요": "Tap here for member login",
    // 홈: 히어로
    "한신대학교 심리학과 구훈정 교수 연구실은 인지행동치료와 트라우마 연구를 기반으로, AI 시대의 심리상담 교육과 실천을 탐구합니다.":
      "Prof. Hoonjung Koo's lab at Hanshin University builds on cognitive behavioral therapy and trauma research to explore counseling education and practice in the age of AI.",
    // 홈: 연구
    "여기서 함께하는 연구": "Research we do together",
    "연구실이 실제로 써 온 논문과 발표를 분야별로 넘겨 보세요.": "Swipe through the papers and presentations our lab has produced.",
    "학술지": "Journal", "학위논문": "Thesis", "포스터": "Poster", "출판": "Book", "학회발표": "Conference",
    "전체 성과 보기 →": "All publications →", "전체": "All", " 성과": " publications", " 보기 →": " →",
    "보기 →": "View →", "자세히 →": "Details →",
    // 성과 페이지
    "전체 성과": "All publications", "연도별 성과": "By year", "학술논문": "Journal articles", "저서": "Books",
    "학회 · 포스터 발표": "Conference & posters", "편": "", "성과 없음": "None", "연구 성과": "Publications",
    "이 분류의 성과가 아직 없습니다.": "Nothing in this category yet.",
    "면담": "Meeting", "이런 연구가 궁금하다면": "Curious about this research?",
    "교수님과 진학·연구 방향을 직접 이야기해 보세요.": "Talk with the professor about graduate study and research directions.",
    "교수님 면담 신청 ": "Request a meeting ", "교수님 면담 신청": "Request a meeting",
    // 홈: 사람들
    "함께 성장하는 사람들": "People growing together",
    "교수님과 대학원생이 함께 연구하고, 서로의 성장을 돕습니다.": "The professor and graduate students do research together and help each other grow.",
    "구성원 모두 보기 →": "Meet everyone →",
    "교수": "Professor", "석사과정": "M.A. student", "박사과정": "Ph.D. student", "학석사연계과정": "B.A.–M.A. track", "석박사통합과정": "M.A.–Ph.D. track",
    "석사 졸업": "M.A. graduate", "박사 졸업": "Ph.D. graduate", "졸업생": "Alumni", "일대원": "Graduate School", "정분대": "Grad. School of Psychoanalysis",
    // 홈: FAQ
    "자주 묻는 질문": "Frequently asked questions",
    "심리학 전공이 아니어도 지원할 수 있나요?": "Can I apply without a psychology degree?",
    "네, 다른 전공자도 지원할 수 있어요. 과정에 따라 선수과목 이수가 필요할 수 있어서, 면담에서 지금까지의 배경을 보고 준비할 것을 함께 정리해 드려요.":
      "Yes, applicants from other majors are welcome. Some programs require prerequisite courses, so in a meeting we look at your background and work out what to prepare.",
    "일반대학원과 정신분석대학원은 어떻게 다른가요?": "How do the Graduate School and the Graduate School of Psychoanalysis differ?",
    "두 과정은 수업 구성과 학위 성격이 달라요. 연구자의 길, 임상 실무, 상담 전문성 중 어디에 무게를 둘지에 따라 맞는 과정이 달라지니, 목표를 함께 이야기해 보고 정하는 걸 권해요.":
      "The two differ in coursework and in the nature of the degree. Which fits you depends on whether you lean toward research, clinical practice or counseling expertise, so we recommend deciding after talking through your goals.",
    "학석사연계과정은 무엇인가요?": "What is the combined B.A.–M.A. track?",
    "학부 재학 중에 대학원 과목을 미리 들어 석사 과정을 더 빨리 마칠 수 있는 과정이에요. 신청 시기와 조건은 학과 안내를 따르고, 면담에서 자세히 알려드려요.":
      "It lets undergraduates take graduate courses early and finish the master's degree sooner. Timing and requirements follow department guidelines; we explain the details in a meeting.",
    "일이나 수련과 병행할 수 있나요?": "Can I combine it with work or clinical training?",
    "과정마다 수업 시간과 연구 참여 기대 수준이 달라요. 지금 상황을 말씀해 주시면 현실적으로 가능한 방식을 같이 찾아봐요.":
      "Class schedules and expected research involvement vary by program. Tell us your situation and we will look for a realistic arrangement together.",
    "임상심리 수련이나 자격 준비와 연결되나요?": "Does it connect to clinical training or licensure?",
    "연구실은 임상 현장과 맞닿은 연구를 해요. 수련 기관 연계와 자격 준비 방법은 개인 진로에 따라 달라서 면담에서 안내해 드려요.":
      "Our research stays close to clinical practice. Training placements and licensure preparation depend on your career path, so we guide you in a meeting.",
    "장학금이나 연구에 참여할 기회가 있나요?": "Are there scholarships or chances to join research?",
    "학교 장학 제도와 함께, 연구실에서 진행 중인 프로젝트에 참여할 기회가 있어요. 진행 중인 프로젝트는 '연구' 메뉴에서 볼 수 있어요.":
      "Alongside university scholarships, you can join the lab's ongoing projects. See current projects under 'Research'.",
    "지원 전에 무엇을 준비하면 좋을까요?": "What should I prepare before applying?",
    "관심 있는 연구 주제 하나와, 그 주제에 끌린 이유를 정리해 오시면 대화가 훨씬 깊어져요. 관련 경험(봉사, 실습, 연구 보조)이 있다면 함께 알려주세요.":
      "Bring one research topic that interests you and why it draws you; the conversation goes much deeper. Tell us about related experience too (volunteering, practicum, research assistance).",
    "면담과 커피챗은 뭐가 다른가요?": "How do a meeting and a coffee chat differ?",
    "면담은 교수님과 진학·연구 방향을 이야기하는 자리이고, 커피챗은 재학생과 연구실 생활·수업·분위기를 편하게 묻는 자리예요.":
      "A meeting is for discussing graduate study and research with the professor; a coffee chat is a casual talk with current students about lab life, classes and atmosphere.",
    // 홈: Contact · 신청서
    "먼저 이야기 나눠요": "Let's talk first",
    "지원 전에 궁금한 것을 편하게 물어보세요.": "Ask anything you are curious about before applying.",
    "교수님 면담": "Meet the professor", "진학과 연구 방향을 교수님과 직접 이야기해요.": "Discuss graduate study and research directly with the professor.",
    "재학생 커피챗": "Coffee chat with students", "연구실 생활·수업·분위기를 재학생에게 편하게 물어보세요.": "Ask current students about lab life, classes and atmosphere.",
    "재학생 커피챗 신청": "Request a coffee chat",
    "보내기를 누르면 교수님께 보낼 메일이 채워진 채 메일 앱이 열려요.": "Press send and your mail app opens with a message to the professor already filled in.",
    "보내기를 누르면 연구실로 보낼 메일이 채워진 채 메일 앱이 열려요. 재학생이 답장으로 시간을 맞춰 드려요.": "Press send and your mail app opens with a message to the lab filled in. A student will reply to arrange a time.",
    "이름": "Name", "답장 받을 이메일": "Email for reply", "지금 소속·학년": "Current affiliation / year",
    "희망 대학원": "Preferred school", "희망 과정": "Preferred program", "관심 있는 연구 주제": "Research interests", "하고 싶은 이야기": "Your message",
    "일반대학원": "Graduate School", "정신분석대학원": "Graduate School of Psychoanalysis", "아직 모르겠어요": "Not sure yet",
    "석사": "Master's", "박사": "Ph.D.",
    "예: ○○대 심리학과 4학년": "e.g. Senior, Psychology, ○○ University", "예: 트라우마, 정서조절, AI 상담": "e.g. trauma, emotion regulation, AI counseling",
    "궁금한 점이나 면담에서 이야기하고 싶은 것을 자유롭게 적어 주세요.": "Tell us what you would like to ask or discuss.",
    "연구실 생활, 수업, 분위기 등 재학생에게 묻고 싶은 것을 적어 주세요.": "Tell us what you would like to ask current students: lab life, classes, atmosphere.",
    "취소": "Cancel", "메일로 보내기": "Send by email", "닫기": "Close", "저장": "Save",
    "메일 앱에서 보내기를 눌러 주세요": "Press send in your mail app",
    "Gmail로 보내기": "Send with Gmail", "내용 복사": "Copy text", "복사했어요": "Copied",
    "이름을 적어 주세요.": "Please enter your name.", "답장 받을 이메일을 확인해 주세요.": "Please check your email address.",
    "최신 소식": "Latest news", "이전 소식": "Previous", "다음 소식": "Next", "연구실 최신 소식": "Latest lab news", "소식 선택": "Choose a news item",
    "실적 종류": "Publication type", "계정 메뉴": "Account menu", "멤버 메뉴": "Member menu",
    // 공통
    "불러오는 중…": "Loading…", "다크 모드": "Dark mode", "라이트 모드": "Light mode",
    "연구 소개 보기": "About our research", "연구 성과": "Publications", "전체 연구 분야 →": "All research areas →",
    "전체 공지 보기 →": "All notices →", "전체 성과 보기": "All publications",
  };
  // 숫자가 들어가는 문장
  var RULES = [
    [/^지금 (\d+)명이 함께 연구하고 있어요\.$/, "$1 people are doing research here now."],
    [/^(\d+)명의 졸업생이 이 연구실을 거쳐 갔어요\.$/, "$1 alumni have passed through this lab."],
    [/^(.+) 외 (\d+)명$/, "$1 +$2"],
    [/^(\d+)편$/, "$1"],
    [/^(\d+)년 · (\d+)편$/, "$1 · $2"],
    [/^(.*) · 올해 (\d+)편$/, "$1 · $2 this year"],
  ];

  function tr(text) {
    var core = text.trim();
    if (!core || !/[가-힣]/.test(core)) return null;
    var out = DICT[core];
    if (out == null && DICT[text] != null) return DICT[text];
    if (out == null) {
      for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(core)) { out = core.replace(RULES[i][0], RULES[i][1]); break; }
    }
    if (out == null && core.indexOf(" · ") > 0) {       // "석사과정 · 일대원"처럼 가운뎃점으로 이은 말
      var parts = core.split(" · "), okAll = true;
      var mapped = parts.map(function (p) { var m = DICT[p]; if (m == null) okAll = false; return m; });
      if (okAll) out = mapped.join(" · ");
    }
    if (out == null) return null;
    return text.replace(core, out);
  }
  window.__t = function (s) { var r = tr(String(s)); return r == null ? s : r; };

  var ATTRS = ["placeholder", "aria-label", "title", "data-label"];
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { var t = tr(root.nodeValue); if (t != null && t !== root.nodeValue) root.nodeValue = t; return; }
    if (root.nodeType !== 1) return;
    var tag = root.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || root.getAttribute("translate") === "no" || root.classList.contains("roll-slot")) return;
    // 여러 조각으로 나뉜 글자는 data-en에 적어 둔 영어 문장으로 통째로 바꿈
    var whole = root.getAttribute("data-en");
    if (whole != null) { if (root.textContent !== whole) root.textContent = whole; return; }
    for (var a = 0; a < ATTRS.length; a++) {
      var v = root.getAttribute(ATTRS[a]);
      if (v) { var tv = tr(v); if (tv != null && tv !== v) root.setAttribute(ATTRS[a], tv); }
    }
    for (var c = root.firstChild; c; c = c.nextSibling) walk(c);
  }
  // 페이지가 그려지는 동안에도 바로바로 바꿔서 한국어가 먼저 비치는 시간을 줄임
  new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === "characterData") walk(m.target);
        else if (m.type === "attributes") walk(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  function start() {
    walk(document.body);
    if (document.title && /임상심리 연구실/.test(document.title)) document.title = "Hanshin University Clinical Psychology Lab | Prof. Hoonjung Koo";
  }
  if (document.body) start();
  document.addEventListener("DOMContentLoaded", start);
})();
