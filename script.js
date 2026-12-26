/* ========================================
   OUR LITTLE STORY — INTERACTIONS & CANVAS
   ======================================== */

(() => {
  "use strict";

  /* ========================================
     ELEMENTS
     ======================================== */

  const $ = (selector) => document.querySelector(selector);

  const introScene = $("#introScene");
  const roseScene = $("#roseScene");
  const cardScene = $("#cardScene");

  const startButton = $("#startButton");
  const roseTap = $("#roseTap");
  const roseHint = $("#roseHint");

  const canvas = $("#artCanvas");
  const ctx = canvas.getContext("2d", { alpha: true });

  const spotifyPlayer = $("#spotifyPlayer");
  const musicToggle = $("#musicToggle");
  const musicLabel = $("#musicLabel");


  /* ========================================
     GLOBAL STATE
     ======================================== */

  let sceneState = "intro";

  let particles = [];

  let animationFrame = 0;

  let roseReady = false;
  let transitionStarted = false;

  let lastFrame = 0;

  let width = 0;
  let height = 0;

  let pixelRatio = 1;

  let musicNoticeTimer = null;

  const reducedMotion =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;


  /* ========================================
     HELPER FUNCTIONS
     ======================================== */

  const rand = (min, max) =>
    Math.random() * (max - min) + min;

  const clamp = (value, min, max) =>
    Math.max(min, Math.min(max, value));


  /* ========================================
     CANVAS RESIZE
     ======================================== */

  function resizeCanvas() {

    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);

    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);

    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.setTransform(
      pixelRatio,
      0,
      0,
      pixelRatio,
      0,
      0
    );

    if (sceneState === "rose" && roseParticles.length) {
      drawRoseScene(performance.now());
    }

  }


  /* ========================================
     SCENE TRANSITION
     ======================================== */

  function switchScene(from, to) {

    from.classList.remove("active");

    to.classList.add("active");

    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth"
    });

  }


  /* ========================================
     OLD PIXEL ROSE SYSTEM
     ======================================== */

  const ease = (t) =>
    t < .5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const mix = (a, b, t) => a + (b - a) * t;
  const small = () => window.innerWidth < 700;
  const SPEED = reducedMotion ? .4 : 1;

  const makeCanvas = (w, h) => Object.assign(
    document.createElement("canvas"),
    { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) }
  );

  function samplePixels(sourceCanvas, step) {
    const w = sourceCanvas.width;
    const h = sourceCanvas.height;
    const data = sourceCanvas.getContext("2d", {
      willReadFrequently: true
    }).getImageData(0, 0, w, h).data;

    const points = [];

    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        const i = ((y | 0) * w + (x | 0)) * 4;

        if (data[i + 3] > 110) {
          points.push({
            x,
            y,
            r: data[i],
            g: data[i + 1],
            b: data[i + 2]
          });
        }
      }
    }

    return points;
  }

  const shuffle = (array) => {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.random() * (i + 1) | 0;
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  };

  function petalShape(g, angle, len, wid, dist, c1, c2) {
    g.save();
    g.rotate(angle);
    g.translate(0, -dist);

    const grad = g.createRadialGradient(0, 8, 4, 0, -len * .35, len);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);

    g.beginPath();
    g.moveTo(0, 22);
    g.bezierCurveTo(-wid, 12, -wid * 1.12, -len * .9, -wid * .3, -len);
    g.quadraticCurveTo(0, -len * .86, wid * .3, -len);
    g.bezierCurveTo(wid * 1.12, -len * .9, wid, 12, 0, 22);

    g.fillStyle = grad;
    g.shadowColor = "rgba(40,0,8,.65)";
    g.shadowBlur = 12;
    g.fill();

    g.shadowBlur = 0;
    g.strokeStyle = "rgba(255,125,140,.75)";
    g.lineWidth = 2.4;
    g.stroke();
    g.restore();
  }

  function leaf(g, x, y, angle, len) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);

    const grad = g.createLinearGradient(0, -30, len, 30);
    grad.addColorStop(0, "#174d2b");
    grad.addColorStop(1, "#58a05a");

    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(len * .25, -len * .46, len * .75, -len * .34, len, 0);
    g.bezierCurveTo(len * .7, len * .38, len * .25, len * .4, 0, 0);
    g.fill();

    g.strokeStyle = "#a9d48f";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(4, 0);
    g.quadraticCurveTo(len * .5, -6, len * .9, 0);

    for (let i = 1; i < 4; i++) {
      const px = len * i * .2;
      g.moveTo(px, -3);
      g.lineTo(px + 18, -18);
      g.moveTo(px, -3);
      g.lineTo(px + 18, 14);
    }

    g.stroke();
    g.restore();
  }

  function drawRose() {
    const roseCanvas = makeCanvas(400, 600);
    const g = roseCanvas.getContext("2d");

    g.lineCap = "round";
    g.strokeStyle = "#23663a";
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(200, 250);
    g.bezierCurveTo(220, 350, 172, 450, 196, 585);
    g.stroke();

    g.strokeStyle = "#5c9c58";
    g.lineWidth = 3;
    g.stroke();

    leaf(g, 199, 420, -.55, 135);
    leaf(g, 189, 470, Math.PI + .5, 125);

    for (const a of [2.35, 3.14, 3.95]) {
      leaf(g, 200, 285, a - 1.57, 85);
    }

    g.save();
    g.translate(200, 195);
    g.scale(1, .9);

    for (let i = 0; i < 6; i++) {
      petalShape(g, i * 1.047 + .15, 128, 92, 22, "#4d0312", "#c20f2e");
    }

    for (let i = 0; i < 5; i++) {
      petalShape(g, i * 1.257 + .75, 98, 73, 14, "#5e0415", "#dc1a39");
    }

    for (let i = 0; i < 5; i++) {
      petalShape(g, i * 1.257 + .1, 70, 52, 8, "#65051a", "#ea2a47");
    }

    for (let i = 0; i < 4; i++) {
      petalShape(g, i * 1.571 + .6, 47, 36, 4, "#4a0211", "#d41635");
    }

    g.fillStyle = "#7c0820";
    g.beginPath();
    g.arc(0, 0, 30, 0, 7);
    g.fill();

    for (let i = 0; i < 6; i++) {
      const r = 30 - i * 4.4;
      const a = i * 2.2;
      g.strokeStyle = i % 2 ? "#ff6074" : "#e0223f";
      g.lineWidth = 5 - i * .4;
      g.beginPath();
      g.arc(Math.cos(a) * 2, Math.sin(a) * 2, r, a, a + 4.1);
      g.stroke();
    }

    g.restore();
    return roseCanvas;
  }

  const roseImage = drawRose();

  function roseBox() {
    const h = Math.min(height * .76, width * 1.4, 640);
    const w = h * 2 / 3;

    return {
      x: (width - w) / 2,
      y: Math.max(12, (height - h) / 2 - height * .035),
      w,
      h,
      scale: h / 600
    };
  }
    let roseParticles = [];
  let roseStars = [];
  let morph = null;
  let roseSceneStartedAt = 0;

  function buildRose() {
    const step = small() ? 4.6 : 4;

    roseParticles = samplePixels(roseImage, step).map(point => ({
      ...point,
      step,
      sx: rand(0, width),
      sy: rand(0, height),
      delay: Math.random() * .35 + (point.y > 300 ? 0 : .08),
      angle: rand(0, Math.PI * 2),
      random: Math.random()
    }));

    roseStars = Array.from(
      { length: small() ? 28 : 48 },
      () => ({
        angle: rand(0, Math.PI * 2),
        radius: rand(.35, .72),
        size: rand(1, 3),
        speed: rand(.04, .14) * (Math.random() < .5 ? -1 : 1),
        phase: rand(0, Math.PI * 2)
      })
    );
  }

  function drawGlow(x, y, radius, alpha) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(255,80,110,${.6 * alpha})`);
    gradient.addColorStop(.55, `rgba(255,190,170,${.28 * alpha})`);
    gradient.addColorStop(1, "rgba(255,190,170,0)");

    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function drawSparkle(x, y, size, alpha, color = "#fff1c9") {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x - size * 2, y - .5, size * 4, 1);
    ctx.fillRect(x - .5, y - size * 2, 1, size * 4);
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
    ctx.globalAlpha = 1;
  }

  function drawRoseScene(now) {
    const t = (now - roseSceneStartedAt) / (4200 * SPEED);
    const box = roseBox();
    const time = now / 1000;

    const centerX = box.x + box.w / 2;
    const centerY = box.y + 195 * box.scale;

    ctx.clearRect(0, 0, width, height);
    drawGlow(
      centerX,
      centerY,
      box.w * .75,
      clamp(t, 0, 1) * (.85 + Math.sin(time * 2) * .15)
    );

    const solid = clamp((t - .8) / .3, 0, 1);

    if (solid > 0) {
      ctx.globalAlpha = solid * .8;
      ctx.drawImage(roseImage, box.x, box.y, box.w, box.h);
      ctx.globalAlpha = 1;
    }

    for (const p of roseParticles) {
      const progress = ease(clamp((t - p.delay) / .55, 0, 1));
      const targetX = box.x + p.x * box.scale;
      const targetY = box.y + p.y * box.scale;

      const x = mix(p.sx, targetX, progress)
        + Math.sin(time * 1.5 + p.angle) * (14 * (1 - progress) + .5);

      const y = mix(p.sy, targetY, progress)
        + Math.cos(time * 1.3 + p.angle) * (14 * (1 - progress) + .5);

      const size = p.step * box.scale * (p.random < .04 ? 1.5 : .92);

      ctx.globalAlpha = .25 + .75 * progress;
      ctx.fillStyle =
        p.random < .015 && Math.sin(time * 3 + p.angle * 5) > .6
          ? "#fff0d0"
          : `rgb(${p.r},${p.g},${p.b})`;

      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }

    ctx.globalAlpha = 1;

    for (const star of roseStars) {
      const angle = star.angle + time * star.speed;
      const x = centerX + Math.cos(angle) * box.w * star.radius;
      const y = centerY + Math.sin(angle) * box.w * star.radius * 1.1;

      drawSparkle(
        x,
        y,
        star.size,
        (.35 + .65 * Math.abs(Math.sin(time * 1.7 + star.phase))) * clamp(t * 2, 0, 1),
        star.phase > Math.PI ? "#ffd470" : "#ffffff"
      );
    }

    if (t >= 1.05 && !roseReady && sceneState === "rose") {
      roseReady = true;
      roseTap.disabled = false;
      roseHint.classList.add("visible");
    }
  }

  function animateRose(timestamp) {
    if (sceneState !== "rose") return;

    drawRoseScene(timestamp);

    animationFrame = requestAnimationFrame(animateRose);
  }

  function startRose() {
    sceneState = "rose";

    switchScene(introScene, roseScene);

    document.body.appendChild(canvas);
    document.body.classList.add("pixel-active");

    canvas.style.position = "fixed";
    canvas.style.left = "0";
    canvas.style.top = "0";
    canvas.style.zIndex = "20";
    canvas.style.pointerEvents = "none";

    resizeCanvas();
    buildRose();

    roseReady = false;
    transitionStarted = false;

    roseTap.disabled = true;
    roseHint.classList.remove("visible");

    roseSceneStartedAt = performance.now();

    cancelAnimationFrame(animationFrame);
    animationFrame = requestAnimationFrame(animateRose);
  }

  /* ========================================
     CREATE ANNIVERSARY CARD PIXELS
     ======================================== */

  function createCardTargets() {

    const off = document.createElement("canvas");

    off.width = Math.max(
      360,
      Math.min(700, Math.round(width * .82))
    );

    off.height = Math.round(
      off.width * .64
    );

    const c = off.getContext("2d");

    const w = off.width;
    const h = off.height;


    /* CARD BACKGROUND */

    const gradient = c.createLinearGradient(
      0, 0, w, h
    );

    gradient.addColorStop(0, "#fff0f4");

    gradient.addColorStop(.55, "#ffdce6");

    gradient.addColorStop(1, "#f8e6ed");

    c.fillStyle = gradient;

    c.fillRect(0, 0, w, h);


    /* CARD BORDER */

    c.strokeStyle = "#bd8e4e";

    c.lineWidth = 3;

    c.strokeRect(
      9,
      9,
      w - 18,
      h - 18
    );

    c.strokeStyle = "rgba(181,31,66,.35)";

    c.lineWidth = 1;

    c.strokeRect(
      19,
      19,
      w - 38,
      h - 38
    );


    /* CARD TEXT */

    c.textAlign = "center";

    c.fillStyle = "#a23b56";

    c.font = "600 15px sans-serif";

    c.fillText(
      "HAPPY ANNIVERSARY",
      w / 2,
      h * .22
    );


    c.fillStyle = "#7d1d38";

    c.font = `500 ${Math.round(w * .085)}px Georgia`;

    c.fillText(
      "Our Little",
      w / 2,
      h * .43
    );


    c.fillStyle = "#c34b6a";

    c.font = `italic 500 ${Math.round(w * .09)}px Georgia`;

    c.fillText(
      "Forever",
      w / 2,
      h * .56
    );


    c.fillStyle = "#a46b49";

    c.font = "600 15px sans-serif";

    c.fillText(
      "26.12.2026",
      w / 2,
      h * .83
    );


    /* DECORATIVE PIXEL FLOWERS */

    c.fillStyle = "rgba(178,54,83,.28)";

    for (const [x, y] of [
      [w * .12, h * .22],
      [w * .88, h * .72],
      [w * .14, h * .76],
      [w * .86, h * .22]
    ]) {

      for (let i = 0; i < 8; i++) {

        const a = i * Math.PI / 4;

        c.fillRect(
          x + Math.cos(a) * 10 - 3,
          y + Math.sin(a) * 10 - 3,
          6,
          6
        );

      }

      c.fillRect(
        x - 3,
        y - 3,
        6,
        6
      );

    }


    /* CONVERT CARD TO PIXELS */

    const data = c.getImageData(
      0,
      0,
      w,
      h
    ).data;
        const points = [];
    const cardRect = $("#anniversaryCard").getBoundingClientRect();

    const step = reducedMotion ? 7 : 5;

    for (let y = 0; y < h; y += step) {

      for (let x = 0; x < w; x += step) {

        const i = (y * w + x) * 4;

        if (data[i + 3] > 100) {

          points.push({

            x:
              cardRect.left +
              (x / w) * cardRect.width,

            y:
              cardRect.top +
              (y / h) * cardRect.height,

            color: `rgba(
              ${data[i]},
              ${data[i + 1]},
              ${data[i + 2]},
              ${data[i + 3] / 255}
            )`

          });

        }

      }

    }

    return points;

  }


  /* ========================================
     OLD ROSE PARTICLES SCATTER AND FORM CARD
     ======================================== */

  function parseRGBA(value) {
    const match = value.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
    return match
      ? [Number(match[1]), Number(match[2]), Number(match[3])]
      : [255, 240, 244];
  }

  function startMorph() {
    if (sceneState !== "rose" || !roseReady || transitionStarted) return;

    transitionStarted = true;
    sceneState = "morph";
    roseTap.disabled = true;
    roseHint.classList.remove("visible");

    cancelAnimationFrame(animationFrame);

    // เปิดฉากการ์ดไว้ด้านหลัง เพื่อให้พิกัดเป้าหมายตรงกับการ์ดจริง
    roseScene.classList.remove("active");
    cardScene.classList.add("active");

    const card = $("#anniversaryCard");
    const cardRect = card.getBoundingClientRect();
    const targets = createCardTargets();

    const targetLimit = small() ? 3200 : 5200;
    const targetStride = Math.max(1, Math.ceil(targets.length / targetLimit));
    const sampledTargets = targets.filter((_, index) => index % targetStride === 0);

    const source = shuffle(roseParticles.slice());
    const destination = shuffle(sampledTargets.slice());
    const count = Math.max(source.length, destination.length);
    const box = roseBox();

    const parts = Array.from({ length: count }, (_, index) => {
      const sourcePoint = source[index % source.length];
      const targetPoint = destination[index % destination.length];

      const x = box.x + sourcePoint.x * box.scale;
      const y = box.y + sourcePoint.y * box.scale;

      const angle = Math.atan2(
        y - (box.y + 220 * box.scale),
        x - width / 2
      ) + rand(-.7, .7);

      const distance = rand(.1, .55) * Math.min(width, height);
      const rgb = parseRGBA(targetPoint.color);

      return {
        x,
        y,
        mx: x + Math.cos(angle) * distance,
        my: y + Math.sin(angle) * distance,
        tx: targetPoint.x,
        ty: targetPoint.y,
        from: [sourcePoint.r, sourcePoint.g, sourcePoint.b],
        to: rgb,
        sizeFrom: sourcePoint.step * box.scale,
        sizeTo: Math.max(2, 5 * pixelRatio / 1.5),
        delay: Math.random() * .16,
        angle: rand(0, Math.PI * 2)
      };
    });

    morph = {
      parts,
      startedAt: performance.now(),
      duration: 4200 * SPEED,
      shown: false
    };

    animationFrame = requestAnimationFrame(drawMorph);
  }

  function drawMorph(now) {
    if (!morph || sceneState !== "morph") return;

    const progress = (now - morph.startedAt) / morph.duration;
    const cardRect = $("#anniversaryCard").getBoundingClientRect();
    const box = roseBox();

    ctx.clearRect(0, 0, width, height);

    const roseFade = clamp(1 - progress / .14, 0, 1);

    if (roseFade > 0) {
      drawGlow(width / 2, box.y + 195 * box.scale, box.w * .75, roseFade);
      ctx.globalAlpha = roseFade * .8;
      ctx.drawImage(roseImage, box.x, box.y, box.w, box.h);
      ctx.globalAlpha = 1;
    }

    if (progress > .5) {
      drawGlow(
        width / 2,
        cardRect.top + cardRect.height / 2,
        cardRect.height * .7,
        clamp((progress - .5) * 3, 0, 1) * clamp((1.3 - progress) * 3, 0, 1)
      );
    }

    if (progress >= 1 && !morph.shown) {
      morph.shown = true;
    }

    const fadeOut = clamp(1 - (progress - 1.06) / .24, 0, 1);

    if (fadeOut <= 0) {
      morph = null;
      finishCardScene();
      return;
    }

    for (let i = 0; i < morph.parts.length; i++) {
      const p = morph.parts[i];

      const scatterProgress = ease(clamp(progress / .34, 0, 1));
      const cardProgress = ease(clamp((progress - .32 - p.delay) / .5, 0, 1));

      const x = mix(mix(p.x, p.mx, scatterProgress), p.tx, cardProgress)
        + Math.sin(progress * 14 + p.angle) * 12 * scatterProgress * (1 - cardProgress);

      const y = mix(mix(p.y, p.my, scatterProgress), p.ty, cardProgress)
        + Math.cos(progress * 12 + p.angle) * 12 * scatterProgress * (1 - cardProgress);

      const rgb = p.from.map((from, index) =>
        mix(from, p.to[index], cardProgress) | 0
      );

      const size = mix(p.sizeFrom, p.sizeTo, cardProgress);

      ctx.globalAlpha = fadeOut;
      ctx.fillStyle = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);

      if (i % 90 === 0 && cardProgress < .95) {
        drawSparkle(x, y, 2.4, Math.abs(Math.sin(progress * 25 + p.angle)) * scatterProgress);
      }
    }

    ctx.globalAlpha = 1;
    animationFrame = requestAnimationFrame(drawMorph);
  }

  /* ========================================
     SHOW ANNIVERSARY CARD
     ======================================== */

  function finishCardScene() {

    cancelAnimationFrame(animationFrame);

    sceneState = "card";
    roseScene.classList.remove("active");
    cardScene.classList.add("active");

    document.body.classList.remove("pixel-active");
    ctx.clearRect(0, 0, width, height);

    const card = $("#anniversaryCard");

    requestAnimationFrame(() => {
      card.classList.add("formed");
    });

    window.setTimeout(() => {
      $("#pixelMessage").classList.add("visible");
    }, 950);

    window.setTimeout(() => {
      $("#storySection").scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth"
      });
    }, 5600);

  }


  /* ========================================
     START BUTTON
     ======================================== */

  startButton.addEventListener("click", () => {

  startRose();

});


  /* ========================================
     ROSE CLICK
     ======================================== */

  roseTap.addEventListener(
    "click",
    startMorph
  );


  /* ========================================
     WINDOW RESIZE
     ======================================== */

  window.addEventListener("resize", () => {

    if (sceneState === "rose") {

      resizeCanvas();

      buildRose();

      roseReady = false;

      roseTap.disabled = true;

      lastFrame = 0;

    }

  });


  /* ========================================
     SCROLL REVEAL
     ======================================== */

  const revealObserver = new IntersectionObserver(
    (entries) => {

      entries.forEach(entry => {

        if (entry.isIntersecting) {

          entry.target.classList.add("is-visible");

          revealObserver.unobserve(entry.target);

        }

      });

    },
    {
      threshold: .16
    }
  );


  document.querySelectorAll(".reveal").forEach(el => {

    revealObserver.observe(el);

  });


  /* ========================================
     INTERACTIVE LOVE LETTER
     ======================================== */
       const envelope = $("#envelopeButton");

  envelope.addEventListener("click", () => {

    const opened = envelope.classList.toggle("open");

    envelope.setAttribute(
      "aria-expanded",
      String(opened)
    );

    envelope.setAttribute(
      "aria-label",
      opened ? "ปิดจดหมาย" : "เปิดจดหมาย"
    );

    $(".envelope-instruction").textContent =
      opened
        ? "A LITTLE MESSAGE FOR YOU"
        : "TAP TO OPEN";

  });


  /* ========================================
     ANNIVERSARY COUNTER
     ======================================== */

  function updateCounter() {

    const start = new Date(
      2026,
      9,
      26,
      0,
      0,
      0
    );

    // October is month 9.

    const now = new Date();

    let diff = Math.max(
      0,
      now.getTime() - start.getTime()
    );


    const days = Math.floor(
      diff / 86400000
    );

    diff %= 86400000;


    const hours = Math.floor(
      diff / 3600000
    );

    diff %= 3600000;


    const minutes = Math.floor(
      diff / 60000
    );

    diff %= 60000;


    const seconds = Math.floor(
      diff / 1000
    );


    $("#days").textContent =
      String(days);

    $("#hours").textContent =
      String(hours).padStart(2, "0");

    $("#minutes").textContent =
      String(minutes).padStart(2, "0");

    $("#seconds").textContent =
      String(seconds).padStart(2, "0");

  }


  updateCounter();

  window.setInterval(
    updateCounter,
    1000
  );


  /* ========================================
     MUSIC NOTIFICATION
     ======================================== */

  function showMusicNotice(message) {

    musicNotice.textContent = message;

    musicNotice.classList.add("show");

    clearTimeout(musicNoticeTimer);

    musicNoticeTimer = window.setTimeout(() => {

      musicNotice.classList.remove("show");

    }, 4200);

  }


  /* ========================================
     PLAY MUSIC
     ======================================== */

  async function playMusic() {

    try {

      await music.play();

      musicToggle.classList.add("playing");

      musicLabel.textContent = "MUSIC ON";

      musicToggle.setAttribute(
        "aria-label",
        "หยุดเพลง"
      );

    } catch (error) {

      musicToggle.classList.remove("playing");

      musicLabel.textContent = "MUSIC OFF";


      if (
        error &&
        error.name === "NotSupportedError"
      ) {

        showMusicNotice(
          "ยังไม่มีไฟล์เพลง: เพิ่มไฟล์ที่ได้รับอนุญาตไว้ที่ music/photograph.mp3"
        );

      } else {

        showMusicNotice(
          "เบราว์เซอร์ยังไม่อนุญาตให้เล่นเพลง กดปุ่มเพลงอีกครั้งได้เลย"
        );

      }

    }

  }


  /* ========================================
     MUSIC CONTROL BUTTON
     ======================================== */

  musicToggle.addEventListener(
    "click",
    async () => {

      if (music.paused) {

        await playMusic();

      } else {

        music.pause();

        musicToggle.classList.remove("playing");

        musicLabel.textContent = "MUSIC OFF";

        musicToggle.setAttribute(
          "aria-label",
          "เปิดเพลง"
        );

      }

    }
  );


  /* ========================================
   SPOTIFY PLAYER CONTROL
   ======================================== */

musicToggle.addEventListener("click", () => {

  const isOpen = spotifyPlayer.classList.toggle("show");

  musicToggle.classList.toggle("playing", isOpen);

  musicLabel.textContent = isOpen
    ? "CLOSE MUSIC"
    : "OPEN MUSIC";

  musicToggle.setAttribute(
    "aria-label",
    isOpen ? "ปิดเครื่องเล่นเพลง" : "เปิดเครื่องเล่นเพลง"
  );

  musicToggle.setAttribute(
    "aria-expanded",
    String(isOpen)
  );

});


  /* ========================================
     FLOATING FLOWER PETALS
     ======================================== */

  const petalLayer = $("#petalLayer");

  function spawnPetal() {

    if (
      document.hidden ||
      petalLayer.childElementCount > 12
    ) {

      return;

    }

    const petal = document.createElement("span");

    petal.className = "floating-petal";

    petal.textContent =
      Math.random() > .5 ? "✿" : "❀";

    petal.style.left = `${rand(0, 100)}%`;

    petal.style.setProperty(
      "--drift",
      `${rand(-100, 100)}px`
    );

    petal.style.animationDuration =
      `${rand(9, 16)}s`;

    petal.style.opacity =
      String(rand(.25, .7));

    petalLayer.appendChild(petal);


    petal.addEventListener(
      "animationend",
      () => petal.remove(),
      { once: true }
    );

  }


  if (!reducedMotion) {

    window.setInterval(
      spawnPetal,
      1450
    );

  }


  /* ========================================
     PAGE VISIBILITY
     ======================================== */

  document.addEventListener(
    "visibilitychange",
    () => {

      if (
        document.hidden &&
        sceneState === "rose"
      ) {

        cancelAnimationFrame(animationFrame);

      } else if (
        !document.hidden &&
        sceneState === "rose" &&
        !transitionStarted
      ) {

        lastFrame = 0;

        animationFrame = requestAnimationFrame(
          animateRose
        );

      }

    }
  );

})();