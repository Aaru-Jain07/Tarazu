// Landing: boot counter tied to the real khata check, the shutter ad, the scroll film over the 3D shop, live act panels.
import { t, setLang, langSelect, apply, lang, onLang } from './i18n.js';
import { understand, forecastRange, orderAdvice, bharosa, chain, verify, passbook } from './engine.js';
import { SHOP, CATALOGUE, STOCK, CUSTOMERS, LEDGER, MONTHS } from './shop.js';
import { unlock, SFX, score, BEAT, setMuted, isMuted } from './audio.js';
import { createScene } from './scene.js';
import { initDemo, state, shopUdhaar, miniScale } from './demo.js';
import { initMunim } from './munim.js';
import { initMotion } from './motion.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
export const toast = (msg) => { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); };

['#navLang', '#adLang', '#demoLang', '#chatLang'].forEach(s => langSelect($(s)));
setLang(lang());

// ───── boot: count the real chain check, then reveal ─────
async function boot() {
  const n = $('#bootN'), bar = $('#bootBar');
  const chained = await chain(LEDGER); const steps = chained.length;
  for (let i = 1; i <= steps; i++) { await verify(chained.slice(0, i)); const p = Math.round(i / steps * 100); n.textContent = String(p).padStart(2, '0'); bar.style.width = p + '%'; await new Promise(r => setTimeout(r, RM ? 0 : 120)); }
  $('#bootMsg').textContent = `${steps} entries checked · khata intact`;
  await new Promise(r => setTimeout(r, RM ? 0 : 250));
}
const failsafe = setTimeout(() => document.body.classList.add('done'), 5000);

// ───── the 3D shop ─────
let scene = null;
const balance = () => { const s = state(); const tot = s.given + s.back; return tot ? (s.given - s.back) / tot * 2.4 : 0; };
const make3D = () => { try { scene = createScene($('#c'), { balance }); scene.onFrame = onFrame3D; } catch (e) { document.documentElement.classList.add('no3d'); console.warn('3D off:', e.message); } };

// ───── the ad: shutter lifts, kinetic words over the 3D shop, the name is written ─────
const AD_WORDS = [
  { w: 'Subah 7 baje.', at: 0 }, { w: 'Shutter up.', at: 4.6, cls: 'dark' },
  { w: 'Udhaar.', at: 10, cls: 'dark' }, { w: 'Stock.', at: 14, cls: 'dark' }, { w: 'Hisaab.', at: 18, cls: 'dark' },
  { w: 'Sab *dimaag* mein?', at: 22, cls: 'dark', stat: '1.4 crore kirana shops run this way every day' },
  { w: 'Ab *bolkar*.', at: 28, cls: 'dark', stat: '13 Indian languages · numbers in words · every script' },
];
const AD_BEATS = 36;
async function playAd() {
  const ad = $('#ad'); let skipped = false, soundOn = false, t0 = 0, raf = 0;
  ad.hidden = false; document.body.classList.add('ad-on');
  const end = () => { if (skipped) return; skipped = true; cancelAnimationFrame(raf); ad.style.transition = 'opacity .6s'; ad.style.opacity = 0; document.body.classList.remove('ad-on'); scene?.setHour(8.6); setTimeout(() => { ad.hidden = true; ad.style.opacity = ''; }, 600); heroIn(); try { sessionStorage.setItem('tarazu_ad', '1'); } catch {} };
  $('#adSkip').onclick = e => { e.stopPropagation(); end(); };
  const startSound = () => { if (soundOn) return; const c = unlock(); if (!c) return; soundOn = true; setMuted(false); $('#adSound').classList.remove('pulse'); $('#adSound').textContent = '♪'; const el = (performance.now() - t0) / 1000;
    const startBeat = Math.ceil(el / (BEAT / 2)); score(c.currentTime + (startBeat * BEAT / 2 - el), AD_BEATS * 2 - startBeat); if (el < 4 * BEAT) SFX.shutter(c.currentTime + (4 * BEAT - el)); };
  $('#adSound').onclick = e => { e.stopPropagation(); startSound(); };
  ad.addEventListener('click', startSound);
  const keys = e => { if (e.key === 'Escape') end(); else startSound(); }; addEventListener('keydown', keys);
  addEventListener('wheel', end, { once: true, passive: true }); addEventListener('touchmove', end, { once: true, passive: true });
  if (navigator.userActivation?.hasBeenActive) startSound();
  scene?.setProgress(0); scene?.renderOnce?.();
  const word = $('#adWord'), stat = $('#adStat'); let shown = -1;
  const show = i => {
    const w = AD_WORDS[i]; word.classList.add('leave');
    setTimeout(() => { word.className = 'ad-word ' + (w.cls || ''); word.innerHTML = w.w.split(' ').map((x, k) => `<span class="${x.includes('*') ? 'hot' : ''}" style="animation-delay:${k * 90}ms">${x.replace(/\*/g, '')}</span>`).join(' ');
      stat.textContent = w.stat || ''; stat.classList.toggle('on', !!w.stat); stat.style.color = w.cls === 'dark' ? '#1e2230' : '#fff'; }, shown < 0 ? 0 : 200);
    shown = i;
  };
  t0 = performance.now();
  const tick = () => {
    if (skipped) return;
    const b = (performance.now() - t0) / 1000 / BEAT;
    const i = AD_WORDS.findLastIndex(w => b >= w.at); if (i !== shown && i >= 0) show(i);
    if (b >= 4 && !$('#shutter').classList.contains('up')) { $('#shutter').classList.add('up'); ad.classList.add('open'); $('.dawn').style.opacity = 0; $('#adShop').classList.add('on'); ad.style.background = 'transparent'; }
    scene?.setHour(6.3 + Math.min(1, Math.max(0, (b - 3) / 26)) * 1.7, true);
    if (b >= 4) scene?.setProgress(Math.min(1, (b - 4) / 30) * 0.15);
    if (b >= 32 && !$('#adEnd').classList.contains('on')) { $('#adEnd').classList.add('on'); word.classList.add('leave'); stat.classList.remove('on'); if (soundOn) setTimeout(() => SFX.ting(), 1700); }
    if (b >= AD_BEATS + 3) { end(); return; }
    raf = requestAnimationFrame(tick);
  };
  if (window.__skipAd) end(); else tick();
}

// ───── hero, acts, scroll film ─────
let heroDone = false;
function heroIn() {
  if (heroDone) return; heroDone = true;
  document.body.classList.remove('locked');
  $$('.hero .reveal').forEach(el => el.classList.add('in'));
  $$('[data-count]').forEach(el => { const to = +el.dataset.count, dec = +(el.dataset.dec || 0), t1 = performance.now();
    const f = () => { const u = Math.min(1, (performance.now() - t1) / 1400), e = 1 - Math.pow(1 - u, 3); el.textContent = (to * e).toFixed(dec); if (u < 1) requestAnimationFrame(f); }; RM ? el.textContent = to.toFixed(dec) : f(); });
}
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: 0, rootMargin: '0px 0px -12% 0px' });
$$('.reveal').forEach(el => io.observe(el));

const acts = $$('[data-act]'), demo = $('#demo');
function onScroll() {
  const y = scrollY, vh = innerHeight;
  let p = 0;
  acts.forEach((a, i) => { const r = a.getBoundingClientRect(), mid = r.top + r.height / 2 - vh / 2; const f = 1 - Math.max(0, Math.min(1, mid / (r.height))); if (r.top < vh * .9) p = Math.max(p, i + Math.min(1, f)); });
  if (y < vh * .3) p = 0;
  scene?.setProgress(p);
  const ai = Math.round(p); document.body.classList.toggle('act-r', ai === 2 || ai === 4);
  const dr = demo.getBoundingClientRect(), boloTab = $('#p-bolo')?.classList.contains('on') && innerWidth > 760, near = dr.top < vh * .6 && dr.bottom > vh * .35;
  const inDemo = near && boloTab, past = dr.bottom <= vh * .35 || (near && !boloTab);
  const stage = $('#stage'); stage.classList.toggle('dock', inDemo); stage.classList.toggle('off', past);
  scene?.dock(inDemo); scene?.pause(past);
  const slot = $('#scaleSlot');
  if (inDemo && slot) { const r = slot.getBoundingClientRect(); Object.assign(stage.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); stage.classList.add('slotted'); }
  else { stage.classList.remove('slotted'); stage.style.left = stage.style.top = stage.style.width = stage.style.height = ''; }
  $$('.pan-tag').forEach(el => el.classList.toggle('hide', inDemo || past || !(p < .5 || Math.abs(p - 3) < .6)));
  const ids = ['home', 'features', 'how', 'faq']; let on = 'home'; ids.forEach(id => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < vh * .4) on = id; });
  $$('.nav a.l').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + on));
}
addEventListener('resize', onScroll); document.addEventListener('click', () => requestAnimationFrame(onScroll)); addEventListener('scroll', onScroll, { passive: true });
function onFrame3D(a) {
  const L = $('#tagL'), R = $('#tagR');
  L.style.left = a.left[0] + 'px'; L.style.top = a.left[1] + 'px'; R.style.left = a.right[0] + 'px'; R.style.top = a.right[1] + 'px';
}
$('#burger').onclick = () => $('#nav').classList.toggle('open');
$$('.nav a.l').forEach(a => a.addEventListener('click', () => $('#nav').classList.remove('open')));

// ───── live numbers in the act panels (from the engine) ─────
function fillActs() {
  const u = understand('Ravi ne paanch sau ka saman liya, sau ka wapas kiya, aur sirf dedh sau diye', { catalogue: CATALOGUE, customers: CUSTOMERS.map(c => c.name) }).people[0];
  $('#a1c').textContent = u.who; $('#a1b').textContent = inr(u.bill); $('#a1p').textContent = inr(u.paid); $('#a1a').textContent = '+' + inr(u.change);
  const s = STOCK[0], c = CATALOGUE.find(x => x.id === s.id), r = forecastRange({ sales: s.sales, horizon: s.daysToSupplier + s.cycle, tag: c.tag }), adv = orderAdvice({ range: r, onShelf: s.onShelf, packSize: c.pack, chosenPacks: 0 });
  $('#a2live').innerHTML = `<div class="kv"><span>${c.name}, next ${s.daysToSupplier + s.cycle} days</span><b>${r.p10}–${r.p90} kg</b></div><div class="kv"><span>Most likely</span><b>${r.p50} kg</b></div><div class="kv"><span>On the shelf</span><b>${s.onShelf} kg</b></div>
    <div class="kv"><span>Order (bags of ${c.pack})</span><b>${adv.plan} to plan · ${adv.safe} to be safe</b></div>${r.festival ? `<p class="note"><span class="fest">${r.festival.name} in ${r.festival.inDays} days</span> lifts demand around the day.</p>` : ''}`;
  const sc = CUSTOMERS.map(c => ({ c, b: bharosa(c) })).sort((a, b) => b.b.score - a.b.score);
  $('#a3live').innerHTML = sc.map(({ c, b }) => `<div class="kv"><span>${c.name}</span><b class="band-t ${b.band}">${b.score} · ${b.band}</b></div>`).join('') + `<p class="note">${sc[sc.length - 1].c.name.split(' ')[0]}: ${sc[sc.length - 1].b.reasons[0].text.toLowerCase()}.</p>`;
  const pb = passbook({ months: MONTHS, ...shopUdhaar() });
  $('#a4live').innerHTML = `<div class="kv"><span>Entries in the chain</span><b>${state().ledger.length}, all verified</b></div><div class="kv"><span>Dukaan passbook score</span><b>${pb.score} / 900</b></div><div class="kv"><span>Average monthly sales</span><b>${inr(pb.avgMonthlySales)}</b></div><p class="note">The passbook goes to a lender only if the owner switches it on.</p>`;
  $('#tagLv').textContent = inr(state().given); $('#tagRv').textContent = inr(state().back);
}

(async () => {
  initDemo({ onChange: () => { fillActs(); scene?.pulse(); }, onSaved: kind => scene?.drop(kind), toast });
  fillActs();
  initMunim({ toast });
  const motion = initMotion(); onLang(() => setTimeout(motion.place, 30));
  $('#adSkip').onclick = () => { window.__skipAd = true; };
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
  make3D(); scene?.pause(true);
  await boot(); scene?.pause(false); clearTimeout(failsafe); document.body.classList.add('done');
  let seen = false; try { seen = sessionStorage.getItem('tarazu_ad') === '1'; } catch {}
  if (new URLSearchParams(location.search).has('ad')) seen = false;
  if (RM || seen) heroIn(); else playAd();
  onScroll();
})();
onLang(() => fillActs());
