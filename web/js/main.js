// Landing: boot counter tied to the real khata check, the shutter ad, the ray-traced scroll film with a live tarazu, live act panels.
import { t, setLang, langSelect, apply, lang, onLang, SPEECH } from './i18n.js';
import { understand, forecastRange, orderAdvice, bharosa, chain, verify, passbook } from './engine.js';
import { SHOP, CATALOGUE, STOCK, CUSTOMERS, LEDGER, MONTHS, SUPPLIERS } from './shop.js';
import { unlock, SFX, score, adSound, stopAd, BEAT, setMuted, isMuted } from './audio.js';
import { hear } from './brain.js';
import { createFilm, dockScale } from './film.js';
import { initDemo, state, shopUdhaar } from './demo.js';
import { initMunim } from './munim.js';
import { initMotion } from './motion.js';
import { todayIST, timeIST, longDay, inDaysText, onMinute } from './clock.js';
import { festivals } from './engine.js';
import { initGali } from './gali.js';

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
  $('#bootMsg').textContent = `${steps} entries checked, khata intact`;
  await new Promise(r => setTimeout(r, RM ? 0 : 250));
}
const failsafe = setTimeout(() => document.body.classList.add('done'), 5000);

// ───── the shop film and the live tarazu ─────
let film = null, dock = null;
async function makeFilm() { try { film = await createFilm($('#c'), { onFrame: placeTags }); if (document.body.classList.contains('ad-on')) film.setWarm(.55, true); else weighLine(false); onScroll(); } catch (e) { document.documentElement.classList.add('no3d'); console.warn('Film off:', e.message); } }
const makeDock = () => dockScale($('#dockC')).then(d => { dock = d; }, () => $('.scale-slot').remove());
function placeTags(at, a) {
  const L = $('#tagL'), R = $('#tagR'), on = !!at && a > .9 && !document.body.classList.contains('ad-on') && innerWidth > 900;
  L.classList.toggle('hide', !on); R.classList.toggle('hide', !on);
  if (on) [[L, at[0]], [R, at[1]]].forEach(([el, q]) => { el.style.transform = `translate(${q[0]}px, ${q[1]}px) translate(-50%, 0)`; });
}
// the hero line: read it with the real engine and put it on the scale
const WEIGH = ['Ravi ne 500 ka liya 200 diye, maida khatam, light bill 900 diya', 'Ravi ne 500 ka saman liya aur poora paisa diya', 'Meena ne 300 ka liya, 100 ka wapas kiya, 50 diye'];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function weighLine(move = true) {
  const text = $('#weighIn').value.trim(); if (!text) return;
  const out = $('#weighOut'), day = new Date().toLocaleDateString('en-CA'); $('#weighApp').href = 'app/index.html?ask=' + encodeURIComponent(text);
  const h = hear(text, { today: day, catalogue: CATALOGUE, suppliers: SUPPLIERS, customers: CUSTOMERS.map(c => c.name) });
  if (h.type === 'warn') { out.innerHTML = '<b>Stop.</b> That is a known trick. Do not send money or enter a PIN.'; return; }
  if (h.type === 'ask') { if (h.q.kind === 'math') out.innerHTML = `<b>${esc(h.q.big)}</b> ${esc(h.q.label[2])}. ${esc(h.q.how[2])}`; else out.innerHTML = `That is a question. <a href="${$('#weighApp').href}">See the app answer it</a>.`; return; }
  let bill = 0, paid = 0, extra = [];
  if (h.type === 'write' && h.lines.some(l => l.kind === 'sale' && l.bill + (l.paid || 0) > 0)) {
    h.lines.forEach(l => { if (l.kind === 'sale') { bill += l.bill; paid += l.paid || 0; } else extra.push(l.what || l.name && l.name + (l.kind === 'soldout' ? ' finished' : '') || { count: 'Cash count', staff: 'Helper', home: 'Home', delivery: 'Delivery', suppay: l.who, daysale: "Day's sale" }[l.kind] || 'Money in'); });
  } else { const r = understand(text, { catalogue: CATALOGUE, customers: CUSTOMERS.map(c => c.name) }); if (h.type === 'write' && h.lines.every(l => l.kind !== 'sale') || !r.people.length) { out.textContent = h.type === 'write' ? 'No customer in this one. The app writes it in the right place.' : 'Say who took what, and how much they paid.'; return; } bill = r.people.reduce((s, x) => s + x.bill, 0); paid = r.people.reduce((s, x) => s + x.paid, 0); }
  const d = bill - paid; $('#tagLv').textContent = inr(bill); $('#tagRv').textContent = inr(paid);
  out.innerHTML = (d > 0 ? `<b>${inr(d)}</b> goes on the khata` : d < 0 ? `<b>${inr(-d)}</b> comes off the old udhaar` : '<b>Barabar.</b> Nothing goes on the khata') + (extra.length ? `. Also noted: ${extra.join(', ')}` : '');
  out.classList.toggle('even', d <= 0); if (move) film?.weigh(bill, paid);
}
$('#weigh').addEventListener('submit', e => { e.preventDefault(); unlock(); weighLine(); });
$('#weighEx').innerHTML = WEIGH.map(w => `<button type="button">${w}</button>`).join('');
$('#weighEx').addEventListener('click', e => { if (e.target.tagName !== 'BUTTON') return; $('#weighIn').value = e.target.textContent; unlock(); weighLine(); });
$('#weighMic').onclick = () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) { toast('Voice needs Chrome or Edge. Type the line instead.'); $('#weighIn').focus(); return; }
  const rec = new SR(), b = $('#weighMic'); rec.lang = SPEECH[lang()] || 'hi-IN'; rec.interimResults = true; b.classList.add('rec');
  rec.onresult = ev => { $('#weighIn').value = [...ev.results].map(x => x[0].transcript).join(' '); if (ev.results[ev.results.length - 1].isFinal) weighLine(); };
  rec.onerror = () => toast('Could not hear clearly, try again'); rec.onend = () => b.classList.remove('rec'); rec.start();
};

// ───── the ad: shutter lifts, kinetic words over the shop, the name is written ─────
const AD_WORDS = [
  { w: 'Subah 7 baje.', at: 0 }, { w: 'Shutter up.', at: 4.6, cls: '' },
  { w: 'Udhaar.', at: 10, cls: '' }, { w: 'Stock.', at: 14, cls: '' }, { w: 'Hisaab.', at: 18, cls: '' },
  { w: 'Sab *dimaag* mein?', at: 22, cls: '', stat: '1.4 crore kirana shops run this way every day' },
  { w: 'Ab *bolkar*.', at: 28, cls: '', stat: 'Hindi, Hinglish, Marathi or English, numbers in words' },
];
const AD_BEATS = 36;
async function playAd() {
  const ad = $('#ad'); let skipped = false, soundOn = false, t0 = 0, raf = 0;
  ad.hidden = false; document.body.classList.add('ad-on');
  const end = () => { if (skipped) return; skipped = true; cancelAnimationFrame(raf); stopAd(); ad.style.transition = 'opacity .6s'; ad.style.opacity = 0; document.body.classList.remove('ad-on'); film?.setWarm(0); onScroll(); weighLine(false); setTimeout(() => { ad.hidden = true; ad.style.opacity = ''; }, 600); heroIn(); try { sessionStorage.setItem('tarazu_ad2', '1'); } catch {} };
  $('#adSkip').onclick = e => { e.stopPropagation(); end(); };
  const startSound = () => { if (soundOn || skipped || window.__skipAd) return; const c = unlock(); if (!c) return; soundOn = true; setMuted(false); $('#adSound').classList.remove('pulse'); $('#adSound').textContent = '♪'; const el = (performance.now() - t0) / 1000;
    const startBeat = Math.ceil(el / (BEAT / 2)); adSound(() => { score(c.currentTime + (startBeat * BEAT / 2 - el), AD_BEATS * 2 - startBeat); if (el < 4 * BEAT) SFX.shutter(c.currentTime + (4 * BEAT - el)); }); };
  $('#adSound').onclick = e => { e.stopPropagation(); startSound(); };
  ad.addEventListener('click', startSound);
  const keys = e => { if (e.key === 'Escape') end(); else startSound(); }; addEventListener('keydown', keys);
  addEventListener('wheel', end, { once: true, passive: true }); addEventListener('touchmove', end, { once: true, passive: true });
  if (navigator.userActivation?.hasBeenActive) startSound();
  film?.setProgress(0); film?.setWarm(.55, true);
  const word = $('#adWord'), stat = $('#adStat'); let shown = -1;
  const show = i => {
    const w = AD_WORDS[i]; word.classList.add('leave');
    setTimeout(() => { word.className = 'ad-word ' + (w.cls || ''); word.innerHTML = w.w.split(' ').map((x, k) => `<span class="${x.includes('*') ? 'hot' : ''}" style="animation-delay:${k * 90}ms">${x.replace(/\*/g, '')}</span>`).join(' ');
      stat.textContent = w.stat || ''; stat.classList.toggle('on', !!w.stat); }, shown < 0 ? 0 : 200);
    shown = i;
  };
  t0 = performance.now();
  const tick = () => {
    if (skipped) return;
    const b = (performance.now() - t0) / 1000 / BEAT;
    const i = AD_WORDS.findLastIndex(w => b >= w.at); if (i !== shown && i >= 0) show(i);
    if (b >= 4 && !$('#shutter').classList.contains('up')) { $('#shutter').classList.add('up'); ad.classList.add('open'); $('.dawn').style.opacity = 0; $('#adShop').classList.add('on'); ad.style.background = 'transparent'; }
    film?.setWarm(.55 * (1 - Math.min(1, Math.max(0, (b - 3) / 24))), true);
    if (b >= 4) film?.setProgress(b < 31 ? Math.sin(Math.min(1, (b - 4) / 27) * Math.PI) * .8 : 0);
    if (b >= 32 && !$('#adEnd').classList.contains('on')) { $('#adEnd').classList.add('on'); word.classList.add('leave'); stat.classList.remove('on'); if (soundOn) setTimeout(() => { if (!skipped) adSound(() => SFX.ting()); }, 1700); }
    if (b >= AD_BEATS + 3) { end(); return; }
    raf = requestAnimationFrame(tick);
  };
  if (window.__skipAd) end(); else tick();
}

// ───── hero, acts, scroll film ─────
let heroDone = false;
function heroIn() { if (heroDone) return; heroDone = true; document.body.classList.remove('locked'); document.body.classList.add('hero-in'); }
const acts = $$('[data-act]'), features = $('#features');
function onScroll() {
  const vh = innerHeight; let p = 0;
  acts.forEach(a => { const r = a.getBoundingClientRect(), mid = r.top + r.height / 2 - vh / 2; p += Math.max(0, Math.min(1, 1 - mid / r.height)); });
  if (scrollY < 4) p = 0;
  // each stop holds for a moment, so the board can be read over a still picture
  const i = Math.floor(p), f = p - i, u = Math.max(0, Math.min(1, (f - .12) / .76)); p = Math.min(4, i + u);
  if (!document.body.classList.contains('ad-on')) film?.setProgress(p);
  const past = features.getBoundingClientRect().bottom < 0; $('#stage').classList.toggle('off', past); film?.pause(past);
  const ids = ['home', 'features', 'how', 'pilot', 'faq']; let on = 'home'; ids.forEach(id => { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top < vh * .4) on = id; });
  $$('.nav a.l').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + on));
}
addEventListener('resize', onScroll); addEventListener('scroll', onScroll, { passive: true });
$('#burger').onclick = () => $('#nav').classList.toggle('open');
$$('.nav a.l').forEach(a => a.addEventListener('click', () => $('#nav').classList.remove('open')));

// ───── live numbers in the act panels (from the engine) ─────
function fillActs() {
  const u = understand('Ravi ne paanch sau ka saman liya, sau ka wapas kiya, aur sirf dedh sau diye', { catalogue: CATALOGUE, customers: CUSTOMERS.map(c => c.name) }).people[0];
  $('#a1c').textContent = u.who; $('#a1b').textContent = inr(u.bill); $('#a1p').textContent = inr(u.paid); $('#a1a').textContent = '+' + inr(u.change);
  const s = STOCK[0], c = CATALOGUE.find(x => x.id === s.id), r = forecastRange({ sales: s.sales, horizon: s.daysToSupplier + s.cycle, tag: c.tag }), adv = orderAdvice({ range: r, onShelf: s.onShelf, packSize: c.pack, chosenPacks: 0 });
  $('#a2live').innerHTML = `<div class="kv"><span>${c.name}, next ${s.daysToSupplier + s.cycle} days</span><b>${r.p10}–${r.p90} kg</b></div><div class="kv"><span>Most likely</span><b>${r.p50} kg</b></div><div class="kv"><span>On the shelf</span><b>${s.onShelf} kg</b></div>
    <div class="kv"><span>Order (bags of ${c.pack})</span><b>${adv.plan} to plan · ${adv.safe} to be safe</b></div>${r.festival ? `<p class="note"><span class="fest">${r.festival.name} ${r.festival.inDays ? inDaysText(r.festival.inDays) : 'is today'}</span>: demand is higher around the day.</p>` : ''}`;
  const sc = CUSTOMERS.map(c => ({ c, b: bharosa(c) })).sort((a, b) => b.b.score - a.b.score);
  $('#a3live').innerHTML = sc.map(({ c, b }) => `<div class="kv"><span>${c.name}</span><b class="band-t ${b.band}">${b.score} · ${b.band}</b></div>`).join('') + `<p class="note">${sc[sc.length - 1].c.name.split(' ')[0]}: ${sc[sc.length - 1].b.reasons[0].text.toLowerCase()}.</p>`;
  const pb = passbook({ months: MONTHS, ...shopUdhaar() });
  $('#a4live').innerHTML = `<div class="kv"><span>Entries in the chain</span><b>${state().ledger.length}, all verified</b></div><div class="kv"><span>Dukaan passbook score</span><b>${pb.score} / 900</b></div><div class="kv"><span>Average monthly sales</span><b>${inr(pb.avgMonthlySales)}</b></div><p class="note">The passbook goes to a lender only if the owner switches it on.</p>`;
}

(async () => {
  initDemo({ onChange: () => { fillActs(); }, onSaved: kind => dock?.drop(kind), toast });
  fillActs();
  initMunim({ toast });
  initMotion(); initGali($('#maal'));
  const live = () => { const d = todayIST(), F = festivals(d), f = F.find(x => x.inDays > 0); $('#nowLine').innerHTML = `<b>${longDay(d)}, ${timeIST()}</b> in Mumbai. ${F[0].inDays ? '' : `Today is <b>${F[0].name}</b>. `}Next festival: <b>${f.name}</b>, ${inDaysText(f.inDays)}.`; };
  live(); onMinute(newDay => { live(); if (newDay) location.reload(); });
  $('#adSkip').onclick = () => { window.__skipAd = true; };
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
  const ready = makeFilm();
  await boot(); await Promise.race([ready, new Promise(r => setTimeout(r, 2500))]); makeDock(); clearTimeout(failsafe); document.body.classList.add('done');
  let seen = false; try { seen = sessionStorage.getItem('tarazu_ad2') === '1'; } catch {}
  if (new URLSearchParams(location.search).has('ad')) seen = false;
  if (RM || seen) heroIn(); else playAd();
  onScroll();
})();
onLang(() => fillActs());
