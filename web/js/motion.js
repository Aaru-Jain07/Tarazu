// Motion layer: magnetic buttons, 3D card tilt, cipher-decode headings, wipe-in sections, the pilot line drawing,
// the sliding tab marker, and the "why this number?" popover. All transform/opacity, all reduced-motion safe.
import { lang, t } from './i18n.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $$ = s => [...document.querySelectorAll(s)];

export function initMotion() {
  // magnetic buttons
  if (FINE && !RM) $$('.mag, .nav .btn').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); b.style.transform = `translate(${dx * .22}px, ${dy * .3}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
  // 3D tilt on cards and panels
  if (FINE && !RM) document.addEventListener('pointermove', e => {
    const el = e.target.closest?.('.tilt'); $$('.tilt.tilting').forEach(x => { if (x !== el) { x.classList.remove('tilting'); x.style.transform = ''; } });
    if (!el) return; const r = el.getBoundingClientRect(), u = (e.clientX - r.left) / r.width - .5, v = (e.clientY - r.top) / r.height - .5;
    el.classList.add('tilting'); el.style.transform = `perspective(900px) rotateX(${-v * 5}deg) rotateY(${u * 7}deg) translateZ(0)`;
  }, { passive: true });
  // cipher-decode headings (Latin script only, so Indic shaping is never broken)
  const scramble = el => {
    if (RM || lang() !== 'en' || el.dataset.done) return; el.dataset.done = 1;
    const target = el.textContent, chars = '01234567890ABCDEF#₹%+', n = target.length; let step = 0;
    const id = setInterval(() => { step += 1.6; el.textContent = [...target].map((c, i) => c === ' ' || i < step ? c : chars[Math.floor(Math.random() * chars.length)]).join(''); if (step >= n) { clearInterval(id); el.textContent = target; } }, 22);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; const el = e.target; el.classList.add('in');
    el.querySelectorAll?.('.scr').forEach(scramble); if (el.classList.contains('scr')) scramble(el);
  }), { threshold: 0, rootMargin: '0px 0px -15% 0px' });
  $$('.sec-h, .pline, .panel, .scr').forEach(el => io.observe(el));
  // the tab marker slides under the selected tab
  const ind = document.getElementById('tabInd');
  const place = () => { const sel = document.querySelector('.tab[aria-selected=true]'); if (!sel || !ind) return; ind.style.left = sel.offsetLeft + 'px'; ind.style.width = sel.offsetWidth + 'px'; ind.style.top = sel.offsetTop + 'px'; ind.style.height = sel.offsetHeight + 'px'; };
  $$('.tab').forEach(b => b.addEventListener('click', () => requestAnimationFrame(place)));
  addEventListener('resize', place); setTimeout(place, 50); document.fonts?.ready.then(place);
  return { place };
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
