/* =========================================================
   Carta de cumpleaños para Polet · Interacciones y animaciones
   Optimizado para celulares (menos partículas, toques, etc.)
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const rand = (a, b) => Math.random() * (b - a) + a;
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = () => innerWidth < 768;
  const isTouch = matchMedia("(pointer: coarse)").matches;
  // Calidad de efectos: menos partículas en celular para que vaya fluido
  const Q = () => (isSmall() ? 0.6 : 1);
  const maxDpr = () => Math.min(window.devicePixelRatio || 1, isSmall() ? 1.5 : 2);

  const PALETTE = ["#ff3fa4", "#ff1f8e", "#ff8cc8", "#c77dff", "#8a2be2", "#a6ff00", "#3ff4d4", "#ffffff"];

  /* ---------- Utilidades de dibujo ---------- */
  function drawHeart(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.3);
    ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
    ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
    ctx.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
    ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
    ctx.fill();
  }
  function drawStar(ctx, x, y, s, rot = 0) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + rot;
      const r = i % 2 ? s * 0.32 : s;
      ctx.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
  }

  /* =========================================================
     1. Partículas de fondo
     ========================================================= */
  (function background() {
    const c = $("#bgCanvas");
    const ctx = c.getContext("2d");
    let w = 0, h = 0, dpr = 1, lastW = 0, parts = [];
    let visible = true;

    const make = (init) => ({
      x: Math.random() * w,
      y: init ? Math.random() * h : h + 20 * dpr,
      r: rand(1, 3.2) * dpr,
      vy: -rand(0.15, 0.5) * dpr,
      vx: rand(-0.1, 0.1) * dpr,
      t: Math.random() * Math.PI * 2,
      ts: rand(0.01, 0.035),
      color: pick(PALETTE),
      type: Math.random() < 0.15 ? "heart" : Math.random() < 0.35 ? "star" : "dot",
    });

    function resize() {
      dpr = maxDpr();
      w = c.width = innerWidth * dpr;
      h = c.height = innerHeight * dpr;
      // En celular, la barra del navegador cambia la altura al hacer scroll:
      // sólo regeneramos partículas si cambió el ancho.
      if (innerWidth !== lastW) {
        lastW = innerWidth;
        const n = Math.min(isSmall() ? 38 : 90, Math.floor((innerWidth * innerHeight) / 14000));
        parts = Array.from({ length: n }, () => make(true));
      }
    }

    function frame() {
      if (visible) {
        const glow = !isSmall();
        ctx.clearRect(0, 0, w, h);
        for (const p of parts) {
          p.t += p.ts;
          p.x += p.vx + Math.sin(p.t) * 0.25 * dpr;
          p.y += p.vy;
          if (p.y < -20 * dpr) Object.assign(p, make(false));
          if (p.x < -20) p.x = w + 10; else if (p.x > w + 20) p.x = -10;
          ctx.globalAlpha = Math.max(0, Math.min(1, 0.45 + Math.sin(p.t * 2) * 0.45));
          ctx.fillStyle = p.color;
          if (glow) { ctx.shadowColor = p.color; ctx.shadowBlur = 10 * dpr; }
          if (p.type === "heart") drawHeart(ctx, p.x, p.y, p.r * 4);
          else if (p.type === "star") drawStar(ctx, p.x, p.y, p.r * 2.6, p.t);
          else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
      }
      if (!reduceMotion) requestAnimationFrame(frame);
    }

    resize();
    addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => { visible = !document.hidden; });
    frame();
  })();

  /* =========================================================
     2. Motor de efectos: confeti y fuegos artificiales
     ========================================================= */
  const FX = (() => {
    const c = $("#fxCanvas");
    const ctx = c.getContext("2d");
    let w, h, dpr, running = false;
    const parts = [];
    const MAX = () => (isSmall() ? 550 : 1400);

    function resize() {
      dpr = maxDpr();
      w = c.width = innerWidth * dpr;
      h = c.height = innerHeight * dpr;
    }
    resize();
    addEventListener("resize", resize);

    const add = (p) => { if (parts.length < MAX()) parts.push(p); };

    class Confetti {
      constructor(x, y, vx, vy) {
        Object.assign(this, { x, y, vx, vy });
        this.w = rand(6, 12) * dpr;
        this.h = rand(4, 7) * dpr;
        this.rot = Math.random() * 6.28;
        this.vr = rand(-0.25, 0.25);
        this.tilt = Math.random() * 6.28;
        this.color = pick(PALETTE);
        this.shape = Math.random() < 0.22 ? "heart" : Math.random() < 0.45 ? "circle" : "rect";
        this.life = 0;
      }
      update() {
        this.vy = this.vy * 0.96 + 0.18 * dpr;
        this.vx *= 0.97;
        this.x += this.vx + Math.sin(this.tilt) * 0.6 * dpr;
        this.y += this.vy;
        this.rot += this.vr;
        this.tilt += 0.08;
        if (this.y > h + 30 * dpr || ++this.life > 700) this.dead = true;
      }
      draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rot);
        ctx.scale(1, Math.cos(this.tilt));
        ctx.fillStyle = this.color;
        if (this.shape === "rect") ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
        else if (this.shape === "circle") { ctx.beginPath(); ctx.arc(0, 0, this.h * 0.7, 0, Math.PI * 2); ctx.fill(); }
        else drawHeart(ctx, 0, -this.w / 2, this.w * 1.1);
        ctx.restore();
      }
    }

    class Rocket {
      constructor(x, ty) {
        this.x = this.px = x;
        this.y = this.py = h;
        this.vx = rand(-1, 1) * dpr;
        this.vy = -Math.sqrt(2 * 0.12 * dpr * (h - ty));
        this.color = pick(PALETTE);
      }
      update() {
        this.px = this.x;
        this.py = this.y;
        this.vy += 0.12 * dpr;
        this.x += this.vx;
        this.y += this.vy;
        if (this.vy >= -0.5) { this.dead = true; explode(this.x, this.y, this.color); }
      }
      draw() {
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3 * dpr;
        ctx.beginPath();
        ctx.moveTo(this.px, this.py + 8 * dpr);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();
        ctx.globalCompositeOperation = "source-over";
      }
    }

    class Spark {
      constructor(x, y, vx, vy, color) {
        Object.assign(this, { x, y, vx, vy, color });
        this.px = x;
        this.py = y;
        this.alpha = 1;
        this.decay = rand(0.009, 0.02);
      }
      update() {
        this.px = this.x;
        this.py = this.y;
        this.vx *= 0.975;
        this.vy = this.vy * 0.975 + 0.045 * dpr;
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
        if (this.alpha <= 0) this.dead = true;
      }
      draw() {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = Math.max(this.alpha, 0);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2.2 * dpr;
        ctx.beginPath();
        ctx.moveTo(this.px, this.py);
        ctx.lineTo(this.x, this.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
    }

    function explode(x, y, color) {
      const second = pick(PALETTE);
      // Tamaño de la explosión relativo a la pantalla (más chica en celular)
      const size = Math.min(1, innerWidth / 900) * 0.5 + 0.5;
      if (Math.random() < 0.4) {
        // Explosión en forma de corazón 💖
        const n = isSmall() ? 54 : 70;
        const scale = rand(0.28, 0.4) * dpr * size;
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2;
          const hx = 16 * Math.sin(t) ** 3;
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          add(new Spark(x, y, hx * scale, hy * scale, i % 2 ? color : "#ff3fa4"));
        }
      } else {
        const n = isSmall() ? 60 : 90;
        for (let i = 0; i < n; i++) {
          const ang = Math.random() * Math.PI * 2;
          const sp = rand(1.5, 6.5) * dpr * size;
          add(new Spark(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp, i % 3 ? color : second));
        }
      }
    }

    function loop() {
      ctx.clearRect(0, 0, w, h);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.update();
        if (p.dead) { parts.splice(i, 1); continue; }
        p.draw();
      }
      if (parts.length) requestAnimationFrame(loop);
      else { running = false; ctx.clearRect(0, 0, w, h); }
    }
    const kick = () => { if (!running) { running = true; requestAnimationFrame(loop); } };

    return {
      burst(cx, cy, count = 120) {
        const x = cx * dpr, y = cy * dpr;
        const speed = isSmall() ? 0.75 : 1;
        const n = Math.round(count * Q());
        for (let i = 0; i < n; i++) {
          const ang = -Math.PI / 2 + rand(-0.5, 0.5) * Math.PI * 1.1;
          const sp = rand(6, 16) * dpr * speed;
          add(new Confetti(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp));
        }
        kick();
      },
      rain(count = 200) {
        const n = Math.round(count * Q());
        for (let i = 0; i < n; i++) {
          add(new Confetti(Math.random() * w, rand(-h * 0.6, -10), rand(-2, 2) * dpr, rand(1, 4) * dpr));
        }
        kick();
      },
      firework(xr = rand(0.15, 0.85), yr = rand(0.12, 0.38)) {
        add(new Rocket(xr * w, yr * h));
        kick();
      },
      show(n = 10, gap = 380) {
        for (let i = 0; i < n; i++) setTimeout(() => this.firework(), i * gap + rand(0, 150));
      },
    };
  })();

  const centerOf = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };

  const vibrate = (p) => { if (navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* sin soporte */ } } };

  /* =========================================================
     3. Música: "Happy Birthday" estilo cajita musical (WebAudio)
     ========================================================= */
  const musicBtn = $("#musicBtn");
  const Music = (() => {
    let ctx, master, timer, playing = false;
    const active = new Set();
    const F = { G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
                G3: 196, C3: 130.81, F3: 174.61 };
    const song = [
      ["G4", .75], ["G4", .25], ["A4", 1], ["G4", 1], ["C5", 1], ["B4", 2],
      ["G4", .75], ["G4", .25], ["A4", 1], ["G4", 1], ["D5", 1], ["C5", 2],
      ["G4", .75], ["G4", .25], ["G5", 1], ["E5", 1], ["C5", 1], ["B4", 1], ["A4", 2],
      ["F5", .75], ["F5", .25], ["E5", 1], ["C5", 1], ["D5", 1], ["C5", 3],
    ];
    const bass = ["C3", "G3", "G3", "C3", "C3", "F3", "C3", "G3", "C3"];

    function init() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      const delay = ctx.createDelay();
      delay.delayTime.value = 0.28;
      const fb = ctx.createGain();
      fb.gain.value = 0.28;
      master.connect(ctx.destination);
      master.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(ctx.destination);
      // iOS: "desbloquear" el audio con un buffer silencioso dentro del toque
      const b = ctx.createBuffer(1, 1, 22050);
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(0);
    }

    function tone(freq, t, dur, vol = 0.22, type = "triangle") {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.5);
      g.connect(master);
      [[type, 1, 1], ["sine", 2, 0.25], ["sine", 3, 0.08]].forEach(([tp, mult, v]) => {
        const o = ctx.createOscillator();
        const og = ctx.createGain();
        o.type = tp;
        o.frequency.value = freq * mult;
        og.gain.value = v;
        o.connect(og);
        og.connect(g);
        o.start(t);
        o.stop(t + dur + 0.6);
        active.add(o);
        o.onended = () => active.delete(o);
      });
    }

    function schedule() {
      const beat = 0.48;
      const start = ctx.currentTime + 0.12;
      let t = start;
      for (const [n, d] of song) { tone(F[n], t, d * beat * 0.9); t += d * beat; }
      let bt = start + beat;
      for (const b of bass) { tone(F[b], bt, beat * 2.6, 0.12, "sine"); bt += beat * 3; }
      const total = t - start + 1.6;
      timer = setTimeout(() => { if (playing) schedule(); }, total * 1000);
    }

    function start() {
      init();
      if (!ctx || playing) return;
      if (ctx.state !== "running") ctx.resume();
      playing = true;
      schedule();
      musicBtn.classList.add("playing");
    }
    function stop() {
      if (!ctx) return;
      playing = false;
      clearTimeout(timer);
      active.forEach((o) => { try { o.stop(); } catch (e) { /* ya detenido */ } });
      active.clear();
      musicBtn.classList.remove("playing");
    }
    function chime() {
      if (!ctx) return;
      if (ctx.state !== "running") ctx.resume();
      const t = ctx.currentTime;
      ["C5", "E5", "G5"].forEach((n, i) => tone(F[n] * 2, t + i * 0.08, 0.3, 0.12, "sine"));
    }
    // Pausar la música si la usuaria cambia de app / bloquea el celular
    let wasPlaying = false;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { wasPlaying = playing; if (playing) stop(); }
      else if (wasPlaying) start();
    });
    return { start, stop, chime, toggle: () => (playing ? stop() : start()) };
  })();

  musicBtn.addEventListener("click", Music.toggle);

  /* =========================================================
     4. Telarañas generadas en SVG
     ========================================================= */
  $$(".web").forEach((svg) => {
    const R = 300, radials = 8, rings = 7;
    svg.setAttribute("viewBox", `0 0 ${R} ${R}`);
    const pt = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
    const angles = Array.from({ length: radials }, (_, i) => (i / (radials - 1)) * (Math.PI / 2));
    let d = "";
    angles.forEach((a) => {
      const [x, y] = pt(a, R * 1.05);
      d += `M0 0 L${x.toFixed(1)} ${y.toFixed(1)} `;
    });
    for (let k = 1; k <= rings; k++) {
      const r = (k / rings) * R * 0.95;
      for (let i = 0; i < angles.length - 1; i++) {
        const [x1, y1] = pt(angles[i], r);
        const [x2, y2] = pt(angles[i + 1], r);
        const [cx, cy] = pt((angles[i] + angles[i + 1]) / 2, r * 0.82);
        d += `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)} `;
      }
    }
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  });

  /* =========================================================
     5. Inicio: nombre letra por letra
     ========================================================= */
  const heroName = $("#heroName");
  heroName.textContent = "";
  [...heroName.dataset.text].forEach((ch, i) => {
    const s = document.createElement("span");
    s.className = "ch" + (ch === "!" ? " bang" : "");
    s.style.setProperty("--i", i);
    s.textContent = ch;
    heroName.appendChild(s);
  });

  /* =========================================================
     6. Abrir el casillero
     ========================================================= */
  const locker = $("#locker");
  $("#openLocker").addEventListener("click", () => {
    locker.classList.add("open");
    document.body.classList.remove("locked");
    document.body.classList.add("opened");
    window.scrollTo(0, 0);
    Music.start();
    vibrate([30, 40, 30]);
    setTimeout(() => {
      $(".hero").classList.add("play");
      FX.burst(innerWidth * 0.2, innerHeight * 0.85, 110);
      FX.burst(innerWidth * 0.8, innerHeight * 0.85, 110);
    }, 700);
    setTimeout(() => FX.rain(160), 1500);
    setTimeout(() => locker.classList.add("gone"), 1800);
  });

  /* =========================================================
     7. Revelado al hacer scroll + navegación activa
     ========================================================= */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -5% 0px" }
  );
  $$(".reveal, .letter .line").forEach((el) => io.observe(el));

  const navLinks = $$(".dock a");
  const setActive = (id) => navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + id));
  const navIO = new IntersectionObserver(
    (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); }),
    { rootMargin: "-45% 0px -50% 0px" }
  );
  $$("header.hero, section.section").forEach((s) => navIO.observe(s));
  navLinks.forEach((a) => a.addEventListener("click", () => setActive(a.getAttribute("href").slice(1))));

  /* =========================================================
     8. Pastel con velitas
     ========================================================= */
  const candles = $$(".candle");
  const cake = $(".cake");
  const wishMsg = $("#wishMsg");
  const relightBtn = $("#relightBtn");
  const blowBtn = $("#blowBtn");
  let celebrated = false;

  function blow(candle) {
    if (candle.classList.contains("out")) return;
    candle.classList.add("out");
    vibrate(20);
    if (candles.every((c) => c.classList.contains("out"))) celebrate();
  }

  function celebrate() {
    if (celebrated) return;
    celebrated = true;
    cake.classList.remove("celebrate");
    void cake.offsetWidth;
    cake.classList.add("celebrate");
    const [x, y] = centerOf(cake);
    FX.burst(x, y, 200);
    setTimeout(() => FX.rain(220), 300);
    setTimeout(() => FX.show(5, 420), 600);
    Music.chime();
    vibrate([60, 50, 60, 50, 120]);
    wishMsg.classList.add("show");
    blowBtn.classList.add("hidden");
    relightBtn.classList.remove("hidden");
    // En celular, desplazar suavemente para que se vea el mensaje
    setTimeout(() => {
      const r = wishMsg.getBoundingClientRect();
      const dock = isSmall() ? 90 : 0;
      if (r.bottom > innerHeight - dock) {
        window.scrollBy({ top: r.bottom - innerHeight + dock + 20, behavior: "smooth" });
      }
    }, 650);
  }

  candles.forEach((c) => {
    c.addEventListener("click", () => blow(c));
    c.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); blow(c); }
    });
  });

  blowBtn.addEventListener("click", () => {
    candles.filter((c) => !c.classList.contains("out")).forEach((c, i) => setTimeout(() => blow(c), i * 220));
  });

  relightBtn.addEventListener("click", () => {
    candles.forEach((c, i) => setTimeout(() => c.classList.remove("out"), i * 150));
    celebrated = false;
    wishMsg.classList.remove("show");
    relightBtn.classList.add("hidden");
    blowBtn.classList.remove("hidden");
  });

  /* =========================================================
     9. Final: fuegos artificiales
     ========================================================= */
  $("#fireworksBtn").addEventListener("click", () => {
    FX.show(isSmall() ? 9 : 12, 330);
    setTimeout(() => FX.rain(150), 900);
    Music.chime();
    vibrate([40, 80, 40, 80, 40]);
  });

  const finalIO = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting && document.body.classList.contains("opened")) {
        FX.show(isSmall() ? 4 : 6, 450);
        finalIO.disconnect();
      }
    },
    { threshold: 0.5 }
  );
  finalIO.observe($(".final-title"));

  /* =========================================================
     10. Murciélagos voladores
     ========================================================= */
  const batSVG =
    '<svg viewBox="0 0 100 50" aria-hidden="true">' +
    '<path class="wing wing-l" d="M50 25 C40 10, 25 8, 5 15 C12 18, 14 24, 12 30 C18 26, 24 28, 26 34 C30 28, 38 28, 42 32 C44 28, 47 27, 50 28 Z"/>' +
    '<path class="wing wing-r" d="M50 25 C60 10, 75 8, 95 15 C88 18, 86 24, 88 30 C82 26, 76 28, 74 34 C70 28, 62 28, 58 32 C56 28, 53 27, 50 28 Z"/>' +
    '<ellipse cx="50" cy="27" rx="5" ry="8"/>' +
    '<path d="M46 21 L47 14 L49 20 Z M54 21 L53 14 L51 20 Z"/>' +
    "</svg>";
  const batLayer = $("#batLayer");

  function spawnBat() {
    const b = document.createElement("div");
    const small = isSmall();
    b.className = "bat" + (Math.random() < 0.5 ? " rtl" : "");
    b.style.top = `${rand(6, 70)}vh`;
    b.style.setProperty("--s", `${small ? rand(32, 52) : rand(45, 85)}px`);
    b.style.setProperty("--dur", `${small ? rand(5, 8) : rand(7, 12)}s`);
    b.innerHTML = batSVG;
    b.addEventListener("animationend", (e) => { if (e.target === b) b.remove(); });
    batLayer.appendChild(b);
  }
  if (!reduceMotion) {
    (function batLoop() {
      if (document.body.classList.contains("opened") && !document.hidden) {
        spawnBat();
        if (!isSmall() && Math.random() < 0.35) setTimeout(spawnBat, 400);
      }
      setTimeout(batLoop, rand(5000, 10000));
    })();
  }

  /* =========================================================
     11. Brillitos: rastro del mouse y explosión al tocar
     ========================================================= */
  if (!reduceMotion) {
    const glyphs = ["♥", "✦", "✧", "★", "♥"];
    const colors = ["#ff3fa4", "#ff8cc8", "#c77dff", "#a6ff00", "#3ff4d4"];
    const spark = (x, y, cls = "") => {
      const s = document.createElement("span");
      s.className = "trail " + cls;
      s.textContent = pick(glyphs);
      s.style.left = x + "px";
      s.style.top = y + "px";
      s.style.setProperty("--c", pick(colors));
      s.style.setProperty("--fs", `${rand(10, 18)}px`);
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 900);
      return s;
    };

    let last = 0;
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      if (now - last < 45) return;
      last = now;
      spark(e.clientX, e.clientY);
    });

    // En celular: cada toque suelta una mini explosión de corazoncitos
    addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" || !document.body.classList.contains("opened")) return;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + rand(-0.3, 0.3);
        const dist = rand(26, 46);
        const s = spark(e.clientX, e.clientY, "tap");
        s.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
        s.style.setProperty("--dy", `${Math.sin(ang) * dist}px`);
      }
    }, { passive: true });
  }

  /* =========================================================
     12. Easter egg: toca la calaverita 5 veces
     ========================================================= */
  const skull = $("#heroSkull");
  const modal = $("#secretModal");
  let clicks = 0;
  skull.addEventListener("click", () => {
    clicks++;
    skull.classList.remove("pop");
    void skull.offsetWidth;
    skull.classList.add("pop");
    vibrate(15);
    const [x, y] = centerOf(skull);
    FX.burst(x, y, 25 + clicks * 10);
    if (clicks >= 5) {
      clicks = 0;
      Music.chime();
      vibrate([50, 40, 50]);
      modal.classList.add("show");
      if (!isTouch) $("#closeModal").focus();
    }
  });
  const closeModal = () => modal.classList.remove("show");
  $("#closeModal").addEventListener("click", () => { closeModal(); FX.rain(120); });
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
})();
