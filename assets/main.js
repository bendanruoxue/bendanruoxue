/* =========================================================
   给若雪的小惊喜 —— 交互
   想改信的内容：直接改 index.html 里 .l1 ~ .l4 的文字就行
   ========================================================= */

(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------
     画布：背景星点 + 拆信时的彩纸
     --------------------------------------------------------- */

  var canvas = document.getElementById("fx");
  var ctx = canvas.getContext("2d");
  var W = 0, H = 0, dpr = 1;
  var stars = [];
  var flakes = [];
  var bokeh = [];
  var bokehSprite = null;
  var confetti = [];
  var running = true;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.width = Math.floor(window.innerWidth * dpr);
    H = canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    buildStars();
    buildSnow();
    buildBokeh();
  }

  function buildStars() {
    var n = Math.min(170, Math.round(window.innerWidth / 8));
    stars = [];
    for (var i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: (Math.random() * 1.35 + 0.25) * dpr,
        base: Math.random() * 0.5 + 0.18,
        speed: Math.random() * 0.0016 + 0.0004,
        phase: Math.random() * Math.PI * 2,
        drift: (Math.random() - 0.5) * 0.05 * dpr
      });
    }
  }

  // 飘雪
  function buildSnow() {
    var n = Math.min(80, Math.round(window.innerWidth / 17));
    flakes = [];
    for (var i = 0; i < n; i++) {
      flakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: (Math.random() * 1.6 + 0.7) * dpr,
        vy: (Math.random() * 0.42 + 0.18) * dpr,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: Math.random() * 0.004 + 0.0015,
        a: Math.random() * 0.32 + 0.18
      });
    }
  }

  /* 暖金色光斑（bokeh）：先画一张光点贴图，再反复贴，比每帧算渐变快得多 */

  function makeBokehSprite() {
    if (bokehSprite) return;
    var size = 128;
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var g = c.getContext("2d");
    var r = size / 2;
    var grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, "rgba(255, 232, 176, 0.95)");
    grad.addColorStop(0.25, "rgba(255, 210, 140, 0.42)");
    grad.addColorStop(0.6, "rgba(255, 190, 110, 0.12)");
    grad.addColorStop(1, "rgba(255, 180, 100, 0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(r, r, r, 0, Math.PI * 2);
    g.fill();
    bokehSprite = c;
  }

  function buildBokeh() {
    makeBokehSprite();
    var n = Math.min(16, Math.round(window.innerWidth / 75));
    bokeh = [];
    for (var i = 0; i < n; i++) {
      bokeh.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: (Math.random() * 46 + 22) * dpr,
        vy: -(Math.random() * 0.16 + 0.05) * dpr,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: Math.random() * 0.003 + 0.0008,
        a: Math.random() * 0.28 + 0.12,
        pulse: Math.random() * Math.PI * 2
      });
    }
  }

  var COLORS = ["#e0b25c", "#e35d6a", "#7fd6a8", "#ffe08a", "#f2d08a", "#a8e0c0"];

  function burst(cx, cy, count) {
    if (reduce) return;
    for (var i = 0; i < count; i++) {
      var angle = Math.random() * Math.PI * 2;
      var power = Math.random() * 9 + 3;
      confetti.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * power * dpr,
        vy: Math.sin(angle) * power * dpr - 4 * dpr,
        w: (Math.random() * 6 + 3) * dpr,
        h: (Math.random() * 4 + 3) * dpr,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        life: 1,
        decay: Math.random() * 0.008 + 0.006
      });
    }
  }

  function frame(t) {
    ctx.clearRect(0, 0, W, H);

    // 暖金光斑（最底层，制造景深）
    if (bokehSprite) {
      for (var b = 0; b < bokeh.length; b++) {
        var o = bokeh[b];
        o.sway += o.swaySpeed;
        o.y += o.vy;
        if (o.y < -o.r * 2) { o.y = H + o.r * 2; o.x = Math.random() * W; }

        var px = o.x + Math.sin(o.sway) * 26 * dpr;
        var breathe = 0.75 + Math.sin(t * 0.0008 + o.pulse) * 0.25;

        ctx.globalAlpha = o.a * breathe;
        ctx.drawImage(bokehSprite, px - o.r, o.y - o.r, o.r * 2, o.r * 2);
      }
      ctx.globalAlpha = 1;
    }

    // 星点
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var a = s.base + Math.sin(t * s.speed + s.phase) * 0.32;
      if (a < 0.04) a = 0.04;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(226, 232, 255," + a.toFixed(3) + ")";
      ctx.fill();
      s.x += s.drift;
      if (s.x < -4) s.x = W + 4;
      if (s.x > W + 4) s.x = -4;
    }

    // 飘雪
    for (var k = 0; k < flakes.length; k++) {
      var f = flakes[k];
      f.sway += f.swaySpeed;
      f.y += f.vy;
      f.x += Math.sin(f.sway) * 0.45 * dpr;

      if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
      if (f.x < -6) f.x = W + 6;
      if (f.x > W + 6) f.x = -6;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(232, 240, 255," + f.a.toFixed(3) + ")";
      ctx.fill();
    }

    // 点击后炸开的小雪花
    for (var q = puffs.length - 1; q >= 0; q--) {
      var pf = puffs[q];
      pf.vy += 0.055 * dpr;
      pf.vx *= 0.985;
      pf.x += pf.vx;
      pf.y += pf.vy;
      pf.life -= pf.decay;

      if (pf.life <= 0) { puffs.splice(q, 1); continue; }

      ctx.beginPath();
      ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255," + (pf.life * 0.85).toFixed(3) + ")";
      ctx.fill();
    }

    // 划过留下的星光
    if (bokehSprite) {
      for (var sp = sparks.length - 1; sp >= 0; sp--) {
        var sk = sparks[sp];
        sk.life -= 0.05;

        if (sk.life <= 0) { sparks.splice(sp, 1); continue; }

        ctx.globalAlpha = sk.life * 0.45;
        ctx.drawImage(bokehSprite, sk.x - sk.r, sk.y - sk.r, sk.r * 2, sk.r * 2);
      }
      ctx.globalAlpha = 1;
    }

    // 彩纸
    for (var j = confetti.length - 1; j >= 0; j--) {
      var p = confetti[j];
      p.vy += 0.32 * dpr;
      p.vx *= 0.988;
      p.vy *= 0.988;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > H + 60 * dpr) {
        confetti.splice(j, 1);
        continue;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (confetti.length === 0 && reduce) {
      ctx.clearRect(0, 0, W, H);
    }

    if (running) window.requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  resize();
  if (!reduce) window.requestAnimationFrame(frame);

  /* ---------------------------------------------------------
     第一幕 → 第二幕：拆信 + 打字机
     --------------------------------------------------------- */

  var envelope = document.getElementById("envelope");
  var hint = document.getElementById("hint");
  var body = document.body;
  var opened = false;

  var LETTER_LINES = [
    { el: document.querySelector(".l1"), speed: 78 },
    { el: document.querySelector(".l2"), speed: 40 },
    { el: document.querySelector(".l3"), speed: 40 },
    { el: document.querySelector(".l4"), speed: 40 }
  ];

  // 先把文字存起来，再清空，等打字机逐字填回去
  LETTER_LINES.forEach(function (line) {
    if (!line.el) return;
    line.text = (line.el.textContent || "").trim();
    line.el.textContent = "";
  });

  function typeLine(index, done) {
    var line = LETTER_LINES[index];
    if (!line || !line.el) { done(); return; }

    var text = line.text;
    var i = 0;

    if (reduce) {
      line.el.textContent = text;
      done();
      return;
    }

    (function tick() {
      line.el.textContent = text.slice(0, ++i);
      if (i < text.length) {
        window.setTimeout(tick, line.speed);
      } else {
        done();
      }
    })();
  }

  function typeAll(index) {
    if (index >= LETTER_LINES.length) {
      var sign = document.querySelector(".sign");
      if (sign) sign.classList.add("show");
      return;
    }
    typeLine(index, function () {
      window.setTimeout(function () { typeAll(index + 1); }, reduce ? 0 : 260);
    });
  }

  function openLetter() {
    if (opened) return;
    opened = true;

    // 必须在点击事件里同步调用，否则会被浏览器的自动播放策略拦掉
    startVoice();

    envelope.classList.add("open");
    envelope.setAttribute("aria-label", "信封已打开");
    if (hint) hint.style.opacity = "0";

    var rect = envelope.getBoundingClientRect();
    burst(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      reduce ? 0 : 90
    );

    window.setTimeout(function () {
      body.classList.remove("locked");
      body.classList.add("opened");
      window.scrollTo({ top: 0, behavior: "auto" });
      typeAll(0);
    }, reduce ? 0 : 620);

    // 第二波彩纸，让"跳"出来的瞬间更有感觉
    if (!reduce) {
      window.setTimeout(function () {
        burst(window.innerWidth / 2, window.innerHeight * 0.42, 70);
      }, 640);
    }
  }

  envelope.addEventListener("click", openLetter);

  // 键盘也能开（空格 / 回车由 button 自带，这里补一个简化操作）
  window.addEventListener("keydown", function (e) {
    if (!opened && (e.key === "Enter" || e.key === " ")) {
      // 焦点不在按钮上时也能开
      if (document.activeElement !== envelope) openLetter();
    }
  });

  /* ---------------------------------------------------------
     滚动入场的观察器
     --------------------------------------------------------- */

  var revealTargets = document.querySelectorAll(".card, .section-title");

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });

    revealTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------------------------------------------------------
     彩蛋
     --------------------------------------------------------- */

  var eggBtn = document.getElementById("eggBtn");
  var eggTitle = document.getElementById("eggTitle");
  var eggNote = document.getElementById("eggNote");
  var eggPressed = false;

  var EMOJI = ["♥", "✧", "✦", "♡", "❀", "★"];

  function spawnHearts(count) {
    for (var i = 0; i < count; i++) {
      (function (i) {
        window.setTimeout(function () {
          var el = document.createElement("span");
          el.className = "float-heart";
          el.textContent = EMOJI[(Math.random() * EMOJI.length) | 0];
          el.style.left = (Math.random() * 82 + 9) + "vw";
          el.style.top = (window.innerHeight * 0.78) + "px";
          el.style.color = COLORS[(Math.random() * COLORS.length) | 0];
          el.style.fontSize = (Math.random() * 16 + 14) + "px";
          el.style.setProperty("--dx", ((Math.random() - 0.5) * 160).toFixed(0) + "px");
          document.body.appendChild(el);
          window.setTimeout(function () { el.remove(); }, 2800);
        }, i * 55);
      })(i);
    }
  }

  if (eggBtn) {
    eggBtn.addEventListener("click", function () {
      eggPressed = true;

      spawnHearts(reduce ? 0 : 22);

      var r = eggBtn.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, reduce ? 0 : 70);

      eggTitle.textContent = "说了别按的。";
      eggNote.textContent = "……好吧，既然你按了，那就多一句：这个页面会一直在。";
      eggBtn.textContent = "再按一次也行";
    });
  }

  /* ---------------------------------------------------------
     语音祝福
     --------------------------------------------------------- */

  var audio = document.getElementById("audio");
  var voice = document.getElementById("voice");
  var voiceText = document.getElementById("voiceText");

  // 文案写在 index.html 的 data-label-* 上，想改字直接改 HTML 就行
  var LABEL = {
    idle: (voice && voice.dataset.labelIdle) || "打开语音祝福",
    playing: (voice && voice.dataset.labelPlaying) || "语音祝福播放中",
    error: (voice && voice.dataset.labelError) || "语音没加载出来，点我重试"
  };

  function setVoiceState(state) {
    if (!voice) return;
    voice.dataset.state = state;
    voice.setAttribute("aria-pressed", state === "playing" ? "true" : "false");
    if (voiceText) voiceText.textContent = LABEL[state] || LABEL.idle;
  }

  function startVoice() {
    if (!audio) return;
    // click / touch 里同步调用，iOS 与 Chrome 才会放行
    var p = audio.play();

    if (p && typeof p.catch === "function") {
      p.catch(function () {
        // 被拦了不报错，让用户自己点按钮，按钮上会一直显示「打开语音祝福」
        setVoiceState("idle");
      });
    }
  }

  if (audio && voice) {
    audio.addEventListener("play", function () { setVoiceState("playing"); });
    audio.addEventListener("pause", function () { setVoiceState("idle"); });
    audio.addEventListener("ended", function () { setVoiceState("idle"); });

    audio.addEventListener("error", function () {
      setVoiceState("error");
    });

    voice.addEventListener("click", function () {
      if (audio.paused) {
        startVoice();
      } else {
        audio.pause();
      }
    });

    // 有些安卓机第一次点完才允许加载，这里提前把音频拉到可播放状态
    audio.load();
  }

  /* ---------------------------------------------------------
     语音字幕：按时间轴把每句话弹出来
     文案与时间点在 assets/voice-lines.js 里，可手改
     --------------------------------------------------------- */

  var SUBTITLES = (window.VOICE_LINES || []).slice().sort(function (a, b) { return a.t - b.t; });
  var caption = document.getElementById("caption");
  var captionText = document.getElementById("captionText");
  var activeLine = -1;

  // 三种写法：
  //   beats: [{text:"大！",t:35.38}, ...]  → 每个字按音频真实发音时刻出现（最准）
  //   char: "大！笨！蛋！"                  → 这几个字按字数均摊
  //   char: true                            → 整句均摊
  //   都不写                                 → 整句一起出现
  function paintLine(line) {
    captionText.textContent = "";

    var text = line.text;

    // 一、按真实起音时间逐字
    if (Array.isArray(line.beats) && line.beats.length) {
      var first = text.indexOf(line.beats[0].text);
      var head = first > 0 ? text.slice(0, first) : "";
      if (head) captionText.appendChild(document.createTextNode(head));

      for (var k = 0; k < line.beats.length; k++) {
        var beat = line.beats[k];
        var bs = document.createElement("span");
        bs.className = "cap-ch";
        bs.textContent = beat.text;
        bs.style.animationDelay = Math.max(0, beat.t - line.t).toFixed(3) + "s";
        captionText.appendChild(bs);
      }
      return;
    }

    if (!line.char) {
      captionText.textContent = text;
      return;
    }

    var whole = "";
    var tail = text.split("");

    if (typeof line.char === "string" && line.char.length) {
      var at = text.indexOf(line.char);
      if (at > -1) {
        whole = text.slice(0, at);
        tail = line.char.split("");
      }
    }

    // 前半句先整段出来
    if (whole) captionText.appendChild(document.createTextNode(whole));

    // 后半句按字数比例摊到这句的剩余时长里
    var span = Math.max(0.4, line.end - line.t);
    var perChar = span / Math.max(1, text.length);
    var startAt = whole.length * perChar;
    var step = Math.min(0.26, perChar);

    for (var i = 0; i < tail.length; i++) {
      var s = document.createElement("span");
      s.className = "cap-ch";
      s.textContent = tail[i];
      s.style.animationDelay = (startAt + i * step).toFixed(3) + "s";
      captionText.appendChild(s);
    }
  }

  function syncCaption(time) {
    if (!caption || !SUBTITLES.length) return;

    var idx = -1;
    for (var i = 0; i < SUBTITLES.length; i++) {
      if (time >= SUBTITLES[i].t && time < SUBTITLES[i].end) { idx = i; break; }
    }

    if (idx === activeLine) return;
    activeLine = idx;

    if (idx === -1) {
      caption.classList.remove("show");
      captionText.textContent = "";
      return;
    }

    var line = SUBTITLES[idx];
    paintLine(line);

    // 整句模式才有容器级的弹入；逐字模式由每个字自己动
    captionText.classList.remove("pop");
    if (!line.char) {
      void captionText.offsetWidth;
      captionText.classList.add("pop");
    }

    caption.classList.add("show");
  }

  if (audio) {
    audio.addEventListener("timeupdate", function () { syncCaption(audio.currentTime); });
    audio.addEventListener("seeked", function () { syncCaption(audio.currentTime); });

    audio.addEventListener("ended", function () {
      activeLine = -1;
      if (caption) {
        caption.classList.remove("show");
        captionText.textContent = "";
      }
    });

    audio.addEventListener("pause", function () {
      // 暂停时保留当前那句，逐字的动画也一起停住
      if (caption) caption.classList.add("paused");
    });

    audio.addEventListener("play", function () {
      if (caption) caption.classList.remove("paused");
    });
  }

  /* ---------------------------------------------------------
     互动：点一下落雪、划过留星光、不开心的时候点一下
     --------------------------------------------------------- */

  var puffs = [];
  var sparks = [];
  var pressing = false;
  var lastSpark = 0;

  function spawnPuff(x, y) {
    if (reduce) return;
    for (var i = 0; i < 14; i++) {
      var angle = Math.random() * Math.PI * 2;
      var power = Math.random() * 2.6 + 0.5;
      puffs.push({
        x: x * dpr,
        y: y * dpr,
        vx: Math.cos(angle) * power * dpr,
        vy: (Math.sin(angle) * power - 1.4) * dpr,
        r: (Math.random() * 2.2 + 1.1) * dpr,
        life: 1,
        decay: Math.random() * 0.006 + 0.005
      });
    }
  }

  function spawnSpark(x, y) {
    sparks.push({
      x: x * dpr,
      y: y * dpr,
      r: (Math.random() * 11 + 9) * dpr,
      life: 1
    });
  }

  // 点在按钮、链接、图片上时不触发落雪，避免抢走点击
  function onUI(el) {
    return !!(el && el.closest && el.closest("button, a, input, textarea, .lightbox"));
  }

  window.addEventListener("pointerdown", function (e) {
    if (onUI(e.target)) return;
    pressing = true;
    spawnPuff(e.clientX, e.clientY);
  });

  window.addEventListener("pointermove", function (e) {
    if (!pressing) return;
    var now = Date.now();
    if (now - lastSpark < 32) return;
    lastSpark = now;
    spawnSpark(e.clientX, e.clientY);
  });

  window.addEventListener("pointerup", function () { pressing = false; });
  window.addEventListener("pointercancel", function () { pressing = false; });

  /* ---------------------------------------------------------
     不开心的时候：随机一句话
     --------------------------------------------------------- */

  var COMFORT = [
    "撑不住了就说，我在。",
    "今天先难过，明天再说。",
    "不许一个人硬扛。",
    "难过也是可以很大声的。",
    "不用急着好起来。",
    "给你留了位置，什么时候来都行。",
    "想说的时候再说，我等。",
    "笨蛋也可以有撑不住的时候。"
  ];

  var comfortBtn = document.getElementById("comfortBtn");
  var comfortText = document.getElementById("comfortText");
  var comfortIdx = -1;

  if (comfortBtn && comfortText) {
    comfortBtn.addEventListener("click", function () {
      var i = comfortIdx;
      while (i === comfortIdx && COMFORT.length > 1) {
        i = (Math.random() * COMFORT.length) | 0;
      }
      comfortIdx = i;

      comfortText.classList.remove("show");
      window.setTimeout(function () {
        comfortText.textContent = COMFORT[i];
        comfortText.classList.add("show");
      }, 130);
    });
  }

  /* ---------------------------------------------------------
     点击图片放大
     --------------------------------------------------------- */

  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightboxImg");
  var lightboxClose = document.getElementById("lightboxClose");

  if (lightbox && lightboxImg && lightboxClose) {
    var openLightbox = function (src, alt) {
      lightboxImg.src = src;
      lightboxImg.alt = alt || "";
      lightbox.classList.add("show");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.classList.add("lb-open");
    };

    var closeLightbox = function () {
      lightbox.classList.remove("show");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.classList.remove("lb-open");
      window.setTimeout(function () {
        if (!lightbox.classList.contains("show")) lightboxImg.src = "";
      }, 320);
    };

    var shots = document.querySelectorAll(".shot-btn");
    for (var s = 0; s < shots.length; s++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          var img = btn.querySelector("img");
          openLightbox(btn.getAttribute("data-full"), img ? img.alt : "");
        });
      })(shots[s]);
    }

    lightboxClose.addEventListener("click", closeLightbox);

    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && lightbox.classList.contains("show")) closeLightbox();
    });
  }

  /* ---------------------------------------------------------
     页面从后台回来时，别让动画卡住
     --------------------------------------------------------- */

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      running = false;
    } else if (!running) {
      running = true;
      if (!reduce) window.requestAnimationFrame(frame);
    }
  });
})();
