
// ================================================
// LUMEN OFFICIAL WEBSITE
// INTERACTIONS AND ANIMATIONS
// ================================================

// 1. SCROLL REVEAL ANIMATIONS

const revealElements = document.querySelectorAll(".reveal");

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, {
  threshold: 0.12,
  rootMargin: "0px 0px -35px 0px"
});

revealElements.forEach((element) => {
  revealObserver.observe(element);
});


// 2. NAVBAR SCROLL EFFECT

const navbar = document.getElementById("navbar");

function updateNavbar() {
  navbar.classList.toggle("scrolled", window.scrollY > 30);
}

window.addEventListener("scroll", updateNavbar, {
  passive: true
});

updateNavbar();


// 3. MOBILE NAVIGATION

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");

  menuToggle.setAttribute(
    "aria-label",
    isOpen ? "Close menu" : "Open menu"
  );
});

document.querySelectorAll(".nav-links a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-label", "Open menu");
  });
});


// 4. MOUSE-FOLLOWING RED ATMOSPHERE

const cursorGlow = document.getElementById("cursorGlow");

if (window.matchMedia("(pointer: fine)").matches) {
  window.addEventListener("pointermove", (event) => {
    cursorGlow.style.left = `${event.clientX - 150}px`;
    cursorGlow.style.top = `${event.clientY - 150}px`;
  }, {
    passive: true
  });
}


// 5. SUBTLE FEATURE CARD TILT

const featureCards = document.querySelectorAll(".feature-card");

const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (canHover && !reducedMotion) {
  featureCards.forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();

      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;

      const rotateX = (0.5 - y) * 4;
      const rotateY = (x - 0.5) * 4;

      card.style.transform =
        `translateY(-8px) perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
    });
  });
}


// 6. FOOTER YEAR

const yearElement = document.getElementById("year");

if (yearElement) {
  yearElement.textContent = new Date().getFullYear();
}


// 7. CLOSE MOBILE MENU WHEN CLICKING OUTSIDE

document.addEventListener("click", (event) => {
  if (
    navLinks.classList.contains("open") &&
    !navLinks.contains(event.target) &&
    !menuToggle.contains(event.target)
  ) {
    navLinks.classList.remove("open");
    menuToggle.setAttribute("aria-label", "Open menu");
  }
});


// 8. SMOOTH ANCHOR NAVIGATION

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const targetId = link.getAttribute("href");

    if (targetId === "#") return;

    const target = document.querySelector(targetId);

    if (target) {
      event.preventDefault();

      target.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start"
      });
    }
  });
});


// 9. LUMEN IS READY

console.log(
  "%c✦ LUMEN",
  "font-size:28px;font-weight:bold;color:#ed1837;"
);

console.log(
  "%cLet the music illuminate your world.",
  "font-size:13px;color:#ff7587;"
);
