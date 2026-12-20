// Koo Lab 로고 (WebGL) — 곡선으로 펼친 진주빛 책장 6장
//
// - img/logo-koo.svg와 같은 모양을 실제 3D 곡면으로 그려 빛·비침을 자연스럽게
//   · 책장 6장이 책등(세로축)에서 부채처럼 열림. 책등 쪽은 앞으로 들렸다가 바깥으로 갈수록 평평
//   · 진주 새틴 색(라벤더 → 하늘, 바깥 아래 옅은 살구), 반투명으로 겹침이 비침, 넓고 부드러운 빛
// - 상단 바 로고(img.brand-mark): SVG를 먼저 보여 주고 WebGL이 되면 캔버스로 바꿈.
//   책장이 천천히 숨 쉬듯 살짝 여닫히고, 진주빛 그라데이션이 책장을 따라 흐름 (화면에 보일 때만, 탭이 숨으면 멈춤)
// - PC 푸터(.tf-logo): 큰 로고도 같은 방식
// - WebGL이 없거나 '동작 줄이기' 설정이면 SVG 그대로
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function persp(f, a, n, fa) { var t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]; }
  function mul(a, b) { var o = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) for (var k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; }
  function rx(t) { var c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function ry(t) { var c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  function tr(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }

  var VS = "attribute vec3 p; attribute vec3 n; attribute vec2 uv;" +
    "uniform mat4 P, V, W; varying vec3 vn; varying vec3 vp; varying vec2 vuv;" +
    "void main(){ vec4 w = W * vec4(p,1.0); vp = w.xyz; vn = mat3(W) * n; vuv = uv; gl_Position = P * V * w; }";
  // uv.x: 책등 0 → 바깥 1, uv.y: 아래 0 → 위 1
  var FS = "precision highp float; varying vec3 vn; varying vec3 vp; varying vec2 vuv;" +
    "uniform vec3 cam; uniform vec3 cA; uniform vec3 cB; uniform float alpha; uniform float time; uniform float pid; uniform float onLight;" +
    "void main(){" +
    " vec3 N = normalize(vn); vec3 Vd = normalize(cam - vp); if (dot(N, Vd) < 0.0) N = -N;" +
    " vec3 L = normalize(vec3(-0.55, 0.75, 0.65));" +
    " float d = max(dot(N, L), 0.0); float nv = max(dot(N, Vd), 0.0);" +
    // 흐르는 그라데이션: 색이 책장을 따라 천천히 밀려가고, 라벤더 → 하늘 → 살구 물결이 지나감
    " float flow = vuv.x * 0.6 + (1.0 - vuv.y) * 0.55 + 0.28 * sin(time * 0.7 + vuv.x * 2.4 + vuv.y * 1.6 + pid * 0.9);" +
    " vec3 base = mix(cA, cB, clamp(flow, 0.0, 1.0));" +
    " float w = 0.5 + 0.5 * sin(6.2832 * (vuv.x * 0.55 + vuv.y * 0.35) - time * 0.9 + pid * 0.5);" +
    " vec3 tint = mix(vec3(0.80, 0.72, 1.0), vec3(1.0, 0.84, 0.78), smoothstep(0.35, 1.0, w));" +
    " base = mix(base, base * tint * 1.12, 0.35 * smoothstep(0.2, 1.0, w));" +
    " base = mix(base, vec3(1.0, 0.84, 0.76), smoothstep(0.55, 1.0, vuv.x) * smoothstep(0.6, 0.0, vuv.y) * 0.45);" +   // 바깥 아래 살구빛
    " base *= mix(0.86, 1.0, smoothstep(0.0, 0.45, vuv.x));" +                                                           // 책등 쪽 옅은 그늘
    " vec3 col = base * (0.9 + 0.14 * d);" +
    " float sheen = pow(max(dot(reflect(-L, N), Vd), 0.0), 6.0);" +                                                       // 넓고 부드러운 광택
    " col += vec3(1.0) * sheen * 0.16 + vec3(0.94, 0.95, 1.0) * pow(1.0 - nv, 3.0) * 0.18;" +
    " float edge = max(smoothstep(0.955, 1.0, vuv.x), max(smoothstep(0.04, 0.0, vuv.y), smoothstep(0.96, 1.0, vuv.y)));" +
    " col = mix(col, min(base * 1.12 + 0.06, vec3(1.0)), edge * 0.7);" +
    " col = mix(col, col * vec3(0.86, 0.86, 0.95), onLight * 0.6);" +
    " float a = alpha * (0.9 + 0.1 * pow(1.0 - nv, 2.0)) * mix(1.0, 1.32, onLight); a = mix(a, min(1.0, a + 0.25), edge);" +
    " gl_FragColor = vec4(min(col, vec3(1.0)) * a, a); }";

  // 책장 6장: 뒤(덜 열림·넓음) → 앞(많이 들림). side -1 왼쪽, +1 오른쪽
  // open: 책등에서 나가는 방향(0 = 옆으로 평평, π/2 = 정면으로 들림), w 폭, h 높이, y 아래 위치
  var PAGES = [
    { side: -1, open: 0.3, w: 0.98, h: 1.0, cA: [0.86, 0.82, 1.0], cB: [0.66, 0.80, 1.0], a: 0.5 },
    { side: 1, open: 0.3, w: 0.98, h: 1.0, cA: [0.70, 0.64, 1.0], cB: [0.47, 0.68, 1.0], a: 0.56 },
    { side: -1, open: 0.7, w: 0.92, h: 1.0, cA: [0.80, 0.75, 1.0], cB: [0.58, 0.75, 1.0], a: 0.6 },
    { side: 1, open: 0.7, w: 0.92, h: 1.0, cA: [0.58, 0.50, 1.0], cB: [0.33, 0.58, 1.0], a: 0.66 },
    { side: -1, open: 1.08, w: 0.86, h: 1.0, cA: [0.74, 0.67, 1.0], cB: [0.50, 0.70, 1.0], a: 0.7 },
    { side: 1, open: 1.08, w: 0.86, h: 1.0, cA: [0.45, 0.38, 0.95], cB: [0.20, 0.47, 0.96], a: 0.8 },
  ];

  // 책장 하나 — 펼쳐 놓은 책을 앞에서 보는 모습: 책등은 화면 안쪽(z)으로 뻗고,
  // 책장은 책등에서 좌우로 올라감. 책등 쪽은 더 서 있다가(bend) 바깥으로 갈수록 눕는 곡선
  function pageMesh(pg, breathe) {
    var U = 28, Vn = 10, pos = [], nor = [], uv = [], idx = [];
    var open = pg.open + breathe, bend = 0.5;
    var cx = [0], cy = [0], x = 0, y = 0;
    for (var i = 1; i <= U; i++) {
      var u = (i - 0.5) / U, phi = open + bend * (1 - u) * (1 - u);
      x += Math.cos(phi) * pg.w / U; y += Math.sin(phi) * pg.w / U;
      cx.push(x); cy.push(y);
    }
    for (i = 0; i <= U; i++) {
      var tx = cx[Math.min(i + 1, U)] - cx[Math.max(i - 1, 0)], ty = cy[Math.min(i + 1, U)] - cy[Math.max(i - 1, 0)];
      var l = Math.hypot(tx, ty) || 1, nx = -ty / l, ny = tx / l;
      for (var j = 0; j <= Vn; j++) {
        var v = j / Vn;
        pos.push(pg.side * cx[i], cy[i], -v * pg.h); nor.push(pg.side * nx, ny, 0); uv.push(i / U, v);
      }
    }
    for (i = 0; i < U; i++) for (j = 0; j < Vn; j++) { var A = i * (Vn + 1) + j, B = A + Vn + 1; idx.push(A, B, A + 1, B, B + 1, A + 1); }
    return { pos: pos, nor: nor, uv: uv, idx: idx };
  }

  // 지금 화면이 어두운 테마인지 (테마 버튼 · 기기 설정)
  function isDark() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t) return t === "dark";
    return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  }

  function mount(canvas, opts) {
    var gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var cssW = canvas.clientWidth || opts.size, cssH = canvas.clientHeight || opts.size;
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
    // 반투명 겹침을 올바르게: 색은 미리 곱한(premultiplied) 값으로 쌓음
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var loc = { p: gl.getAttribLocation(pr, "p"), n: gl.getAttribLocation(pr, "n"), uv: gl.getAttribLocation(pr, "uv") };
    var bufs = PAGES.map(function () { return { p: gl.createBuffer(), n: gl.createBuffer(), uv: gl.createBuffer(), i: gl.createBuffer(), count: 0 }; });
    var camZ = opts.camZ || 4.2;
    gl.uniformMatrix4fv(gl.getUniformLocation(pr, "P"), false, persp(0.55, canvas.width / canvas.height, 0.1, 20));
    gl.uniformMatrix4fv(gl.getUniformLocation(pr, "V"), false, tr(0, 0.05, -camZ));
    gl.uniform3f(gl.getUniformLocation(pr, "cam"), 0, 0, camZ);
    var uW = gl.getUniformLocation(pr, "W"), uA = gl.getUniformLocation(pr, "cA"), uB = gl.getUniformLocation(pr, "cB"), uAl = gl.getUniformLocation(pr, "alpha");
    var uT = gl.getUniformLocation(pr, "time"), uP = gl.getUniformLocation(pr, "pid"), uL = gl.getUniformLocation(pr, "onLight");
    function put(buf, data, el) { gl.bindBuffer(el ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, buf); gl.bufferData(el ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, el ? new Uint16Array(data) : new Float32Array(data), gl.DYNAMIC_DRAW); }
    function draw(t) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uL, opts.onDark || isDark() ? 0 : 1);
      // 위에서 살짝 내려다보고, 아주 천천히 좌우로
      var world = mul(rx(0.82), ry(0.1 * Math.sin(t * 0.45)));
      gl.uniformMatrix4fv(uW, false, mul(world, tr(0, -0.42, 0.5)));
      PAGES.forEach(function (pg, k) {
        var breathe = 0.05 * Math.sin(t * 0.9 + k * 0.6);
        var m = pageMesh(pg, breathe), b = bufs[k];
        put(b.p, m.pos); put(b.n, m.nor); put(b.uv, m.uv); put(b.i, m.idx, true); b.count = m.idx.length;
        [[b.p, loc.p, 3], [b.n, loc.n, 3], [b.uv, loc.uv, 2]].forEach(function (x) { gl.bindBuffer(gl.ARRAY_BUFFER, x[0]); gl.enableVertexAttribArray(x[1]); gl.vertexAttribPointer(x[1], x[2], gl.FLOAT, false, 0, 0); });
        gl.uniform3fv(uA, pg.cA); gl.uniform3fv(uB, pg.cB); gl.uniform1f(uAl, pg.a); gl.uniform1f(uT, t); gl.uniform1f(uP, k);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i);
        gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_SHORT, 0);
      });
    }
    return draw;
  }

  function animate(el, draw) {
    var t0 = performance.now();
    // 테마를 바꾸면(밝게 ↔ 어둡게) 멈춘 그림도 다시 그림
    new MutationObserver(function () { draw((performance.now() - t0) / 1000); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    if (reduce || !("IntersectionObserver" in window)) { draw(1.2); return; }
    var on = false, raf = 0;
    var last = 0;
    // 초당 30장만 그려 배터리 아끼기
    function loop(now) { if (now - last > 32) { last = now; draw((now - t0) / 1000); } raf = on && !document.hidden ? requestAnimationFrame(loop) : 0; }
    function kick() { if (on && !raf && !document.hidden) raf = requestAnimationFrame(loop); }
    new IntersectionObserver(function (es) { on = es[0].isIntersecting; kick(); }).observe(el);
    document.addEventListener("visibilitychange", kick);
    draw(0);
  }

  function upgrade(img, opts) {
    var cv = document.createElement("canvas");
    cv.className = img.className + " logo-gl";
    cv.setAttribute("aria-hidden", "true");
    img.parentNode.insertBefore(cv, img);
    var draw = mount(cv, opts);
    if (!draw) { cv.remove(); return; }
    animate(cv, draw);          // 첫 장면을 바로 그린 뒤
    img.style.display = "none"; // 같은 모양의 그림과 바로 바꿔치기 (튀지 않게)
  }
  Array.prototype.forEach.call(document.querySelectorAll("img.brand-mark"), function (img) { upgrade(img, { size: 44, camZ: 3.5 }); });
  Array.prototype.forEach.call(document.querySelectorAll("img.tf-logo"), function (img) { upgrade(img, { size: 96, camZ: 3.5, onDark: true }); });
})();
