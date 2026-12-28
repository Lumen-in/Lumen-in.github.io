(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // Mobile navigation
  const menuToggle = $('#menuToggle');
  const mainNav = $('#mainNav');
  menuToggle?.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  $$('#mainNav a').forEach(link => link.addEventListener('click', () => {
    mainNav.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  }));

  // Reveal sections as they enter the viewport.
  const revealItems = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach(item => observer.observe(item));
  } else revealItems.forEach(item => item.classList.add('visible'));

  // Reading progress line.
  const progress = $('#scrollProgress');
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const percent = max > 0 ? (window.scrollY / max) * 100 : 0;
    if (progress) progress.style.width = `${percent}%`;
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // Footer year.
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  // White fireflies: slow drift, individual blinking, soft multi-layer glow.
  const canvas = $('#fireflies');
  const ctx = canvas?.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0, height = 0, dpr = 1, particles = [], raf = 0;
  const rand = (min, max) => Math.random() * (max - min) + min;
  function resize() {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(58, Math.max(22, Math.floor(width / 24)));
    particles = Array.from({ length: count }, () => ({
      x: rand(0, width), y: rand(0, height),
      vx: rand(-.12, .12), vy: rand(-.16, .10),
      radius: rand(1, 2.1), phase: rand(0, Math.PI * 2),
      speed: rand(.35, 1.1), drift: rand(.2, .8)
    }));
  }
  function draw(time = 0) {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, width, height);
    const t = time * .001;
    for (const p of particles) {
      p.x += p.vx + Math.sin(t * p.drift + p.phase) * .12;
      p.y += p.vy + Math.cos(t * p.drift + p.phase) * .08;
      if (p.x < -12) p.x = width + 12;
      if (p.x > width + 12) p.x = -12;
      if (p.y < -12) p.y = height + 12;
      if (p.y > height + 12) p.y = -12;
      const blink = .22 + .55 * ((Math.sin(t * p.speed + p.phase) + 1) / 2);
      const r = p.radius;
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 8);
      glow.addColorStop(0, `rgba(255,255,255,${blink * .9})`);
      glow.addColorStop(.15, `rgba(255,245,247,${blink * .42})`);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${blink})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    }
    if (!reducedMotion) raf = requestAnimationFrame(draw);
  }
  if (ctx) {
    resize();
    if (reducedMotion) draw(0);
    else raf = requestAnimationFrame(draw);
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else if (!reducedMotion) raf = requestAnimationFrame(draw);
    });
  }

  // FAQ: keep the open state tidy on smaller screens.
  const faqItems = $$('details', $('.faq-list') || document);
  faqItems.forEach(item => item.addEventListener('toggle', () => {
    if (item.open && window.innerWidth < 700) {
      faqItems.forEach(other => { if (other !== item) other.open = false; });
    }
  }));

  // If the user has reduced motion enabled, keep the page calm.
  if (reducedMotion) document.documentElement.classList.add('reduced-motion');
})();
