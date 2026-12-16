# toss.im 디자인 참고 자료 (작업용, 사이트 미반영)

수집일: 2026-12-16 · 대상: https://toss.im (ko-KR) · 도구: Playwright + Chromium
이 폴더는 **참고용**입니다. 사이트 코드에서 참조하지 마세요. 토스 폰트·이미지·문구를 그대로 쓰지 말고 *느낌*만 가져가세요.

## 파일 목록

| 경로 | 내용 |
|---|---|
| `mobile/01–32.jpg` | 402×874 (iPhone UA, touch) 0.8 뷰포트씩 스크롤하며 각 900ms 대기 후 캡처 |
| `desktop/01–71.jpg` | 1440×900, 같은 방식 (데스크톱은 스크롤 고정 섹션이 많아 페이지 높이 약 51,000px) |
| `mobile-full.jpg`, `desktop-full.jpg` | 전체 페이지 한 장 (고정/핀 섹션 때문에 full-page 캡처는 일부 겹쳐 보일 수 있음 → 분할 캡처를 우선 참고) |
| `mobile-scroll.webm` | 모바일 위→아래 약 25초 천천히 스크롤 녹화 (4.4 MB) |
| `mobile-dark-01.jpg` | `colorScheme: dark` 첫 화면 → **다크 모드 없음** (라이트와 동일하게 렌더) |
| `toss.html`, `css/*.css` | 원본 HTML, 로드되는 CSS 11개 (Next.js + vanilla-extract 해시 클래스) |
| `css-variables.txt` | `:root`에 정의된 CSS 변수 전체 257개 |
| `data/*.json`, `data/*.js` | page.evaluate 원시 추출 결과와 사용한 스크립트 |

참고: 이 환경에서 `framerusercontent.com`, `api-public.toss.im` 요청이 네트워크 정책으로 차단됐습니다. 캡처를 보면 대부분의 이미지와 영상은 정상적으로 렌더됐고, 빠진 것은 일부 보조 에셋 정도로 보입니다.

---

## 요약 (먼저 읽을 것)

**레이아웃 리듬.** 페이지가 "섹션 하나 = 화면 하나에 메시지 하나"로 짜여 있습니다. 모바일 섹션은 세로 패딩이 160px(데스크톱 200px/100px)이고, 섹션마다 **크고 굵은 2–3줄 헤드라인 → 회색 본문 1–2줄 → 작은 알약형 버튼** 순서가 반복됩니다. 그 아래에 둥근 회색 카드(라운드 32px) 안에 그림자가 진 UI 목업이 들어갑니다. 데스크톱은 거의 모든 섹션이 `position: sticky; top:0; height:100vh`로 **고정된 채, 스크롤하면 내용만 바뀌는** 연출입니다(부모 높이 2,250–9,300px). 흰 배경 → 연회색(#F3F3F3) 섹션 → 검정 섹션(증권, 매장 결제) → 남색 그라데이션 푸터 순서로, 후반부로 갈수록 어두워집니다.

**헤드라인 쓰는 법.** 짧은 구절 2–3줄을 일부러 줄바꿈합니다(`white-space: pre-line`, `word-break: keep-all`). 해요체/평서체로 혜택을 말하고, 끝에 마침표를 찍기도 하고 생략하기도 합니다. 숫자를 자주 씁니다. 실제 예:

- 「금융부터 일상까지 / 마침내 / 토스 하나로」 (히어로)
- 「자산을 관리하는 일은 / 한껏 단순하게」
- 「몇 번만 누르면 / 끝나는 송금」
- 「공부할 필요 없이 / 누구나 금융 전문가로」
- 「수많은 [대출·카드·보험] 앞에서 망설임은 사라지고」 (단어가 회전하는 롤링 텍스트)
- 「매달 800만명이 방문하는 / 또 하나의 강력한 상권, / 토스쇼핑.」
- 「안정적인 현금 흐름을 위해 / 구매가 확정되면 / 2일 안에 정산해드려요.」
- 「토스의 3,000만 고객이 / 내 고객이 될 때까지」
- 「매장에서 결제할 땐 / 페이스페이로.」, 「토스가 바꾼 일상」
- 하위 카드 제목(h3, 18–20px/600–700)도 2줄 문장형: 「지금 바로 받을 수 있는 / 대출 금리와 한도만 보여드려요」

**따라 하면 같은 느낌이 나는 특징 10가지**

1. **폰트 하나, 굵기 대비.** 모든 글자가 Toss Product Sans(대체: Pretendard)이고, 헤드라인은 700, 본문은 400입니다. 헤드라인 자간은 −2%(`letter-spacing: -0.02em`), 행간은 약 1.28입니다.
2. **문장형 헤드라인을 의도적으로 줄바꿈**하고 `word-break: keep-all`로 어절 단위를 지킵니다. 큰 제목은 가운데, 기능 설명 블록은 왼쪽 정렬입니다.
3. **잉크색 3단계.** 제목 #1C1F25(rgb 28,31,37), 보조 제목 #333840, 본문 #727780(rgb 114,119,128) 또는 #4E535C를 씁니다. 순수 검정은 쓰지 않습니다.
4. **포인트 컬러는 토스 블루 #3182F6 하나**(hover/진한 톤 #1B64DA·#2272EB, 옅은 배경 #E8F3FF). 빨강 #F04452는 수치(하락·경고)에만 씁니다.
5. **아주 큰 라운드.** 섹션 카드는 32px(데스크톱 36–40px), 목업 이미지는 19–20px, 버튼은 완전한 알약형(radius 136px/100px)입니다. 히어로 영상도 화면 가장자리에서 16px 띄우고 라운드를 줍니다.
6. **연회색 카드 위에 떠 있는 흰 목업.** 카드 배경 #F2F4F6에 목업 bg rgba(251,251,252,.9)를 얹고, 다층 그림자를 줍니다: `0 8px 17px rgba(99,109,131,.10), 0 31px 31px rgba(99,109,131,.09), 0 69px 42px rgba(99,109,131,.05), 0 123px 49px rgba(99,109,131,.01)`. 데스크톱 큰 카드는 `0 24px 60px -30px rgba(0,27,55,.1), 0 28px 120px -12px rgba(0,27,55,.1)`.
7. **고스트 알약 버튼 + 원형 화살표.** 높이 48px, 왼쪽 패딩 18px, 배경 `rgba(7,25,76,.05)`, 14–16px/600, 오른쪽에 검정 원 안의 흰 → 아이콘이 붙습니다. hover하면 글자가 한 글자씩 위로 빠지고 아래에서 다시 올라옵니다(blur+translateY 16px).
8. **스크롤 등장 모션.** 요소가 `opacity 0, translateY(80–120px)`에서 `opacity 1, translateY(0)`으로 올라옵니다. 헤드라인은 **단어 단위로** `translateY(24px)+blur`에서 하나씩 올라옵니다(stagger). 반대로 히어로 문구는 스크롤하면 위로(−40px) 흩어지며 사라집니다.
9. **스크롤에 고정된 스토리텔링 섹션**(데스크톱). sticky 100vh 무대에서 탭(내 자산 모아보기 / 관리하기 / 매일 이자 받기 / 외화 환전하기)이 스크롤에 따라 활성화되고(비활성 탭은 글자 opacity 0.2), 이미지가 크로스페이드됩니다. Lenis 부드러운 스크롤도 씁니다.
10. **숨었다 나타나는 반투명 헤더.** 맨 위에서는 투명합니다. 아래로 스크롤하면 `translateY(-64px)`로 숨고, 위로 스크롤하면 `rgba(255,255,255,.75)` + `backdrop-filter: blur(20px)`로 다시 나타납니다(0.4s ease). 그림자나 테두리는 없습니다.

---

## 1. CSS 변수와 폰트

- `:root` 변수 257개는 모두 사내 컴포넌트 크기 토큰입니다(`--pc-component-height-*`, `--pc-font-size-*`, `--pc-tight-component-height-*`). 높이별 패딩·라운드·아이콘 크기가 들어 있습니다. **색상 토큰은 :root에 없고** 해시 클래스에 직접 박혀 있습니다. 전체 목록은 `css-variables.txt`를 보세요.
  - 예: `--pc-component-height-24_border-radius: 6px`, `--pc-font-size-12_line-height: 1.334`, `--pc-font-size-11_line-height: 1.273`
- CSS에 쓰인 색상 빈도 상위 (전체 CSS 기준):
  `#3182f6`(60) · `rgba(0,27,55,.1)`(57, 그림자) · `rgba(2,32,71,.05)`(55, 그림자) · `#fff` · `#e8f3ff`(29) · `#f04452`(28) · `rgba(0,23,51,.02)` · `#4e5968`(26) · `#f2f4f6`(23) · `rgba(0,29,58,.18)` · `#6b7684` · `rgba(0,12,30,.8)` · `#333d4b` · `#d1d6db` · `#b0b8c1` · `#8b95a1` · `#1b64da` · `#2272eb` · `#e42939`
  → 토스 그레이 스케일: **#191F28 / #333D4B / #4E5968 / #6B7684 / #8B95A1 / #B0B8C1 / #D1D6DB / #E5E8EB / #F2F4F6**
- 쓰인 backdrop-filter: `blur(20px)` ×10, `blur(30px)` ×6, `blur(10px)` ×4
- `@font-face`
  - **Toss Product Sans OTF**: 400/500/600/700/800 (Regular/Medium/Semibold/Bold/Extrabold)
    `https://static.toss.im/assets/toss-im/font/TossProductSansOTF-{Regular|Medium|Semibold|Bold|Extrabold}.woff2` (+ .otf). 토스 전용 폰트이므로 사용하지 말고 **Pretendard**로 대체하세요.
  - **Geist Mono** 400 (Next.js `_next/static/media/*.woff2`, 유니코드 범위별 분할). 섹션 위의 영문 라벨("Toss Shopping", "Toss Ads", "Toss payments")에만 씁니다.
- body: `font-family: "Toss Product Sans OTF", sans-serif`. 배경은 흰색이고 다크 모드는 없습니다.

## 2. 섹션별 타이포·여백 (모바일 402 / 데스크톱 1440)

### 타입 스케일 (실측)

| 역할 | 모바일 | 데스크톱 | 색 |
|---|---|---|---|
| 히어로 h2 | 40px / 700 / lh 46px / center | **80px / 700 / lh 96px** | #fff (영상 위) |
| 섹션 h2 (대) | 36px / 700 / lh 46.08 (1.28) / ls −0.72px | 48px / 700 / lh 61.44 (1.28) / ls −0.96px | rgb(28,31,37) |
| 영상 위 h2 (송금) | 24px / 700 / lh 33.6 / ls −0.48 | 40px / 700 / lh 56 / ls −0.8 | #fff |
| 서브 헤드 (p) | 28px / 700 / lh 39.2 (1.4) / ls −0.56 | 32px / 700 / lh 44.8 / ls −0.64 | rgb(28,31,37) |
| 비즈니스 h2 (쇼핑) | 28px / 700 / lh 40.6 | 28px / 700 / lh 39.2 / ls −0.56 | rgb(51,56,64) |
| 카드 제목 h3 | 18px / 600 / lh 26.64 (1.48) / ls −0.36 | 20px / 700 / lh 29.6 / ls −0.4 | rgb(51,56,64) |
| 데스크톱 탭 제목 | — | 20px / 700, 비활성 색 rgba(51,56,64,.2), 활성 rgb(51,56,64) | |
| 본문 p | 16px / 400 / lh 25.6 (1.6) / ls −0.32 | 동일 | rgb(114,119,128) 또는 rgb(78,83,92) |
| 섹션 라벨 (위 eyebrow) | Geist Mono 14px / 400 / lh 22.4 | 16px | rgb(78,83,92) |
| 버튼 텍스트 | 14px / 600 | 16px / 600 | rgb(28,31,37) |
| 푸터 큰 문구 | 24px / 700 / lh 33.6 | 28px / 700 / lh 39.2 | rgba(255,255,255,.89) |
| 푸터 링크 | 14px / 600 (회사 링크), 14px / 500 (약관) | 16px / 600 | rgba(255,255,255,.75) / .6 |

규칙: **자간 = −0.02em**(모든 크기에서 font-size × −0.02), 제목 행간은 약 1.28–1.4, 본문 행간 1.6, 어디서나 `word-break: keep-all`.

### 섹션 순서 (모바일 기준 y 좌표, 캡처 번호)

1. **히어로** (mobile/01, desktop/01): 풀블리드 영상이 좌우·상단 16px 띄운 채 radius 32px로 들어가고, 하단에 흰 헤드라인 3줄이 있습니다. 데스크톱은 한 줄 80px로 단어 간격을 넓게 벌립니다. 영상은 스크롤하면 `scale(1.2)→1`, 헤드라인은 `opacity 1→0, translateY(0→-40px)`로 사라집니다. 데스크톱 왼쪽에는 섹션 진행 인디케이터(fixed, 가는 가로선 11개, 활성은 길고 검정)가 있습니다.
2. **송금 카드** (mobile/02): 362×460 카드(radius 32, overflow hidden), 손+폰 사진 위에 흰 텍스트 「몇 번만 누르면 끝나는 송금」을 얹습니다. 데스크톱은 100vh sticky로 화면을 가득 채우고 사진이 위아래로 갈라지며(translateY ±752px) 다음 섹션이 드러납니다.
3. **자산 관리** 「자산을 관리하는 일은 한껏 단순하게」 (mobile/03–06, desktop): 모바일은 세로 리스트입니다. 항목마다 회색 카드(#F2F4F6, 362×281, r32) 안에 흰 목업(r19, 다층 그림자), 아래에 h3 + 본문 + 알약 버튼(「내 자산」, 「토스뱅크」)이 이어집니다. 데스크톱은 왼쪽에 h2 + 탭 4개(20px/700), 오른쪽에 목업을 둔 sticky 구성입니다.
4. **금융 전문가** 「공부할 필요 없이 누구나 금융 전문가로」 (mobile/06–10): 패딩 160px 20px(데스크톱 200px 48px 100px), 가운데 정렬입니다. 롤링 텍스트 「수많은 [대출/카드/보험] 앞에서 망설임은 사라지고」가 있고, 카드 3개(대출·카드·보험)가 `translateY(120px)`에서 올라옵니다. 이어서 **검정 카드**(증권 AI, 주식 모으기, 커뮤니티)가 붉은 차트와 함께 나옵니다.
5. **쇼핑** 「매일 하는 쇼핑도 이제는 토스로」, 「상품 판매와 정산 이것마저도 토스로」 (mobile/13–17): 밝은 회색 배경, 상품 사진 카드입니다. 라벨은 "Toss Shopping"(Geist Mono)입니다. 막대그래프가 스크롤에 따라 차오르며(높이 0→값, opacity 0→1, 순차 delay) 「매달 800만명이 방문하는…토스쇼핑.」으로 이어집니다.
6. **광고** (mobile/18–20): `background: #F3F3F3`, 라벨 "Toss Ads", 「토스의 3,000만 고객이 내 고객이 될 때까지」. 점으로 된 3D 곡면 그래픽(주황/빨강)이 있습니다. 본문 16px rgb(78,83,92), 버튼, 그리고 영상 카드(1000×650, r32)가 이어집니다.
7. **결제(Toss payments)** 「함께 매출을 만드는 든든한 비즈니스 파트너로서」 (mobile/21–22): 왼쪽 정렬이고, 단어가 blur에서 선명해지며 등장합니다.
8. **매장/사장님** 「금융과 일상을 품고, 이제는 사장님 곁으로」 (mobile/23–27): **검정 배경**(#000), padding 38px 20px 0, 카드 362×420 r32, 작은 칩 라벨(r40, 테두리), 단말기·모니터 사진, 「매장에서 결제할 땐 페이스페이로.」
9. **토스가 바꾼 일상** (mobile/28–29): 검정에서 남색·하늘색으로 넘어가는 세로 그라데이션 위에 사진 콜라주(라운드 사진 4장)를 둡니다.
10. **글로벌/브랜드 클로징** (mobile/30): 「전 세계 어디서든 마침내 토스 하나로…」, 점묘 지구본 그래픽, 남색 그라데이션.
11. **푸터** (mobile/31–32): 배경이 같은 남색→연보라 그라데이션입니다(footer 자체는 투명이고 부모가 칠함). 「금융부터 일상까지 마침내 토스 하나로.」(24–28px/700, 흰색 89%), 아코디언 링크 그룹(토스 계열사, 토스팀 이야기, 서비스 이용 안내…, 흰색 75%), 사업자 정보·약관(14px/500, 흰색 60%), 맨 아래에 거대한 반투명 "All in one App" 워드마크가 있습니다. 푸터 상단 패딩은 데스크톱 648px, 모바일 402px로 그라데이션이 길게 이어집니다.

### 버튼 (알약형 "arrow-button")
```
height: 48px; padding: 11px 0 11px 18px (오른쪽엔 원형 아이콘);
border-radius: 136px; background: rgba(7,25,76,.05); (hover시 background-color .2s ease)
font: 600 14px/22.4px (데스크톱 16px/25.6px); color: rgb(28,31,37); letter-spacing: -0.02em;
아이콘: 검정 원(약 28–32px) 안에 흰 → 화살표
hover: 각 글자 span이 opacity 1→0 / translateY(0→-16px), 복제본이 translateY(16px)→0 으로 올라옴 (글자별 stagger, blur 포함)
```
헤더 "앱 다운로드" 버튼(데스크톱)은 배경 rgba(7,25,76,.05), radius 12px 정도의 작은 둥근 사각형이고 16px/500입니다.

### 카드/이미지 컨테이너
| 용도 | radius | shadow | 배경 |
|---|---|---|---|
| 섹션 카드 (모바일) | 32px | none | #F2F4F6 / #F5F5F5 |
| 섹션 카드 (데스크톱 큰 것) | 36–40px | `0 24px 60px -30px rgba(0,27,55,.1), 0 28px 120px -12px rgba(0,27,55,.1)` 또는 `0 68px 120px rgba(3,31,63,.09)` | |
| 떠 있는 흰 목업 | 19–20px | 다층 `rgba(99,109,131, .10/.09/.05/.01)` (위 특징 6번) | rgba(251,251,252,.9) |
| 작은 위젯 카드 | 27–31px | `0 12px 40px -14px rgba(3,31,63,.09)` | #fff / rgba(255,255,255,.7) |
| 영상 카드 | 32px | none | — |
| 칩/라벨 | 20–40px | none | 반투명 + 1px 테두리 rgba(78,77,76,.44) |

간격(gap) 실측: 카드 리스트 사이 60px, 텍스트 블록 안 8/12/14/16/24px, 버튼 위 24px. 모바일 좌우 거터는 20px(카드 폭 362 = 402 − 2×20)입니다. 데스크톱 nav 좌우 패딩은 108px입니다.

## 3. 헤더 / 내비

- 데스크톱: `div._1wyxn10` `position: fixed; top: 0; height: 64px`. 안쪽 nav는 padding `0 108px`이고 로고 왼쪽, 메뉴 가운데(서비스·비즈니스·회사소개·뉴스룸·채용, 16px/500, rgb(51,56,64)), 오른쪽에 KOR 드롭다운 + 「앱 다운로드」가 있습니다.
  - 맨 위: 배경 투명, blur 없음
  - 아래로 스크롤: `transform: translateY(-64px)`로 숨김
  - 위로 스크롤: 클래스 `_1wyxn12`가 붙으며 `background: rgba(255,255,255,.75); backdrop-filter: blur(20px)`
  - transition: `background-color, backdrop-filter .4s ease`(nav는 .3s). 그림자·하단 보더는 없습니다.
- 모바일: `div._1dl9ag80` fixed 56px 바에 로고와 햄버거(☰)를 둡니다. 스크롤하면 스크린샷처럼 반투명 흰 배경이 들어가고(데스크톱과 같은 .75 + blur), 메뉴는 전체 화면 패널입니다.

## 4. 모션 (실측)

**스크롤 진입 (JS 인라인 스타일, framer-motion류. IntersectionObserver/scroll 진행도 기반)**
| 대상 | 시작 → 끝 |
|---|---|
| 리스트 아이템·카드 (`li.sktwvi3`, `div._1bxz3zh3`) | opacity 0 → 1, translateY(80px) → 0 |
| 금융 카드 (`.finance-card-item`, `.invest-card-item`) | opacity 0 → 1, translateY(120px) → 0 |
| 서브 헤드 p (`subtitle1/2`) | opacity 0 → 1, translateY(40px) → 0 |
| 헤드라인 단어 (`span.rjjjx71`, 단어별) | opacity 0 → 1, translateY(24px) → 0, filter blur → 0 (stagger) |
| 히어로 문구 (`.hero-line/.hero-word`) | 스크롤 시 opacity 1 → 0, translateY(0 → -40px) |
| 히어로 영상 | scale(1.2) → 1 (opacity .3s ease) |
| 쇼핑 막대 그래프 | height 0 → 값, opacity 0 → 1, 막대마다 transition-delay 0.08s씩 증가 (0, .08, .16, .24, .32, .40, .48s) |
| 데스크톱 대형 이미지 (`_1qfyx5k3`) | scale 0.75 → 0.83 등, 스크롤 진행도에 연동 (parallax) |
| 송금 섹션 (데스크톱) | 위·아래 패널이 translateY(∓752px)로 갈라짐 |

**CSS transition 목록 (사용 빈도순)**
- `height .4s cubic-bezier(.175,.885,.32,1.1), background-color .3s ease, opacity .4s ease` — 그래프 막대 (`_74gl4oj` → 클래스 `_74gl4ok` 추가로 활성화; 79–116회 토글 관찰)
- `color .15s ease` — 링크/메뉴 글자
- `background-color .2s ease` — 알약 버튼 hover
- `opacity .3s ease, transform .3s cubic-bezier(.34,1.56,.64,1), bottom .8s cubic-bezier(.45,.05,.55,.95)` — 툴팁/말풍선 (`_74gl4oe` + `_74gl4of`)
- `width .3s cubic-bezier(.34,1.56,.64,1)` — 진행 바
- `color, font-weight .3s ease` — 탭 활성화
- `padding-bottom .5s cubic-bezier(.25,.46,.45,.94)` — 데스크톱 탭 아코디언(활성 탭 아래 설명이 펼쳐짐)
- `transform .3s cubic-bezier(.4,0,.2,1)`, `opacity/transform .25s cubic-bezier(.4,0,.2,1)` — 메뉴/드롭다운
- `animation: m2bvsb0 2s ease-out infinite` — 차트 위 펄스 점
- 데스크톱: 32×32 아이콘들이 스크롤에 따라 `rotate()`가 계속 바뀜(3D 곡면 점 그래픽, 스크롤 연동)
- **자주 쓰는 easing**: 튀는 `cubic-bezier(.34,1.56,.64,1)`(오버슈트), 부드러운 `cubic-bezier(.4,0,.2,1)`, 스프링 느낌 `cubic-bezier(.175,.885,.32,1.1)`. 시간은 .15–.4s가 대부분입니다.

**고정/핀 섹션 (데스크톱 sticky top:0, 100vh)**: 부모 높이 2,250 / 2,581 / 2,700 / 2,900 / 4,500 / 4,752 / 4,838 / 5,850 / 8,550 / 9,300px. 즉 섹션마다 2.5–10 화면 분량을 스크롤하는 동안 무대가 고정되고 내용이 진행도에 따라 바뀝니다. 왼쪽에는 섹션 진행 인디케이터 `nav._1us5cvn2`(fixed, top 450px)가 있습니다. 모바일은 핀이 거의 없고(`_1wr7bfo2` 광고 섹션 하나만 sticky), 대부분 세로로 쌓은 뒤 등장 애니메이션만 줍니다.

**부드러운 스크롤**: 데스크톱 `<html class="lenis">`로 Lenis를 씁니다(모바일은 네이티브). GSAP 전역 객체는 없습니다.

## 5. 우리 랩 홈페이지에 옮길 때 권장 수치 (요약)

```css
:root{
  --ink-900:#191F28; --ink-800:#333D4B; --ink-600:#4E5968; --ink-500:#6B7684; --ink-400:#8B95A1;
  --line:#E5E8EB; --surface:#F2F4F6; --blue:#3182F6; --blue-dark:#1B64DA; --blue-50:#E8F3FF; --red:#F04452;
  --radius-card:32px; --radius-mock:20px; --radius-pill:999px;
  --shadow-float:0 8px 17px rgba(99,109,131,.10),0 31px 31px rgba(99,109,131,.09),0 69px 42px rgba(99,109,131,.05);
  --ease-out:cubic-bezier(.4,0,.2,1); --ease-pop:cubic-bezier(.34,1.56,.64,1);
}
body{font-family:Pretendard,-apple-system,sans-serif;word-break:keep-all;letter-spacing:-0.02em;color:var(--ink-900)}
h2{font-weight:700;font-size:clamp(36px,4.2vw,48px);line-height:1.28;white-space:pre-line}
p{font-size:16px;line-height:1.6;color:#727780}
section{padding:160px 20px}            /* 데스크톱 200px 48px */
.reveal{opacity:0;transform:translateY(80px);transition:opacity .8s var(--ease-out),transform .8s var(--ease-out)}
.reveal.in{opacity:1;transform:none}
header{position:fixed;height:64px;transition:transform .4s ease,background-color .4s ease}
header.scrolled{background:rgba(255,255,255,.75);backdrop-filter:blur(20px)}
header.hide{transform:translateY(-100%)}
```
