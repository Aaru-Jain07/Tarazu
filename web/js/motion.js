// Motion layer: magnetic buttons, signboards that swing when they arrive, the pilot line drawing,
// and the "why this number?" popover. All transform/opacity, all reduced-motion safe.
import { t } from './i18n.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $$ = s => [...document.querySelectorAll(s)];

export function initMotion() {
  // magnetic buttons
  if (FINE && !RM) $$('.mag, .nav .btn').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); b.style.transform = `translate(${dx * .22}px, ${dy * .3}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
  // signboards swing once as they come into view, headings and the pilot line get their "in" state
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }), { threshold: 0, rootMargin: '0px 0px -15% 0px' });
  $$('.pline, .panel').forEach(el => io.observe(el));
}

// "why this number?" popover: rows = [[label, value], ...], rule = how it was worked out
let open = null;
export function whyBtn(title, rows, rule) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'why-btn'; b.textContent = t('why');
  b.addEventListener('click', e => { e.stopPropagation(); showWhy(b, title, rows, rule); });
  return b;
}
export function showWhy(anchor, title, rows, rule) {
  open?.remove();
  const p = document.createElement('div'); p.className = 'whypop'; p.setAttribute('role', 'dialog');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  p.innerHTML = `<button class="x" aria-label="Close">✕</button><h4>${esc(title)}</h4>${rows.map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}<p class="rule">${esc(rule)}</p>`;
  document.body.appendChild(p); open = p;
  const r = anchor.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  p.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2)) + 'px';
  p.style.top = (r.bottom + h + 12 < innerHeight ? r.bottom + 8 : Math.max(12, r.top - h - 8)) + 'px';
  p.querySelector('.x').onclick = () => { p.remove(); open = null; };
  setTimeout(() => addEventListener('click', function off(e) { if (!p.contains(e.target)) { p.remove(); open = null; removeEventListener('click', off); } }), 0);
}
