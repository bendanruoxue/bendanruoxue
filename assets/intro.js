/* =========================================================
   开场页：蓝绿圣诞树 · 龙卷开场
   移植自 christmas_tree_vortex.py（pygame 版）
   ---------------------------------------------------------
   · 3 条带裙边起伏的螺旋带 + 4000 颗树身浮尘
   · 地面 2200 颗青绿星尘 + 16 圈同心涟漪
   · 每颗粒子从地面螺旋升到落点（龙卷）
   · 流星拖尾砸中树尖 → 冲击波 + 向下扫描的光 + 五角星
   · 泛光：整层缩到 1/6 再放大、加色叠回顶部
   ========================================================= */

(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var intro = document.getElementById("intro");
  var canvas = document.getElementById("introCanvas");
  var goBtn = document.getElementById("introGo");
  var title = document.getElementById("introTitle");
  if (!intro || !canvas || !goBtn) return;

  var ctx = canvas.getContext("2d");
  var layer = document.createElement("canvas");
  var lctx = layer.getContext("2d");
  var small = document.createElement("canvas");
  var sctx = small.getContext("2d");

  var W = 0, H = 0, dpr = 1;
  var CX = 0, CY = 0, K = 1;

  /* ---------- 参数（与原代码一致） ---------- */
  var TR_H = 420, TR_R = 172;
  var TURNS = 5.4, STRANDS = 3, STRAND_DOTS = 640, TIERS = 7;
  var FUZZ_DOTS = 4000, GROUND_DOTS = 2200, RING_COUNT = 16, STARS = 210;

  var T_VORTEX = 0.45, VORTEX_DUR = 1.75;
  var T_METEOR = 2.3, T_IMPACT = 3.5;

  var WHITE = [[255,255,255],[238,252,255],[206,244,252],[176,232,247],[146,212,240]];
  var TEAL  = [[188,255,246],[140,246,236],[96,226,216],[60,196,192],[36,152,156]];

  var q = 1;

  var pts = [], starShape = [], sky = [], glowSprite = null;
  var buckets = [];

  var yaw = 0, pitch = -0.32, zoom = 1;
  var t0 = 0, running = true, gone = false, last = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }

  // 颜色字符串缓存（量化到 4 的倍数，命中率很高）
  var colorCache = new Map();
  function rgbStr(r, g, b) {
    r = (r / 4) | 0; g = (g / 4) | 0; b = (b / 4) | 0;
    var key = (r << 16) | (g << 8) | b;
    var v = colorCache.get(key);
    if (v === undefined) {
      v = "rgb(" + (r * 4) + "," + (g * 4) + "," + (b * 4) + ")";
      colorCache.set(key, v);
    }
    return v;
  }

  function pick(list, weights) {
    var s = 0, i;
    for (i = 0; i < weights.length; i++) s += weights[i];
    var r = Math.random() * s;
    for (i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return list[i];
    }
    return list[list.length - 1];
  }

  function makeGlow() {
    var size = 220, c = document.createElement("canvas");
    c.width = c.height = size;
    var g = c.getContext("2d");
    var ctr = size / 2;
    for (var i = 48; i > 0; i--) {
      var rad = ctr * i / 48;
      var k = Math.pow((48 - i) / 48, 2.2);
      g.fillStyle = "rgba(" +
        Math.round(168 * k * 0.62) + "," +
        Math.round(244 * k * 0.62) + "," +
        Math.round(255 * k * 0.62) + "," +
        (0.5 * k + 0.01).toFixed(3) + ")";
      g.beginPath();
      g.arc(ctr, ctr, rad, 0, Math.PI * 2);
      g.fill();
    }
    return c;
  }

  function dim(c, f) {
    return [Math.round(c[0] * f), Math.round(c[1] * f), Math.round(c[2] * f)];
  }

  function addPoint(out, x, y, z, size, color, app, dur) {
    out.push({
      x: x, y: y, z: z, size: size, c: color, app: app, dur: dur,
      r0: Math.sqrt(x * x + z * z), th0: Math.atan2(z, x)
    });
  }

  function buildPoints() {
    var out = [];

    // 1) 三条螺旋带（半径带裙边起伏）
    var strandN = Math.round(STRAND_DOTS * q);
    for (var sd = 0; sd < STRANDS; sd++) {
      var ao = sd * 2 * Math.PI / STRANDS;
      for (var i = 0; i < strandN; i++) {
        var f = i / (strandN - 1);
        var baseR = TR_R * Math.pow(1 - f, 1.05);
        var scallop = 1 + 0.14 * Math.sin(f * TURNS * TIERS * 0.9);
        var r = baseR * scallop;
        var th = f * TURNS * 2 * Math.PI + ao;
        var app = T_VORTEX + rnd(0, 0.55);
        var dur = VORTEX_DUR * rnd(0.85, 1.15);
        addPoint(out, Math.cos(th) * r, f * TR_H, Math.sin(th) * r, 2.1,
          pick(WHITE.slice(0, 3), [0.42, 0.34, 0.24]), app, dur);
        addPoint(out, Math.cos(th) * r * 0.9, f * TR_H, Math.sin(th) * r * 0.9, 1.7,
          pick(WHITE.slice(1, 4), [0.4, 0.36, 0.24]), app, dur);
      }
    }

    // 2) 树身浮尘
    var fuzzN = Math.round(FUZZ_DOTS * q);
    for (var j = 0; j < fuzzN; j++) {
      var ff = Math.pow(Math.random(), 0.8);
      var bR = TR_R * Math.pow(1 - ff, 1.05);
      var rr = bR * rnd(0.55, 1.02);
      var tt = rnd(0, Math.PI * 2);
      addPoint(out, Math.cos(tt) * rr, ff * TR_H, Math.sin(tt) * rr,
        Math.random() < 0.5 ? 1.2 : 1.6,
        pick(WHITE.slice(1, 4), [0.4, 0.38, 0.22]),
        T_VORTEX + rnd(0, 0.7), VORTEX_DUR * rnd(0.85, 1.2));
    }

    // 3) 地面青绿星尘
    var gN = Math.round(GROUND_DOTS * q);
    for (var g = 0; g < gN; g++) {
      var ang = rnd(0, Math.PI * 2);
      var rad = Math.pow(Math.random(), 0.45) * TR_R * 3.6;
      addPoint(out, Math.cos(ang) * rad, -2, Math.sin(ang) * rad,
        Math.random() < 0.5 ? 1.2 : 1.6,
        dim(pick(TEAL, [0.3, 0.3, 0.2, 0.12, 0.08]), 0.72),
        0.15 + (rad / (TR_R * 3.6)) * 0.65, 1.0);
    }

    // 4) 地面同心涟漪
    for (var ring = 0; ring < RING_COUNT; ring++) {
      var rr2 = TR_R * (0.55 + ring * 0.21);
      var n = Math.round((110 + ring * 34) * q);
      var app2 = 0.18 + (rr2 / (TR_R * 3.6)) * 0.7;
      for (var m = 0; m < n; m++) {
        var a2 = m / n * Math.PI * 2 + ring * 0.42;
        var jit = rnd(-1.5, 1.5);
        addPoint(out, Math.cos(a2) * (rr2 + jit), -2, Math.sin(a2) * (rr2 + jit),
          Math.random() < 0.5 ? 1.2 : 1.6,
          dim(pick(TEAL.slice(0, 4), [0.32, 0.3, 0.24, 0.14]), 0.75),
          app2 + rnd(-0.06, 0.06), 1.15);
      }
    }

    return out;
  }

  function buildStarShape() {
    var outer = 1.0, inner = 0.42, poly = [];
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + i * Math.PI / 5;
      var r = i % 2 === 0 ? outer : inner;
      poly.push([Math.cos(ang) * r, -Math.sin(ang) * r]);
    }

    var dense = [];
    for (var a = 0; a < poly.length; a++) {
      var p1 = poly[a], p2 = poly[(a + 1) % poly.length];
      for (var k = 0; k < 9; k++) {
        var tt = k / 9;
        dense.push([p1[0] + (p2[0] - p1[0]) * tt, p1[1] + (p2[1] - p1[1]) * tt]);
      }
    }

    var filled = [], guard = 0;
    while (filled.length < 260 && guard++ < 20000) {
      var rx = rnd(-0.95, 0.95), ry = rnd(-0.95, 0.95), hits = 0;
      for (var j = 0; j < poly.length; j++) {
        var A = poly[j], B = poly[(j + 1) % poly.length];
        if ((A[1] > ry) !== (B[1] > ry)) {
          if (rx < A[0] + (ry - A[1]) / (B[1] - A[1] + 1e-9) * (B[0] - A[0])) hits++;
        }
      }
      if (hits % 2 === 1) filled.push([rx, ry]);
    }
    return dense.concat(filled);
  }

  function buildSky() {
    sky = [];
    var n = Math.round(STARS * (W < 520 ? 0.7 : 1));
    for (var i = 0; i < n; i++) {
      var bright = Math.random() < 0.14;
      sky.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.92,
        r: bright ? (Math.random() < 0.5 ? 2 : 3) : (Math.random() < 0.66 ? 1 : 2),
        a: bright ? rnd(0.7, 1) : rnd(0.24, 0.75)
      });
    }
  }

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 520 ? 1.5 : 2);
    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    layer.width = canvas.width;
    layer.height = canvas.height;
    lctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    small.width = Math.max(2, Math.round(canvas.width / 6));
    small.height = Math.max(2, Math.round(canvas.height / 6));

    CX = W / 2;
    CY = H / 2;

    // 树高取屏高 58%，同时不超出屏宽
    K = Math.min((H * 0.58) / TR_H, (W * 0.46) / TR_R);

    q = W < 520 ? 0.42 : (W < 900 ? 0.7 : 1);

    glowSprite = makeGlow();
    pts = buildPoints();
    starShape = buildStarShape();
    buildSky();

    buckets = [];
    for (var b = 0; b < 56; b++) buckets.push([]);
  }

  var camD, targetY, kz, cyw, syw, cp, sp;

  function setupCamera() {
    cyw = Math.cos(yaw); syw = Math.sin(yaw);
    cp = Math.cos(pitch); sp = Math.sin(pitch);
    camD = 2.6 * TR_H;
    targetY = TR_H * 0.42;
    kz = K * zoom;
  }

  function proj(x, y, z) {
    var x1 = x * cyw + z * syw;
    var z1 = -x * syw + z * cyw;
    var y2 = y * cp - z1 * sp;
    var z2 = y * sp + z1 * cp;
    var zc = camD + z2;
    if (zc < 40) return null;
    var s = camD / zc;
    var dep = 0.5 - z2 / (2.7 * TR_R);
    dep = dep < 0 ? 0 : (dep > 1 ? 1 : dep);
    return [CX + x1 * kz * s, CY - (y2 - targetY) * kz * s, s, dep];
  }

  function frame(now) {
    if (!running) return;
    if (!t0) { t0 = now; last = now; }

    var t = (now - t0) / 1000;
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    yaw += dt * Math.min(1, t / 2);
    if (t < 3) pitch = -0.32 + 0.20 * (t / 3);

    setupCamera();

    ctx.fillStyle = "#020609";
    ctx.fillRect(0, 0, W, H);

    var skyA = Math.min(1, t / 0.9);
    for (var s = 0; s < sky.length; s++) {
      var st = sky[s];
      ctx.globalAlpha = st.a * skyA;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(st.x, st.y, st.r, st.r);
    }
    ctx.globalAlpha = 1;

    for (var b = 0; b < 56; b++) buckets[b].length = 0;

    var active = t > T_IMPACT && t < T_IMPACT + 1.5;

    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (t < p.app) continue;

      var u = (t - p.app) / p.dur;
      var qx, qy, qz, fresh;

      if (u >= 1) {
        qx = p.x; qy = p.y; qz = p.z;
        fresh = 1 - Math.min(1, (t - p.app - p.dur) / 0.35);
      } else {
        var e = 1 - Math.pow(1 - u, 2.4);
        var rT = 20 + (p.r0 - 20) * e;
        qy = -4 + (p.y + 4) * e;
        var thT = p.th0 - (1 - e) * 2;
        qx = Math.cos(thT) * rT;
        qz = Math.sin(thT) * rT;
        fresh = 1;
      }

      var pr = proj(qx, qy, qz);
      if (!pr) continue;

      var px = pr[0], py = pr[1], ss = pr[2], dep = pr[3];
      if (px < -30 || px > W + 30 || py < -30 || py > H + 30) continue;

      var pl = 0;
      if (active) {
        var k2 = (t - T_IMPACT) * 620;
        pl = 1.3 * Math.exp(-Math.pow(k2 - (TR_H - p.y), 2) / (2 * 68 * 68));
      }

      var bright = (0.36 + 0.78 * dep) * (1 + pl);
      var r8 = Math.min(255, bright * (p.c[0] + 255 * fresh * 0.6)) | 0;
      var g8 = Math.min(255, bright * (p.c[1] + 255 * fresh * 0.6)) | 0;
      var b8 = Math.min(255, bright * (p.c[2] + 255 * fresh * 0.6)) | 0;

      var ds = Math.max(1, Math.round(p.size * (0.6 + 0.8 * dep) * ss));
      var bi = ((1 - dep) * 55) | 0;
      if (bi < 0) bi = 0; else if (bi > 55) bi = 55;

      buckets[bi].push(px | 0, py | 0, ds, rgbStr(r8, g8, b8));
    }

    lctx.clearRect(0, 0, W, H);
    for (var bq = 0; bq < 56; bq++) {
      var arr = buckets[bq];
      for (var a2 = 0; a2 < arr.length; a2 += 4) {
        lctx.fillStyle = arr[a2 + 3];
        lctx.fillRect(arr[a2], arr[a2 + 1], arr[a2 + 2], arr[a2 + 2]);
      }
    }

    var tipSx = CX;
    var tipSy = CY - ((TR_H + 24) * cp - targetY) * kz;

    // 流星 + 尾巴
    if (t > T_METEOR && t < T_IMPACT) {
      var prog = (t - T_METEOR) / (T_IMPACT - T_METEOR);
      var e2 = Math.pow(prog, 1.35);
      var sx0 = CX - 0.58 * W, sy0 = tipSy - 0.10 * H;

      for (var j = 0; j < 48; j++) {
        var ep = Math.max(0, e2 - j * 0.011);
        var mx = sx0 + (tipSx - sx0) * ep;
        var my = sy0 + (tipSy - sy0) * ep;
        var kf = 1 - j / 48;
        var dz = Math.max(1, (4.2 * kf * (0.6 + 0.4 * prog)) | 0);
        lctx.fillStyle = "rgb(" + ((236 * kf) | 0) + "," + ((246 * kf) | 0) + "," + ((255 * kf) | 0) + ")";
        lctx.fillRect(mx | 0, my | 0, dz, dz);
      }

      var mxe = sx0 + (tipSx - sx0) * e2;
      var mye = sy0 + (tipSy - sy0) * e2;
      lctx.fillStyle = "rgb(240,255,255)";
      lctx.fillRect((mxe | 0) - 3, (mye | 0) - 3, 6, 6);
    }

    // 冲击波
    if (t > T_IMPACT && t < T_IMPACT + 1.25) {
      var k3 = (t - T_IMPACT) / 1.25;
      var rr3 = 60 + k3 * TR_R * 6.2;
      var fade = Math.pow(1 - k3, 1.8);
      lctx.fillStyle = "rgb(" + ((206 * fade) | 0) + "," + ((176 * fade) | 0) + "," + ((255 * fade) | 0) + ")";
      for (var w = 0; w < 200; w++) {
        var a3 = w / 200 * Math.PI * 2;
        var pw = proj(Math.cos(a3) * rr3, -2, Math.sin(a3) * rr3);
        if (!pw) continue;
        var dw = Math.max(1, (2.6 - 1.4 * k3) * pw[2]) | 0;
        lctx.fillRect(pw[0] | 0, pw[1] | 0, dw, dw);
      }
    }

    // 树尖五角星
    var tw = 0;
    if (t >= T_IMPACT) {
      var pg = Math.min(1, (t - T_IMPACT) / 0.45);
      var ee = 1 - Math.pow(1 - pg, 3);
      tw = 40 * (0.65 + 0.35 * ee) * (1 + 0.05 * Math.sin(t * 1.8));
      lctx.fillStyle = "#ffffff";
      for (var si = 0; si < starShape.length; si++) {
        lctx.fillRect((tipSx + starShape[si][0] * tw) | 0, (tipSy - starShape[si][1] * tw) | 0, 2, 2);
      }
    } else if (t > T_METEOR) {
      tw = 40 * (0.65 + 0.35 * Math.min(1, (t - T_METEOR) / (T_IMPACT - T_METEOR)));
    }

    /* ---- 合成：本体 + 1/6 缩小再放大的泛光 ---- */
    ctx.drawImage(layer, 0, 0, W, H);

    sctx.clearRect(0, 0, small.width, small.height);
    sctx.drawImage(layer, 0, 0, small.width, small.height);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.45;
    ctx.drawImage(small, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    // 砸中瞬间的白光
    if (t >= T_IMPACT && t < T_IMPACT + 0.32) {
      var kf2 = Math.max(0, 1 - (t - T_IMPACT) / 0.32);
      ctx.fillStyle = "rgba(255,250,255," + (0.16 * Math.pow(kf2, 2.6)).toFixed(4) + ")";
      ctx.fillRect(0, 0, W, H);
    }

    // 星芒柔光
    if (glowSprite) {
      ctx.globalCompositeOperation = "lighter";
      if (t > T_METEOR && t < T_IMPACT) {
        var pr2 = (t - T_METEOR) / (T_IMPACT - T_METEOR);
        var e3 = Math.pow(pr2, 1.35);
        var gx0 = CX - 0.58 * W, gy0 = tipSy - 0.10 * H;
        var gx = gx0 + (tipSx - gx0) * e3;
        var gy = gy0 + (tipSy - gy0) * e3;
        var gw = Math.max(14, 150 * (0.4 + 0.6 * pr2));
        ctx.drawImage(glowSprite, gx - gw / 2, gy - gw / 2, gw, gw);
      } else if (t >= T_IMPACT) {
        var gw2 = Math.max(10, tw * 4.4);
        ctx.drawImage(glowSprite, tipSx - gw2 / 2, tipSy - gw2 / 2, gw2, gw2);
      }
      ctx.globalCompositeOperation = "source-over";
    }

    if (t > T_IMPACT + 0.7 && title && !title.classList.contains("show")) {
      title.classList.add("show");
    }
    if (t > T_IMPACT + 1.7 && !goBtn.classList.contains("show")) {
      goBtn.classList.add("show");
      goBtn.removeAttribute("aria-hidden");
    }

    window.requestAnimationFrame(frame);
  }

  /* ---------- 拖动旋转 / 滚轮缩放 ---------- */
  var dragging = false, lastX = 0, lastY = 0;

  canvas.addEventListener("pointerdown", function (e) {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    yaw += (e.clientX - lastX) * 0.009;
    pitch = Math.max(-0.8, Math.min(0.8, pitch + (e.clientY - lastY) * 0.008));
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("pointerup", function () { dragging = false; });
  window.addEventListener("pointercancel", function () { dragging = false; });

  window.addEventListener("wheel", function (e) {
    if (gone) return;
    zoom = Math.max(0.6, Math.min(1.9, zoom - e.deltaY * 0.0006));
  }, { passive: true });

  /* ---------- 进入信封页 ---------- */
  function go(e) {
    if (gone) return;
    gone = true;
    e.preventDefault();
    intro.classList.add("hide");

    window.setTimeout(function () {
      running = false;
      if (window.__INLINE__) {
        if (intro.parentNode) intro.parentNode.removeChild(intro);
        return;
      }
      window.location.href = goBtn.getAttribute("href") || "letter.html";
    }, 380);
  }

  goBtn.addEventListener("click", go);
  var skip = document.getElementById("introSkip");
  if (skip) skip.addEventListener("click", go);

  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { if (!gone) layout(); }, 200);
  });

  if (!window.__INLINE__) {
    var pre = document.createElement("link");
    pre.rel = "prefetch";
    pre.href = goBtn.getAttribute("href") || "letter.html";
    document.head.appendChild(pre);
  }

  layout();

  if (reduce) {
    t0 = performance.now() - 6000;
    frame(performance.now());
    if (title) title.classList.add("show");
    goBtn.classList.add("show");
    goBtn.removeAttribute("aria-hidden");
  } else {
    window.requestAnimationFrame(frame);
  }
})();
