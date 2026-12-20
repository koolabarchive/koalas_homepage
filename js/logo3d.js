// KOO Lab 3D 로고 (WebGL) — "Ψ가 새겨진 전공책"
//
// - 진주빛 하드커버 책(토스 통장 그래픽 참고), 앞표지에 남보라 Ψ 씰(원 띠 + Ψ). 앞표지가 책등을 축으로 펼쳐지고
//   속지가 부채처럼 따라 넘어갔다가 다시 덮임
// - 상단 바 로고(img.brand-mark): 같은 모양의 그림(PNG)을 먼저 보여 주고, WebGL이 되면 캔버스로 바꿈.
//   열릴 때 한 번 펼쳐졌다 덮이고, 마우스를 올리면 다시 (휴대폰 배터리 아끼기)
// - PC 푸터(.tf-top): 큰 책이 화면에 보이는 동안 천천히 펼쳐졌다 덮이기를 반복
// - 움직임 줄이기 설정이면 덮인 책 그림만
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 행렬 (열 우선) ----------
  function persp(f, a, n, fa) { var t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]; }
  function mul(a, b) { var o = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) for (var k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; }
  function rx(t) { var c = Math.cos(t), s = Math.sin(t); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  function ry(t) { var c = Math.cos(t), s = Math.sin(t); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  function tr(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }

  var VS = "attribute vec3 p; attribute vec3 n; attribute vec2 uv; attribute float m;" +
    "uniform mat4 P, V, W; varying vec3 vn; varying vec3 vp; varying vec2 vuv; varying float vm;" +
    "void main(){ vec4 w = W * vec4(p,1.0); vp = w.xyz; vn = mat3(W) * n; vuv = uv; vm = m; gl_Position = P * V * w; }";
  // 재질: 0 진주빛 표지 옆면 · 1 Ψ 앞표지(그림) · 2 속지 면 · 3/5 속지 옆면(종이 결) · 4 표지 안쪽 면지
  // 토스 통장 그래픽 참고: 하얀 진주빛 바탕에 라벤더·하늘·살구빛이 번지고, 보는 각도에 따라 무지갯빛이 돌며 반짝임
  var FS = "precision highp float; varying vec3 vn; varying vec3 vp; varying vec2 vuv; varying float vm; uniform vec3 cam; uniform sampler2D tex;" +
    "vec3 irid(float x){ float f = fract(x) * 3.0; vec3 a = vec3(0.82, 0.76, 1.0), b = vec3(0.74, 0.88, 1.0), c = vec3(1.0, 0.88, 0.80);" +
    " return f < 1.0 ? mix(a, b, smoothstep(0.0, 1.0, f)) : f < 2.0 ? mix(b, c, smoothstep(1.0, 2.0, f)) : mix(c, a, smoothstep(2.0, 3.0, f)); }" +
    "void main(){" +
    " vec3 N = normalize(vn); vec3 Vd = normalize(cam - vp); if (dot(N, Vd) < 0.0) N = -N;" +
    " vec3 L1 = normalize(vec3(-0.45, 0.75, 0.8)), L2 = normalize(vec3(0.8, -0.1, 0.4));" +
    " float d1 = max(dot(N, L1), 0.0), d2 = max(dot(N, L2), 0.0); float nv = max(dot(N, Vd), 0.0); float fr = pow(1.0 - nv, 2.0);" +
    " vec3 base; float gloss = 0.0;" +
    " if (vm < 0.5) { base = mix(vec3(0.90, 0.90, 0.98), vec3(0.80, 0.84, 1.0), vuv.y); gloss = 1.0; }" +
    " else if (vm < 1.5) { base = texture2D(tex, vuv).rgb; gloss = 1.0; }" +
    " else if (vm < 2.5) { base = vec3(0.985, 0.98, 0.965); }" +
    " else if (vm < 3.5) { base = vec3(0.97, 0.965, 0.95) * (0.94 + 0.06 * step(0.5, fract(vuv.x * 22.0))); }" +
    " else if (vm < 4.5) { base = vec3(0.93, 0.93, 1.0); }" +
    " else { base = vec3(0.97, 0.965, 0.95) * (0.94 + 0.06 * step(0.5, fract(vuv.y * 22.0))); }" +
    " vec3 col = base * (gloss > 0.5 ? 0.76 + 0.24 * d1 + 0.08 * d2 : 0.84 + 0.16 * d1 + 0.06 * d2);" +
    " if (gloss > 0.5) {" +
    "  col = mix(col, col * irid(nv * 1.2 + vuv.x * 0.5 + vuv.y * 0.35) * 1.08, 0.28);" +   // 무지갯빛 막
    "  float spec = pow(max(dot(reflect(-L1, N), Vd), 0.0), 90.0);" +                               // 날카로운 반짝임
    "  float sheen = pow(max(dot(reflect(-L1, N), Vd), 0.0), 8.0);" +                               // 넓은 광택
    "  col += vec3(1.0) * spec * 0.9 + vec3(0.95, 0.96, 1.0) * sheen * 0.18 + vec3(0.92, 0.94, 1.0) * fr * 0.35;" +
    " }" +
    " gl_FragColor = vec4(min(col, vec3(1.0)), 1.0); }";

  // ---------- 상자 하나 (x0..x0+w, y ±h/2, z ±d/2), 면마다 재질 [+x, -x, +y, -y, +z, -z] ----------
  function box(x0, w, h, d, mats, out) {
    var X = [x0, x0 + w], Y = [-h / 2, h / 2], Z = [-d / 2, d / 2];
    var faces = [
      [[1, 0, 0], function (u, v) { return [X[1], Y[0] + v * h, Z[0] + u * d]; }],
      [[-1, 0, 0], function (u, v) { return [X[0], Y[0] + v * h, Z[0] + u * d]; }],
      [[0, 1, 0], function (u, v) { return [X[0] + u * w, Y[1], Z[0] + v * d]; }],
      [[0, -1, 0], function (u, v) { return [X[0] + u * w, Y[0], Z[0] + v * d]; }],
      [[0, 0, 1], function (u, v) { return [X[0] + u * w, Y[0] + v * h, Z[1]]; }],
      [[0, 0, -1], function (u, v) { return [X[0] + u * w, Y[0] + v * h, Z[0]]; }]
    ];
    faces.forEach(function (f, i) {
      var base = out.pos.length / 3;
      [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (q) {
        var p = f[1](q[0], q[1]);
        out.pos.push(p[0], p[1], p[2]); out.nor.push(f[0][0], f[0][1], f[0][2]); out.uv.push(q[0], q[1]); out.mat.push(mats[i]);
      });
      out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
  }
  function leaf(build) { var o = { pos: [], nor: [], uv: [], mat: [], idx: [] }; build(o); return o; }

  // 책 치수: 폭 1.0 · 높이 1.36 · 표지 두께 0.05 · 속지 0.26
  var W = 1.0, H = 1.36, CT = 0.05, PAGES = 5;
  var PAGE_MATS = [3, 2, 5, 5, 2, 2];
  var LEAVES = [
    { z: -0.155, open: 0, mesh: leaf(function (o) { box(0, W, H, CT, [0, 0, 0, 0, 4, 0], o); }) },            // 뒤표지
    { z: -0.065, open: 0, mesh: leaf(function (o) { box(0.02, W - 0.05, H - 0.05, 0.13, PAGE_MATS, o); }) }   // 뒤쪽 속지 묶음
  ];
  for (var i = 0; i < PAGES; i++) {
    LEAVES.push({ z: 0.012 + i * 0.026, open: (i + 1) / (PAGES + 1), mesh: leaf(function (o) { box(0.02, W - 0.05, H - 0.05, 0.026, PAGE_MATS, o); }) });
  }
  LEAVES.push({ z: 0.155, open: 1, mesh: leaf(function (o) { box(0, W, H, CT, [0, 0, 0, 0, 1, 4], o); }) }); // 앞표지 (Ψ)

  // 앞표지 그림: 하얀 진주빛 바탕 + 라벤더·하늘·살구빛 번짐 + 남보라 Ψ
  function coverArt() {
    var c = document.createElement("canvas"); c.width = 256; c.height = 348;
    var g = c.getContext("2d");
    g.fillStyle = "#eef0fb"; g.fillRect(0, 0, 256, 348);
    function blob(x, y, r, col) { var rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col); rg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = rg; g.fillRect(0, 0, 256, 348); }
    blob(210, 60, 170, "rgba(176,160,245,0.85)");   // 라벤더
    blob(60, 280, 160, "rgba(150,200,255,0.8)");    // 하늘
    blob(230, 250, 110, "rgba(246,200,168,0.7)");   // 살구
    blob(120, 150, 120, "rgba(205,190,255,0.55)");
    // 부드러운 물결 띠
    g.globalAlpha = 0.35; g.strokeStyle = "#fff"; g.lineWidth = 26; g.lineCap = "round";
    g.beginPath(); g.moveTo(-20, 120); g.bezierCurveTo(80, 60, 160, 220, 280, 140); g.stroke();
    g.globalAlpha = 1;
    g.fillStyle = "rgba(60,64,150,0.08)"; g.fillRect(0, 0, 14, 348);             // 책등 쪽 접힘 그늘
    var cx = 134, cy = 160, s = 1.42;
    g.strokeStyle = "rgba(58,63,216,0.35)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 56 * s, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "#3a3fd8"; g.lineWidth = 11; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(cx, cy - 36 * s); g.lineTo(cx, cy + 37 * s); g.stroke();
    g.beginPath(); g.moveTo(cx - 28 * s, cy - 26 * s); g.lineTo(cx - 28 * s, cy - 12 * s);
    g.bezierCurveTo(cx - 28 * s, cy + 5 * s, cx - 17 * s, cy + 14 * s, cx, cy + 14 * s);
    g.bezierCurveTo(cx + 17 * s, cy + 14 * s, cx + 28 * s, cy + 5 * s, cx + 28 * s, cy - 12 * s);
    g.lineTo(cx + 28 * s, cy - 26 * s); g.stroke();
    g.beginPath(); g.moveTo(cx - 14 * s, cy + 37 * s); g.lineTo(cx + 14 * s, cy + 37 * s); g.stroke();
    // 아래쪽 작은 글자 줄(통장 글씨처럼)
    g.fillStyle = "rgba(58,63,140,0.55)"; g.font = "600 15px ui-monospace, Menlo, monospace";
    g.fillText("KOO LAB", 22, 318);
    return c;
  }

  // 자세: 살짝 위에서, 오른쪽으로 조금 돌려 속지 옆면이 보이게
  var REST_YAW = -0.42, OPEN_MAX = 2.2;
  function frameAt(k) {   // k: 0 덮임 → 1 활짝
    var e = k * k * (3 - 2 * k);
    var th = OPEN_MAX * e;
    // 펼치면 폭이 두 배가 되므로 카메라에서 조금 멀어지고(z) 가운데로 옮김
    var base = mul(tr(0, 0, -1.5 * e), mul(mul(rx(0.3), ry(REST_YAW + 0.32 * e)), tr(-W / 2 * (1 - 0.9 * e), 0, 0)));
    return LEAVES.map(function (L) { return mul(mul(base, tr(0, 0, L.z)), ry(-th * L.open)); });
  }

  function mount(canvas, opts) {
    var gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: false });
    if (!gl) return null;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var cssW = canvas.clientWidth || opts.size, cssH = canvas.clientHeight || opts.size;
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr); gl.enable(gl.DEPTH_TEST);
    var meshes = LEAVES.map(function (L) {
      var m = L.mesh;
      function ab(data, name, size) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return { b: b, loc: gl.getAttribLocation(pr, name), size: size }; }
      var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(m.idx), gl.STATIC_DRAW);
      return { a: [ab(m.pos, "p", 3), ab(m.nor, "n", 3), ab(m.uv, "uv", 2), ab(m.mat, "m", 1)], ib: ib, count: m.idx.length };
    });
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, coverArt());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(pr, "tex"), 0);
    var camZ = opts.camZ || 3.4;
    gl.uniformMatrix4fv(gl.getUniformLocation(pr, "P"), false, persp(0.62, canvas.width / canvas.height, 0.1, 20));
    gl.uniformMatrix4fv(gl.getUniformLocation(pr, "V"), false, tr(0, 0, -camZ));
    gl.uniform3f(gl.getUniformLocation(pr, "cam"), 0, 0, camZ);
    var uW = gl.getUniformLocation(pr, "W");
    function draw(k) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var mats = frameAt(k);
      meshes.forEach(function (m, i) {
        gl.uniformMatrix4fv(uW, false, mats[i]);
        m.a.forEach(function (x) { gl.bindBuffer(gl.ARRAY_BUFFER, x.b); gl.enableVertexAttribArray(x.loc); gl.vertexAttribPointer(x.loc, x.size, gl.FLOAT, false, 0, 0); });
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
      });
    }
    return draw;
  }

  // 한 번 펼쳤다 덮기: 펼침 0.9초 · 잠깐 멈춤 · 덮음 0.9초
  function cycle(draw, done) {
    var t0 = performance.now(), OPEN = 0.9, HOLD = 0.7, CLOSE = 0.9;
    (function step(now) {
      var s = (now - t0) / 1000, k;
      if (s < OPEN) k = s / OPEN; else if (s < OPEN + HOLD) k = 1; else k = Math.max(0, 1 - (s - OPEN - HOLD) / CLOSE);
      draw(k);
      if (s < OPEN + HOLD + CLOSE) requestAnimationFrame(step); else { draw(0); if (done) done(); }
    })(t0);
  }

  // ---------- 상단 바 로고 ----------
  Array.prototype.forEach.call(document.querySelectorAll("img.brand-mark"), function (img) {
    var cv = document.createElement("canvas");
    cv.className = img.className + " brand-3d";
    cv.setAttribute("aria-hidden", "true");
    img.parentNode.insertBefore(cv, img);
    var draw = mount(cv, { size: 28, camZ: 2.7 });
    if (!draw) { cv.remove(); return; }
    draw(0);
    img.style.display = "none";
    if (reduce) return;
    var busy = false;
    var go = function () { if (busy || document.hidden) return; busy = true; cycle(draw, function () { busy = false; }); };
    setTimeout(go, 500);
    (cv.closest("a") || cv).addEventListener("mouseenter", go);
  });

  // ---------- PC 푸터: 큰 책 ----------
  var top = document.querySelector(".site-footer.tf .tf-top");
  if (top && window.matchMedia("(min-width: 761px)").matches) {
    var holder = document.createElement("div");
    holder.className = "tf-logo3d";
    holder.setAttribute("aria-hidden", "true");
    var fcv = document.createElement("canvas");
    holder.appendChild(fcv);
    // 큰 문장 위에 책: [책 + 문장]을 한 묶음으로
    var say = top.querySelector(".tf-say");
    var lead = document.createElement("div");
    lead.className = "tf-lead";
    top.insertBefore(lead, say || top.firstChild);
    lead.appendChild(holder);
    if (say) lead.appendChild(say);
    var fdraw = mount(fcv, { size: 120, camZ: 3.3 });
    if (!fdraw) { holder.remove(); return; }
    fdraw(0);
    if (reduce || !("IntersectionObserver" in window)) return;
    var on = false, fbusy = false;
    var again = function () { if (!on || fbusy) return; fbusy = true; cycle(fdraw, function () { fbusy = false; setTimeout(again, 1400); }); };
    new IntersectionObserver(function (es) { on = es[0].isIntersecting; if (on) again(); }).observe(holder);
  }
})();
