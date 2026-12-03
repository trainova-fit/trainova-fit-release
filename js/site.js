/* Shared page behaviour: phone thickness, menu, theme-aware header, scroll spy,
   reveal once, count-up once, light and dark mode. */
(function () {
'use strict';
var TF = (globalThis.TF = globalThis.TF || {});
window.__tfReady = true; /* the inline 3 s fallback keeps the motion classes */

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* Phone thickness: stacked slices behind the body */
$$('.phone .slices').forEach((box) => {
  for (let i = 1; i <= 7; i++) {
    const s = document.createElement('div');
    s.className = 'slice'; s.style.transform = `translateZ(${-i * 1.4}px)`;
    box.appendChild(s);
  }
});

/* Light and dark mode. The head script already set data-mode before paint; a choice is saved. */
const themeBtn = document.querySelector('.theme-btn');
function syncThemeBtn() {
  const light = root.dataset.mode === 'light';
  themeBtn.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
}
if (themeBtn) {
  syncThemeBtn();
  themeBtn.addEventListener('click', () => {
    const next = root.dataset.mode === 'light' ? 'dark' : 'light';
    const apply = () => { root.dataset.mode = next; syncThemeBtn(); navTheme(true); };
    try { localStorage.setItem('trainova-fit-theme', next); } catch (e) {}
    if (document.startViewTransition && !reduce.matches) document.startViewTransition(apply); else apply();
  });
}

/* Mobile menu */
const menuBtn = document.querySelector('.menu-btn'), panel = document.getElementById('menu-panel');
function setMenu(open) {
  panel.classList.toggle('open', open);
  root.classList.toggle('menu-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (open) panel.querySelector('a').focus({ preventScroll: true });
}
if (menuBtn && panel) {
  matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  menuBtn.addEventListener('click', () => setMenu(!panel.classList.contains('open')));
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (!panel.classList.contains('open')) return;
    if (e.key === 'Escape') { setMenu(false); menuBtn.focus({ preventScroll: true }); }
    if (e.key === 'Tab') {
      const items = [menuBtn, ...panel.querySelectorAll('a')], i = items.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
    }
  });
}

/* Links to a collapsed panel (#setup, #stuck, #install) open it before the page scrolls there */
function openTarget(hash) {
  const el = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
  const d = el && (el.tagName === 'DETAILS' ? el : el.querySelector(':scope > details'));
  if (d) d.open = true;
}
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) openTarget(a.getAttribute('href')); });
addEventListener('hashchange', () => openTarget(location.hash));
openTarget(location.hash);

/* Header follows the colour block under it (later blocks slide over the sticky hero, so the last match wins) */
const hdr = document.querySelector('.hdr'), meta = document.querySelector('meta[name=theme-color]');
const blocks = $$('section[data-theme], footer[data-theme]');
let navTick = false;
function navTheme(force) {
  navTick = false;
  let cur = blocks[0];
  for (const b of blocks) { const r = b.getBoundingClientRect(); if (r.top <= 38 && r.bottom > 38) cur = b; }
  if (!force && hdr.dataset.theme === cur.dataset.theme) return;
  hdr.dataset.theme = cur.dataset.theme; panel && (panel.dataset.theme = cur.dataset.theme);
  meta.content = getComputedStyle(cur).backgroundColor;
}
addEventListener('scroll', () => { if (!navTick) { navTick = true; requestAnimationFrame(() => navTheme()); } }, { passive: true });
addEventListener('resize', () => navTheme());
navTheme();

/* Active section in the nav */
const navLinks = $$('.nav a[href^="#"]');
const spy = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  navLinks.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
$$('main > section[id]').forEach((s) => spy.observe(s));

/* Reveal once */
const rev = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); }
}), { threshold: 0.15 });
$$('[data-r]').forEach((el) => { if (el.getBoundingClientRect().bottom < 0) el.classList.add('in'); else rev.observe(el); });

/* Count-up once. The real number is in the HTML (and in a hidden copy for screen readers). */
function runCount(el) {
  const to = +el.dataset.count, from = +(el.dataset.from || 0), out = el.querySelector('[aria-hidden]');
  let t0 = null;
  requestAnimationFrame(function frame(ts) {
    if (t0 === null) t0 = ts;
    const k = Math.min((ts - t0) / 1400, 1), e = 1 - Math.pow(1 - k, 4);
    out.textContent = Math.round(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(frame);
  });
}
if (!reduce.matches) {
  const cio = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target); runCount(e.target);
  }), { threshold: 0.6 });
  $$('[data-count]').forEach((el) => {
    if (el.getBoundingClientRect().bottom < 0) return;
    el.querySelector('[aria-hidden]').textContent = el.dataset.from || '0';
    cio.observe(el);
  });
}
})();
