const root = document.documentElement;

// Theme: follow the system until the visitor picks a theme with the toggle.
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const themeColor = document.querySelector('meta[name="theme-color"]');
const themeToggle = document.querySelector('[data-theme-toggle]');

function getStoredTheme() {
  try {
    return localStorage.getItem('theme');
  } catch {
    return null;
  }
}

function storeTheme(value) {
  try {
    if (value) localStorage.setItem('theme', value);
    else localStorage.removeItem('theme');
  } catch {
    // Storage can be unavailable (e.g. strict privacy modes); the toggle still works for this visit.
  }
}

function applyTheme(isDark) {
  root.classList.toggle('dark', isDark);
  themeColor?.setAttribute('content', isDark ? '#121214' : '#fafaf9');
  themeToggle?.setAttribute('aria-pressed', String(isDark));
}

applyTheme(root.classList.contains('dark'));

themeToggle?.addEventListener('click', () => {
  const isDark = !root.classList.contains('dark');
  applyTheme(isDark);
  // Picking the same theme as the system goes back to following the system.
  storeTheme(isDark === systemDark.matches ? null : isDark ? 'dark' : 'light');
});

systemDark.addEventListener('change', (event) => {
  if (!getStoredTheme()) applyTheme(event.matches);
});

// Mobile menu
const menuButton = document.querySelector('[data-menu-button]');
const menu = document.getElementById('mobile-menu');

function setMenuOpen(open) {
  if (!menuButton || !menu) return;
  menu.hidden = !open;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

menuButton?.addEventListener('click', () => setMenuOpen(menu.hidden));

menu?.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenuOpen(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu && !menu.hidden) {
    setMenuOpen(false);
    menuButton.focus();
  }
});

document.addEventListener('click', (event) => {
  if (menu && !menu.hidden && !event.target.closest('[data-site-header]')) setMenuOpen(false);
});

window.matchMedia('(min-width: 40rem)').addEventListener('change', (event) => {
  if (event.matches) setMenuOpen(false);
});

// Time-of-day greeting
const greeting = document.getElementById('greeting');
if (greeting) {
  const hour = new Date().getHours();
  greeting.textContent = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

const badgeCheckTime = Date.now();
document.querySelectorAll('[data-badge-expires]').forEach((badge) => {
  const expiresAt = Date.parse(`${badge.dataset.badgeExpires}T00:00:00Z`);
  if (!Number.isFinite(expiresAt)) {
    console.warn('Invalid project badge expiration date:', badge.dataset.badgeExpires);
    return;
  }
  badge.hidden = badgeCheckTime >= expiresAt;
});

// Footer year
document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});
