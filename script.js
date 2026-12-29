/* Lumen website behaviour. Plain JavaScript, no libraries. */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;
  root.classList.add("js");

  /* ---------- logo stand-in when assets/lumen.webp is missing ---------- */
  $$(".logo img").forEach(img => {
    const miss = () => img.parentElement.classList.add("missing");
    if (img.complete && !img.naturalWidth) miss();
    else img.addEventListener("error", miss);
  });

  /* ---------- preloader ---------- */
  const pre = $("#preloader");
  const done = () => pre.classList.add("done");
  addEventListener("load", () => setTimeout(done, calm ? 0 : 1300));
  setTimeout(done, 3500); // never stay stuck on a slow picture

  /* ---------- fireflies: white, glowing, blinking, like in the app ---------- */
  const canvas = $("#fireflies");
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, flies = [];

  // One soft glow drawn once and stamped many times.
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const sg = sprite.getContext("2d");
  const grad = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.1, "rgba(255,255,255,.95)");
  grad.addColorStop(0.3, "rgba(255,255,255,.28)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  sg.fillStyle = grad;
  sg.fillRect(0, 0, 64, 64);

  const newFly = (x = Math.random() * w, y = Math.random() * h) => ({
    x, y,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.3,
    size: 9 + Math.random() * 22,
    phase: Math.random() * 6.28,
    pace: 0.6 + Math.random() * 1.8,
    life: Infinity
  });

  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * d; canvas.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const count = Math.min(75, Math.round(w / 20));
    flies = Array.from({ length: count }, () => newFly());
  }

  function fly(now) {
    const t = now / 1000;
    ctx.clearRect(0, 0, w, h);
    flies = flies.filter(f => f.life > 0);
    for (const f of flies) {
      f.x += f.vx + Math.sin(t * 0.7 + f.phase) * 0.28;
      f.y += f.vy + Math.cos(t * 0.9 + f.phase) * 0.24;
      if (f.life !== Infinity) f.life -= 0.012;
      if (f.x < -30) f.x = w + 30; else if (f.x > w + 30) f.x = -30;
      if (f.y < -30) f.y = h + 30; else if (f.y > h + 30) f.y = -30;
      const blink = 0.55 + 0.45 * Math.sin(t * f.pace + f.phase);
      ctx.globalAlpha = Math.max(0, (0.2 + 0.75 * blink) * Math.min(1, f.life));
      ctx.drawImage(sprite, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
    }
    requestAnimationFrame(fly);
  }

  if (!calm) {
    size();
    addEventListener("resize", size);
    requestAnimationFrame(fly);
    // A little burst wherever the page is clicked.
    addEventListener("pointerdown", e => {
      for (let i = 0; i < 9 && flies.length < 140; i++) {
        const f = newFly(e.clientX, e.clientY);
        f.vx *= 7; f.vy *= 7; f.life = 1.4;
        flies.push(f);
      }
    });
  }

  /* ---------- reveal on scroll, staggered ---------- */
  const reveal = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach((e, i) => {
      e.target.style.transitionDelay = `${Math.min(i, 6) * 80}ms`;
      e.target.classList.add("in");
      reveal.unobserve(e.target);
      setTimeout(() => (e.target.style.transitionDelay = ""), 1500);
    });
  }, { threshold: 0.08 });
  $$(".reveal").forEach(el => reveal.observe(el));

  /* ---------- counters ---------- */
  const counter = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      counter.unobserve(e.target);
      const el = e.target;
      const end = Number(el.dataset.count);
      const suffix = el.dataset.suffix || "";
      const start = performance.now();
      const step = now => {
        const k = calm ? 1 : Math.min(1, (now - start) / 1600);
        el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suffix;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }, { threshold: 0.5 });
  $$("[data-count]").forEach(el => counter.observe(el));

  /* ---------- scroll: progress, bars, dock, timeline, parallax ---------- */
  const bar = $(".progress span");
  const top_ = $(".topbar");
  const dock = $(".dock");
  const pill = $(".dock-pill");
  const dockLinks = $$(".dock a");
  const targets = dockLinks.map(a => $(a.getAttribute("href")));
  const timeline = $(".timeline");
  const layers = $$("[data-depth]");
  let lastY = scrollY, queued = false;

  function onScroll() {
    queued = false;
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    const menuOpen = $("#toplinks").classList.contains("open");
    top_.classList.toggle("hide", y > lastY && y > 600 && !menuOpen);
    lastY = y;

    dock.classList.toggle("show", y > innerHeight * 0.7);
    let current = 0;
    targets.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.45) current = i; });
    dockLinks.forEach((a, i) => a.classList.toggle("on", i === current));
    pill.style.transform = `translateY(${dockLinks[current].offsetTop}px)`;

    const r = timeline.getBoundingClientRect();
    timeline.style.setProperty("--fill", Math.max(0, Math.min(1, (innerHeight * 0.65 - r.top) / r.height)));

    if (!calm) layers.forEach(el => { el.style.translate = `0 ${y * Number(el.dataset.depth)}px`; });
  }
  addEventListener("scroll", () => {
    if (!queued) { queued = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---------- mobile menu ---------- */
  const menu = $(".menu-btn"), links = $("#toplinks");
  const setMenu = open => {
    links.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
  };
  menu.addEventListener("click", () => setMenu(!links.classList.contains("open")));
  links.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });

  /* ---------- pointer effects ---------- */
  if (finePointer && !calm) {
    const glow = $(".cursor-glow");
    addEventListener("pointermove", e => {
      glow.style.opacity = "1";
      glow.style.translate = `${e.clientX}px ${e.clientY}px`;
    }, { passive: true });

    $$(".card").forEach(c => c.addEventListener("pointermove", e => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", `${e.clientX - r.left}px`);
      c.style.setProperty("--my", `${e.clientY - r.top}px`);
    }));

    $$(".tilt").forEach(el => {
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", `${x * 7}deg`);
        el.style.setProperty("--rx", `${-y * 6}deg`);
      });
      el.addEventListener("pointerleave", () => {
        el.style.removeProperty("--rx");
        el.style.removeProperty("--ry");
      });
    });

    $$(".magnetic").forEach(b => {
      b.addEventListener("pointermove", e => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.35}px`;
      });
      b.addEventListener("pointerleave", () => (b.style.translate = ""));
    });
  }

  /* ---------- typing tagline ---------- */
  const typer = $(".typer");
  if (!calm) {
    const words = typer.dataset.words.split("|");
    let word = 0, len = words[0].length, erasing = true;
    const type = () => {
      len += erasing ? -1 : 1;
      typer.textContent = words[word].slice(0, len);
      let wait = erasing ? 35 : 75;
      if (erasing && len === 0) { erasing = false; word = (word + 1) % words.length; }
      else if (!erasing && len === words[word].length) { erasing = true; wait = 2000; }
      setTimeout(type, wait);
    };
    setTimeout(type, 3200);
  }

  /* ---------- song colour demo ---------- */
  const songs = $$(".songs button");
  songs.forEach(b => b.addEventListener("click", () => {
    songs.forEach(o => {
      o.classList.toggle("on", o === b);
      o.setAttribute("aria-pressed", String(o === b));
    });
    root.style.setProperty("--a", b.dataset.a);
    root.style.setProperty("--b", b.dataset.b);
    $("#demoTitle").textContent = b.dataset.name;
  }));

  /* ---------- karaoke demo ---------- */
  const lines = $$(".karaoke p").map(p => {
    const words = p.textContent.split(" ");
    p.textContent = "";
    return { p, spans: words.map(word => {
      const s = document.createElement("span");
      s.textContent = word + " ";
      p.appendChild(s);
      return s;
    }) };
  });
  let line = 0, wordAt = 0;
  function sing() {
    const l = lines[line];
    if (wordAt === 0) {
      lines.forEach(o => {
        o.p.classList.remove("now");
        o.spans.forEach(s => s.classList.remove("sung"));
      });
      l.p.classList.add("now");
    }
    if (wordAt < l.spans.length) {
      l.spans[wordAt++].classList.add("sung");
      setTimeout(sing, 420);
    } else {
      line = (line + 1) % lines.length;
      wordAt = 0;
      setTimeout(sing, 700);
    }
  }
  sing();

  /* ---------- sing-mode wave ---------- */
  const wave = $(".wave");
  for (let i = 0; i < 48; i++) {
    const s = document.createElement("i");
    s.style.animationDelay = `${-Math.abs(i - 24) * 0.09}s`;
    wave.appendChild(s);
  }

  /* ---------- equalizer toy ---------- */
  const bands = ["31", "62", "125", "250", "500", "1k", "2k", "4k", "8k", "16k"];
  const box = $("#sliders");
  const inputs = bands.map(name => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "range"; input.min = -10; input.max = 10; input.step = 0.1; input.value = 0;
    input.setAttribute("aria-label", `${name} hertz`);
    label.append(input, document.createTextNode(name));
    box.appendChild(label);
    input.addEventListener("input", () => { cancelAnimationFrame(easing); markPreset(); drawCurve(); });
    return input;
  });
  const curve = $("#eqCurve");
  const cc = curve.getContext("2d");
  const presets = $$(".presets button");
  let easing = 0;
  const markPreset = on => presets.forEach(p => p.classList.toggle("on", p === on));

  function drawCurve() {
    const d = Math.min(devicePixelRatio || 1, 2);
    const cw = curve.clientWidth, ch = curve.clientHeight;
    curve.width = cw * d; curve.height = ch * d;
    cc.setTransform(d, 0, 0, d, 0, 0);
    const accent = getComputedStyle(root).getPropertyValue("--a").trim() || "#ff2443";
    const pts = inputs.map((inp, i) => [(i + 0.5) * cw / 10, ch / 2 - (inp.value / 10) * (ch / 2 - 14)]);
    cc.strokeStyle = "rgba(255,255,255,.18)";
    cc.beginPath(); cc.moveTo(0, ch / 2); cc.lineTo(cw, ch / 2); cc.stroke();
    cc.beginPath();
    cc.moveTo(0, pts[0][1]);
    cc.lineTo(...pts[0]);
    for (let i = 0; i < pts.length - 1; i++) {
      const mid = (pts[i][0] + pts[i + 1][0]) / 2;
      cc.bezierCurveTo(mid, pts[i][1], mid, pts[i + 1][1], ...pts[i + 1]);
    }
    cc.lineTo(cw, pts[9][1]);
    cc.lineWidth = 4; cc.strokeStyle = "#fff"; cc.shadowColor = accent; cc.shadowBlur = 18;
    cc.stroke();
    cc.shadowBlur = 0;
    cc.lineTo(cw, ch); cc.lineTo(0, ch); cc.closePath();
    cc.globalAlpha = 0.25; cc.fillStyle = accent; cc.fill(); cc.globalAlpha = 1;
    cc.fillStyle = "#fff";
    for (const [x, y] of pts) { cc.beginPath(); cc.arc(x, y, 4, 0, 7); cc.fill(); }
  }

  presets.forEach(p => p.addEventListener("click", () => {
    cancelAnimationFrame(easing);
    markPreset(p);
    const to = p.dataset.eq.split(",").map(Number);
    const from = inputs.map(i => Number(i.value));
    const start = performance.now();
    const step = now => {
      const k = calm ? 1 : Math.max(0, Math.min(1, (now - start) / 600));
      const e = k * k * (3 - 2 * k);
      inputs.forEach((inp, i) => (inp.value = from[i] + (to[i] - from[i]) * e));
      drawCurve();
      if (k < 1) easing = requestAnimationFrame(step);
    };
    easing = requestAnimationFrame(step);
  }));
  addEventListener("resize", drawCurve);
  drawCurve();

  /* ---------- the Settings icon rush ---------- */
  const rush = $("#rush");
  let rushTimer = 0;
  $("#rushBtn").addEventListener("click", () => {
    clearTimeout(rushTimer);
    rush.classList.remove("go");
    void rush.offsetWidth; // start the animation over
    rush.classList.add("go");
    rushTimer = setTimeout(() => rush.classList.remove("go"), 1200);
  });

  /* ---------- screenshot viewer ---------- */
  const box_ = $("#lightbox");
  const big = $("img", box_);
  const pics = $$(".pic");
  let shown = 0, opener = null;
  const show = i => {
    shown = (i + pics.length) % pics.length;
    const img = $("img", pics[shown]);
    big.src = img.src; big.alt = img.alt;
  };
  const close = () => {
    box_.hidden = true;
    document.body.style.overflow = "";
    opener?.focus();
  };
  pics.forEach((p, i) => p.addEventListener("click", () => {
    opener = p; show(i);
    box_.hidden = false;
    document.body.style.overflow = "hidden";
    $(".lb-close").focus();
  }));
  $(".lb-close").addEventListener("click", close);
  $(".prev", box_).addEventListener("click", () => show(shown - 1));
  $(".next", box_).addEventListener("click", () => show(shown + 1));
  box_.addEventListener("click", e => { if (e.target === box_) close(); });

  /* ---------- keys ---------- */
  const cards = new Map($$(".keycard").map(c => [c.dataset.key, c]));
  addEventListener("keydown", e => {
    if (!box_.hidden) {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(shown - 1);
      else if (e.key === "ArrowRight") show(shown + 1);
      else if (e.key === "Tab") {
        const buttons = $$("button", box_);
        const next = (buttons.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
        buttons[next].focus();
        e.preventDefault();
      }
      return;
    }
    if (e.target.matches("input")) return;
    // Browser shortcuts such as Ctrl+F stay the browser's; the card only lights up.
    let k = e.key.toLowerCase();
    if (k === " ") k = "space";
    else if (k === "arrowleft" || k === "arrowright") k = "arrows";
    else if (/^\d$/.test(k)) k = "digits";
    if (e.ctrlKey || e.metaKey) k = `ctrl+${k}`;
    const card = cards.get(k);
    if (!card) return;
    card.classList.add("hit");
    setTimeout(() => card.classList.remove("hit"), 450);
  });

  /* ---------- feature search ---------- */
  const chips = $$("#chips li");
  $("#filter").addEventListener("input", e => {
    const q = e.target.value.trim().toLowerCase();
    let any = false;
    for (const c of chips) {
      c.hidden = !c.textContent.toLowerCase().includes(q);
      any ||= !c.hidden;
    }
    $("#none").hidden = any;
  });
})();
