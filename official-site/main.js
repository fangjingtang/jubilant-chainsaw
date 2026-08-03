const header = document.querySelector('.site-header');
const menuButton = document.querySelector('.menu-button');
const mobileNav = document.querySelector('.mobile-nav');
const copyButtons = document.querySelectorAll('[data-copy-app]');
const toast = document.querySelector('.toast');
const viewport = document.querySelector('.slide-viewport');
const panels = [...document.querySelectorAll('.slide-track > section')];
const dots = document.querySelector('.slide-dots');
let toastTimer;

async function loadOfficialContent() {
  try {
    const response = await fetch('/api/official-site/content');
    if (!response.ok) return;
    const payload = await response.json();
    const content = Object.fromEntries((payload.data || []).map((item) => [item.content_key, item.content]));
    if (content['hero.eyebrow']) document.querySelector('#hero-eyebrow').textContent = content['hero.eyebrow'];
    if (content['hero.title']) document.querySelector('#hero-title').textContent = content['hero.title'];
    if (content['hero.summary']) document.querySelector('#hero-summary').textContent = content['hero.summary'];
  } catch {
    // The static copy remains available when the API is temporarily offline.
  }
}

function updateHeader() {
  header.classList.toggle('scrolled', window.scrollY > 24 || viewport.scrollLeft > 24);
}

function updateSlideState() {
  const activeIndex = Math.min(panels.length - 1, Math.max(0, Math.round(viewport.scrollLeft / viewport.clientWidth)));
  dots.querySelectorAll('.slide-dot').forEach((dot, index) => dot.classList.toggle('active', index === activeIndex));
  updateHeader();
}

function goToSlide(index) {
  const nextIndex = Math.min(panels.length - 1, Math.max(0, index));
  viewport.scrollTo({ left: nextIndex * viewport.clientWidth, behavior: 'smooth' });
}

panels.forEach((panel, index) => {
  const dot = document.createElement('button');
  dot.className = 'slide-dot';
  dot.type = 'button';
  dot.setAttribute('role', 'tab');
  dot.setAttribute('aria-label', `第${index + 1}页`);
  dot.addEventListener('click', () => goToSlide(index));
  dots.appendChild(dot);
});

document.querySelector('[data-slide-prev]').addEventListener('click', () => {
  const current = Math.round(viewport.scrollLeft / viewport.clientWidth);
  goToSlide(current - 1);
});
document.querySelector('[data-slide-next]').addEventListener('click', () => {
  const current = Math.round(viewport.scrollLeft / viewport.clientWidth);
  goToSlide(current + 1);
});

viewport.addEventListener('scroll', updateSlideState, { passive: true });
viewport.addEventListener('wheel', (event) => {
  const panel = event.target.closest('.slide-track > section');
  if (!panel || panel.scrollHeight > panel.clientHeight + 2 || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
  event.preventDefault();
  viewport.scrollBy({ left: event.deltaY, behavior: 'smooth' });
}, { passive: false });

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target || !target.closest('.slide-track')) return;
    event.preventDefault();
    goToSlide(panels.indexOf(target.closest('.slide-track > section')));
    closeMenu();
  });
});

function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
  mobileNav.classList.remove('open');
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2400);
}

menuButton.addEventListener('click', () => {
  const isOpen = mobileNav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
});

mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));

copyButtons.forEach((button) => {
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('闲享校园');
      showToast('已复制“闲享校园”，请在微信中搜索');
    } catch {
      showToast('请在微信中搜索“闲享校园”');
    }
  });
});

window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();
updateSlideState();
loadOfficialContent();
