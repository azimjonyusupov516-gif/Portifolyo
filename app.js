// Apps Script "Web app URL" ni shu yerga qo'ying (Deploy -> Web app dan olingan)
const API_URL = "https://script.google.com/macros/s/AKfycbwXJsTUDO9VkD9xSQ8iVMO17bQiP8tTTYIKZ6Hq_qE0ytMhBadGRQYOPUcOoafHUMXPUQ/exec";

const CACHE_KEY = "portfolioProjects";

// Sheets'dan kelgan matnni HTML ichiga xavfsiz qo'yish uchun
function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

async function fetchProjects() {
  const res = await fetch(API_URL);
  const data = await res.json();
  if (!data.ok) throw new Error("API xatosi");
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(data.projects)); } catch {}
  return data.projects;
}

function getCachedProjects() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY)) || []; } catch { return []; }
}

function renderShot(project) {
  if (project.image) {
    return `
      <div class="shot has-img">
        <img src="${esc(project.image)}" alt="${esc(project.title)} loyihasi ko'rinishi" loading="lazy">
      </div>
    `;
  }

  const [color1 = "#1e293b", color2 = "#38bdf8"] = project.colors || [];
  return `
    <div class="shot" style="--c1:${esc(color1)};--c2:${esc(color2)}">
      <span>${esc(project.title)}</span>
      <i style="top:96px;width:42%"></i>
      <i style="top:116px;width:64%"></i>
      <i style="top:136px;width:30%"></i>
    </div>
  `;
}

// Havola bo'lmasa tugma o'chirilgan (disabled) holatda ko'rinadi
function renderActionButton(url, label, isPrimary) {
  const classes = `btn small${isPrimary ? " primary" : ""}`;

  if (!url) {
    return `<span class="${classes} off" aria-disabled="true">${label}</span>`;
  }

  return `<a class="${classes}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

function paintProjects(projects) {
  const list = document.getElementById("projectList");
  if (!list) return;
  list.innerHTML = "";

  if (!projects.length) {
    list.innerHTML = `<p>Loyihalar tez orada qo'shiladi.</p>`;
    return;
  }

  const fragment = document.createDocumentFragment();

  projects.forEach((project) => {
    const card = document.createElement("article");
    card.className = "project reveal";

    const chips = (project.stack || [])
      .map((tech) => `<span class="chip">${esc(tech)}</span>`)
      .join("");

    card.innerHTML = `
      ${renderShot(project)}
      <div class="body">
        <h3>${esc(project.title)}</h3>
        <p>${esc(project.description)}</p>
        <div class="chips">${chips}</div>
        <div class="links">
          ${renderActionButton(project.liveUrl, "Saytni ko'rish", true)}
          ${renderActionButton(project.repoUrl, "GitHub", false)}
        </div>
      </div>
    `;

    fragment.appendChild(card);
  });

  list.appendChild(fragment);
  observeReveal(); // yangi kartochkalarni ham kuzatadi
}

async function renderProjects() {
  const cached = getCachedProjects();
  if (cached.length) paintProjects(cached); // avval kesh, keyin yangisi

  try {
    paintProjects(await fetchProjects());
  } catch (err) {
    console.error("Loyihalarni yuklab bo'lmadi:", err);
    if (!cached.length) paintProjects([]);
  }
}

function initFooterYear() {
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

function initHeaderScroll() {
  const header = document.getElementById("top");
  if (!header) return;

  const updateHeader = () => {
    header.classList.toggle("scrolled", window.scrollY > 24);
  };

  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();
}

function initMobileMenu() {
  const header = document.getElementById("top");
  const burger = document.getElementById("burger");
  if (!header || !burger) return;

  const setMenuOpen = (isOpen) => {
    header.classList.toggle("menu-open", isOpen);
    burger.setAttribute("aria-expanded", String(isOpen));
    document.body.style.overflow = isOpen ? "hidden" : "";
  };

  burger.addEventListener("click", () => {
    const isOpen = !header.classList.contains("menu-open");
    setMenuOpen(isOpen);
  });

  document.querySelectorAll("#nav a").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });
}

// Bitta umumiy observer: statik va keyin qo'shilgan .reveal elementlar uchun
let revealObserver;
function observeReveal() {
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.15 }
    );
  }
  document.querySelectorAll(".reveal:not(.in)").forEach((el) => revealObserver.observe(el));
}

function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "");
    const email = String(data.get("email") || "");
    const details = String(data.get("details") || "");

    const subject = encodeURIComponent(`Loyiha bo'yicha murojaat: ${name}`);
    const body = encodeURIComponent(`${details}\n\nKimdan: ${name} (${email})`);

    window.location.href = `mailto:your@email.com?subject=${subject}&body=${body}`;
  });
}

function initParticles() {
  const canvas = document.getElementById("particles");
  if (!canvas) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;

  const resize = () => {
    width = canvas.width = canvas.offsetWidth;
    height = canvas.height = canvas.offsetHeight;
  };

  resize();
  window.addEventListener("resize", resize);

  const particles = Array.from({ length: 45 }, () => ({
    x: Math.random(),
    y: Math.random(),
    radius: Math.random() * 1.6 + 0.4,
    speed: Math.random() * 0.0004 + 0.0001
  }));

  const draw = () => {
    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
      p.y -= p.speed;
      if (p.y < 0) p.y = 1;

      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(125, 170, 255, 0.55)";
      ctx.fill();
    }

    requestAnimationFrame(draw);
  };

  requestAnimationFrame(draw);
}

renderProjects();
initFooterYear();
initHeaderScroll();
initMobileMenu();
observeReveal();
initContactForm();
initParticles();