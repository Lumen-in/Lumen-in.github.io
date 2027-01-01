(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };

  /* one soft white dot, drawn once and reused: far cheaper than shadowBlur */
  const dot = document.createElement("canvas");
  dot.width = dot.height = 32;
  {
    const g = dot.getContext("2d");
    const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(.18, "rgba(255,250,240,.95)");
    r.addColorStop(.45, "rgba(255,190,200,.25)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 32, 32);
  }

  function fit(canvas) {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = innerWidth * d;
    canvas.height = innerHeight * d;
    const c = canvas.getContext("2d");
    c.setTransform(d, 0, 0, d, 0, 0);
    return c;
  }

  /* ================= opening animation ================= */
  const splash = $("#splash");
  const logo = $("#splashLogo");
  let splashRun = 0;

  // Points that spell "67" and the dot between them, read from a hidden canvas.
  function digitPoints() {
    const w = 600, h = 300;
    const off = document.createElement("canvas");
    off.width = w; off.height = h;
    const c = off.getContext("2d");
    c.font = "900 250px Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#fff";
    c.fillText("6", 170, h / 2);
    c.fillText("7", 430, h / 2);
    const data = c.getImageData(0, 0, w, h).data;
    const pts = [];
    for (let y = 0; y < h; y += 11)
      for (let x = 0; x < w; x += 11)
        if (data[(y * w + x) * 4 + 3] > 128) pts.push({ x: x - w / 2, y: y - h / 2 });
    return pts;
  }

  function endSplash() {
    splashRun++;
    splash.classList.add("done");
    document.body.classList.remove("locked");
    document.body.classList.add("ready");
  }

  function playSplash() {
    if (calm) return endSplash();
    const run = ++splashRun;
    splash.classList.remove("done");
    document.body.classList.add("locked");
    const canvas = $("#splashCanvas");
    const c = fit(canvas);
    const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
    const scale = Math.min(1, W / 640);
    const targets = digitPoints();
    const dotStart = targets.length;
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, r = 3.4 * Math.sqrt(i);
      targets.push({ x: Math.cos(a) * r, y: 92 + Math.sin(a) * r });
    }
    const flies = targets.map((t, i) => ({
      t, dot: i >= dotStart,
      a: rand(0, Math.PI * 2),
      r: rand(.82, 1.12),
      off: { x: rand(-150, 150), y: rand(-110, 110) },
      size: rand(9, 17),
      phase: rand(0, 6.28),
      out: { x: rand(-1, 1) * W, y: rand(-1, 1) * H }
    }));
    let start;
    (function frame(now) {
      if (run !== splashRun) return;
      start ??= now;
      const s = (now - start) / 1000;
      if (s > 6) return endSplash();
      c.clearRect(0, 0, W, H);

      // the icon slides in, rests, then fades
      const slide = 1 - Math.pow(1 - clamp(s / .9), 4);
      const logoX = (1 - slide) * -(cx + 200);
      const gone = smooth((s - 1.7) / .55);
      logo.style.opacity = slide * (1 - gone);
      logo.style.transform = `translateX(${logoX}px) scale(${1 + gone * .35}) rotate(${(1 - slide) * -25}deg)`;

      c.globalCompositeOperation = "lighter";
      const radius = Math.min(190, W * .36);
      for (const f of flies) {
        // beside the icon
        let x = cx + logoX + f.off.x + Math.sin(s * 3 + f.phase) * 14;
        let y = cy + f.off.y + Math.cos(s * 2.6 + f.phase) * 14;
        // round and round
        const orbit = smooth((s - 1.55) / .8);
        const ang = f.a + s * 2.7;
        x += (cx + Math.cos(ang) * radius * f.r - x) * orbit;
        y += (cy + Math.sin(ang) * radius * f.r - y) * orbit;
        // into "67", and the dot a moment later
        const form = smooth((s - (f.dot ? 4.15 : 3.15)) / .85);
        const tx = f.dot ? f.t.x : f.t.x * 1.04;
        x += (cx + tx * scale - x) * form;
        y += (cy + f.t.y * scale - y) * form;
        // scatter into the page
        const away = smooth((s - 5.35) / .65);
        x += f.out.x * away;
        y += f.out.y * away;
        const size = f.size * (.85 + .15 * Math.sin(s * 7 + f.phase)) * (f.dot && form > .5 ? 1.2 : 1);
        c.globalAlpha = clamp(s / .4) * (1 - away);
        c.drawImage(dot, x - size / 2, y - size / 2, size, size);
      }
      c.globalAlpha = 1;
      requestAnimationFrame(frame);
    })(performance.now());
  }

  splash.addEventListener("click", endSplash);
  addEventListener("keydown", () => { if (!splash.classList.contains("done")) endSplash(); });
  $("#replay").addEventListener("click", playSplash);
  playSplash();

  /* ================= drifting fireflies ================= */
  const fliesCanvas = $("#flies");
  let ctx = fit(fliesCanvas);
  addEventListener("resize", () => { ctx = fit(fliesCanvas); });
  const swarm = Array.from({ length: innerWidth < 700 ? 30 : 65 }, () => ({
    x: Math.random(), y: Math.random(),
    vx: rand(-.012, .012), vy: rand(-.022, -.004),
    size: rand(5, 15), phase: rand(0, 6.28)
  }));
  const mouse = { x: -999, y: -999 };
  let last = performance.now();
  function drift(now) {
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (splash.classList.contains("done")) {
      const s = now / 1000;
      for (const f of swarm) {
        f.x = (f.x + f.vx * dt + 1) % 1;
        f.y = (f.y + f.vy * dt + 1) % 1;
        let x = f.x * innerWidth + Math.sin(s + f.phase) * 22;
        let y = f.y * innerHeight + Math.cos(s * .8 + f.phase) * 18;
        const dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 120 && d > 0) { x += dx / d * (120 - d) * .45; y += dy / d * (120 - d) * .45; }
        ctx.globalAlpha = .25 + .6 * Math.abs(Math.sin(s * 1.3 + f.phase));
        ctx.drawImage(dot, x - f.size / 2, y - f.size / 2, f.size, f.size);
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(drift);
  }
  if (!calm) requestAnimationFrame(drift);

  /* ================= pointer effects ================= */
  const glow = $("#cursorGlow");
  addEventListener("pointermove", (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (fine) glow.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
  }, { passive: true });

  if (fine && !calm) {
    $$(".tilt").forEach((el) => {
      const k = el.classList.contains("soft") ? 4 : 12;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * k + "deg");
        el.style.setProperty("--rx", -((e.clientY - r.top) / r.height - .5) * k + "deg");
      });
      el.addEventListener("pointerleave", () => { el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); });
    });
    $$(".magnetic").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .35}px)`;
      });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".btn");
    if (!b) return;
    const r = b.getBoundingClientRect(), s = document.createElement("span");
    s.className = "ripple";
    s.style.left = e.clientX - r.left + "px";
    s.style.top = e.clientY - r.top + "px";
    b.appendChild(s);
    setTimeout(() => s.remove(), 700);
  });

  /* ================= feature cards ================= */
  const features = [
    ["look","🌈","Living gradients","Colours taken from the song's cover that keep flowing."],
    ["look","💧","Liquid glass","Glass panes with a light travelling round the rim."],
    ["look","✨","Fireflies","White fireflies drifting through lyrics and Settings."],
    ["look","🌗","Dark, light or system","Pick a theme mode or follow your computer."],
    ["look","🎨","Theme gallery","Install themes and keep them updated."],
    ["look","🚀","Icon rush","The app icon flies at you when Settings opens."],
    ["look","🖼️","Animated covers","Some album covers move in Now playing."],
    ["lyrics","🎤","Synced lyrics","Line and word timing, with the sung line lit up."],
    ["lyrics","🈯","Translation","Read lyrics in your own language."],
    ["lyrics","🔤","Romanization","Japanese, Korean, Chinese, Cyrillic and more in Latin letters."],
    ["lyrics","📄","Search or import","Find other lyrics or load your own file."],
    ["lyrics","🎙️","Sing mode","Turn the singer down and sing along. Runs on your computer."],
    ["sound","🎚️","Equalizer","Presets and bands from deep bass to treble."],
    ["sound","🏛️","Reverb and bass","Room, hall or big hall, plus extra low end."],
    ["sound","⏩","Speed and pitch","Faster or slower, with or without changing key."],
    ["sound","📊","Volume normalization","Songs play at a matching level."],
    ["sound","🎧","Headphone crossfeed","Easier listening for hard-panned songs."],
    ["sound","💎","High quality audio","256 kbps for YouTube Premium accounts."],
    ["play","🔀","Crossfade","Linear, smooth or bass swap."],
    ["play","♾️","Gapless and autoplay","No pauses, and similar songs when the queue ends."],
    ["play","🌙","Sleep timer","Fall asleep without playing all night."],
    ["play","✂️","Skip silence","Move on when a song has a long quiet ending."],
    ["play","🎬","Music videos","Video up to 1080p with ambient light."],
    ["play","⏭️","SponsorBlock","Skip talking and sponsor breaks in videos."],
    ["play","🪟","Mini player","A small strip that stays on top. Ctrl+M."],
    ["social","👯","Jam","Share a code and listen together at the same moment."],
    ["social","📱","Lumen Link","An encrypted local link with Lumen on your phone."],
    ["social","🎮","Discord presence","Show friends what you are playing."],
    ["social","📈","Scrobbling","Last.fm and ListenBrainz."],
    ["social","📺","Cast","Send music to Chromecast or AirPlay devices."],
    ["social","💬","Comments","Read and reply beside the song."],
    ["library","⬇️","Offline downloads","Keep songs and play them without internet."],
    ["library","🔁","Playlist transfer","Bring playlists in, export to CSV or JSON."],
    ["library","🏆","Recap","Your listening story, built from history on your computer."],
    ["library","🔎","Recognise songs","Find out what is playing around you."],
    ["library","🎙","Podcasts","Shows and episodes with their own speed."]
  ];
  const grid = $("#grid");
  grid.innerHTML = features.map(([cat, icon, name, text], i) =>
    `<article class="feature glass spot reveal" data-cat="${cat}" style="--d:${(i % 4) * .08}s"><span class="icon">${icon}</span><h3>${name}</h3><p>${text}</p></article>`
  ).join("");
  $$(".filters button").forEach((b) => b.addEventListener("click", () => {
    $$(".filters button").forEach((x) => x.classList.toggle("on", x === b));
    $$(".feature").forEach((card) => {
      const show = b.dataset.f === "all" || card.dataset.cat === b.dataset.f;
      card.classList.remove("pop", "reveal");
      card.classList.toggle("hidden", !show);
      if (show) { void card.offsetWidth; card.classList.add("pop"); }
    });
  }));
  $$(".spot").forEach((el) => el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", e.clientX - r.left + "px");
    el.style.setProperty("--my", e.clientY - r.top + "px");
  }));

  /* ================= reveal and counters ================= */
  function count(el) {
    const end = +el.dataset.count, dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || "";
    let start;
    requestAnimationFrame(function step(now) {
      start ??= now;
      const p = clamp((now - start) / 1600);
      el.textContent = (end * (1 - Math.pow(1 - p, 3))).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    });
  }
  const seen = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add("in");
    $$("[data-count]", en.target).forEach(count);
    seen.unobserve(en.target);
  }), { threshold: .12 });
  $$(".reveal").forEach((el) => seen.observe(el));

  /* ================= hero text and bars ================= */
  const title = $("[data-split]");
  title.setAttribute("aria-label", title.textContent);
  title.innerHTML = [...title.textContent].map((ch, i) => `<span style="--i:${i}" aria-hidden="true">${ch}</span>`).join("");
  $("#heroEq").innerHTML = Array.from({ length: 22 }, () =>
    `<i style="animation-duration:${rand(.45, 1.1).toFixed(2)}s;animation-delay:-${rand(0, 1).toFixed(2)}s"></i>`).join("");

  const phrases = ["Music that glows.", "Lyrics that float.", "Colours that move.", "Listen together."];
  const typed = $("#typed");
  let p = 0, n = 0, deleting = false;
  (function type() {
    n += deleting ? -1 : 1;
    typed.textContent = phrases[p].slice(0, n);
    let wait = deleting ? 35 : 70;
    if (!deleting && n === phrases[p].length) { deleting = true; wait = 1700; }
    else if (deleting && n === 0) { deleting = false; p = (p + 1) % phrases.length; wait = 300; }
    setTimeout(type, wait);
  })();

  /* ================= lyrics demo ================= */
  const stage = $("#stage"), list = $("#lyricList"), lines = $$("li", list), seek = $("#seekFill");
  lines.forEach((li) => {
    li.innerHTML = li.textContent.split(" ").map((w, i) => `<span style="--i:${i}">${w}</span>`).join(" ");
  });
  let line = 0, playing = true, visible = false, timer;
  function showLine(i) {
    line = (i + lines.length) % lines.length;
    lines.forEach((li, k) => {
      li.classList.toggle("on", k === line);
      li.classList.toggle("near", Math.abs(k - line) === 1);
    });
    const li = lines[line];
    list.style.transform = `translateY(${list.parentElement.clientHeight / 2 - li.offsetTop - li.offsetHeight / 2}px)`;
    seek.style.transform = `scaleX(${(line + 1) / lines.length})`;
  }
  function schedule() {
    clearInterval(timer);
    if (playing && visible) timer = setInterval(() => showLine(line + 1), 2600);
  }
  lines.forEach((li, i) => li.addEventListener("click", () => { showLine(i); schedule(); }));
  $("#prevLine").addEventListener("click", () => { showLine(line - 1); schedule(); });
  $("#nextLine").addEventListener("click", () => { showLine(line + 1); schedule(); });
  $("#playLine").addEventListener("click", (e) => {
    playing = !playing;
    e.currentTarget.textContent = playing ? "⏸" : "▶";
    e.currentTarget.setAttribute("aria-label", playing ? "Pause" : "Play");
    stage.classList.toggle("paused", !playing);
    schedule();
  });
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; schedule(); }).observe(stage);
  addEventListener("resize", () => showLine(line));
  showLine(0);
  $$(".swatches button").forEach((b) => b.addEventListener("click", () => {
    $$(".swatches button").forEach((x) => x.classList.toggle("on", x === b));
    b.dataset.colors.split(",").forEach((col, i) => stage.style.setProperty(`--c${i + 1}`, col));
  }));

  /* ================= app window ================= */
  const sel = $("#side .sel"), sideButtons = $$("#side button");
  const paneImg = $("#paneImg"), figure = paneImg.parentElement;
  function select(b) {
    sideButtons.forEach((x) => x.classList.toggle("on", x === b));
    sel.style.transform = `translateY(${b.offsetTop}px)`;
    sel.style.height = b.offsetHeight + "px";
  }
  sideButtons.forEach((b) => b.addEventListener("click", () => {
    select(b);
    $("#paneTitle").textContent = b.dataset.title;
    $("#paneText").textContent = b.dataset.text;
    figure.classList.remove("missing");
    paneImg.style.opacity = 0;
    paneImg.dataset.name = b.dataset.img;
    setTimeout(() => { paneImg.src = "assets/" + b.dataset.img; }, 200);
  }));
  paneImg.addEventListener("load", () => { paneImg.style.opacity = 1; });
  select(sideButtons[0]);
  addEventListener("resize", () => select($("#side button.on")));

  /* ================= missing pictures get a labelled placeholder ================= */
  function missing(img) {
    if (img.dataset.fallback) {
      const d = document.createElement("div");
      d.className = "initials";
      d.textContent = img.dataset.fallback;
      img.replaceWith(d);
    } else if (img.dataset.name) {
      img.parentElement.classList.add("missing");
      img.parentElement.dataset.missing = img.dataset.name;
    }
  }
  $$("img[data-name], img[data-fallback]").forEach((img) => {
    img.addEventListener("error", () => missing(img));
    if (img.complete && !img.naturalWidth) missing(img);
  });

  /* ================= equalizer ================= */
  const bands = $("#bands");
  bands.innerHTML = '<div class="band"><i></i></div>'.repeat(10);
  const setEq = (str) => str.split(",").forEach((v, i) => {
    const bar = bands.children[i].firstChild;
    bar.style.transitionDelay = i * 35 + "ms";
    bar.style.transform = `scaleY(${v / 100})`;
  });
  $$(".presets button").forEach((b) => b.addEventListener("click", () => {
    $$(".presets button").forEach((x) => x.classList.toggle("on", x === b));
    setEq(b.dataset.eq);
  }));

  /* ================= gallery lightbox ================= */
  const box = $("#lightbox");
  $$(".gallery figure, .phones figure").forEach((fig) => {
    fig.tabIndex = 0;
    const open = () => {
      if (fig.classList.contains("missing")) return;
      $("img", box).src = $("img", fig).src;
      $("img", box).alt = $("img", fig).alt;
      $("p", box).textContent = $("figcaption", fig).textContent;
      box.classList.add("open");
    };
    fig.addEventListener("click", open);
    fig.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); });
  });
  box.addEventListener("click", (e) => { if (e.target.tagName !== "IMG") box.classList.remove("open"); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") box.classList.remove("open"); });

  /* ================= nav, scroll ================= */
  const nav = $("#nav"), links = $("#links"), pill = $(".pill"), menu = $("#menuBtn");
  const bar = $("#progress"), top = $("#toTop"), fill = $("#lineFill"), timeline = $(".timeline");
  let active = null, lastY = 0, queued = false;
  function movePill(a) {
    pill.style.width = a ? a.offsetWidth + "px" : "0px";
    if (a) pill.style.transform = `translateX(${a.offsetLeft}px)`;
  }
  $$("a", links).forEach((a) => {
    a.addEventListener("pointerenter", () => movePill(a));
    a.addEventListener("click", () => { links.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); });
  });
  links.addEventListener("pointerleave", () => movePill(active));
  menu.addEventListener("click", () => {
    menu.setAttribute("aria-expanded", links.classList.toggle("open"));
  });
  function onScroll() {
    queued = false;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max ? y / max : 0})`;
    nav.classList.toggle("hide", y > lastY && y > 500 && !links.classList.contains("open"));
    lastY = y;
    top.classList.toggle("show", y > 700);
    const r = timeline.getBoundingClientRect();
    fill.style.transform = `scaleY(${clamp((innerHeight * .65 - r.top) / r.height)})`;
    let current = null;
    $$("a", links).forEach((a) => {
      const sec = $(a.getAttribute("href"));
      if (sec.getBoundingClientRect().top < innerHeight * .4) current = a;
    });
    if (current !== active) {
      active?.classList.remove("on");
      current?.classList.add("on");
      active = current;
      movePill(active);
    }
  }
  addEventListener("scroll", () => {
    if (!queued) { queued = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  top.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
  onScroll();

  // equalizer starts moving once it is on screen
  new IntersectionObserver(([en], o) => {
    if (en.isIntersecting) { setEq($(".presets .on").dataset.eq); o.disconnect(); }
  }).observe(bands);
})();
