import { hear } from './brain.js';
// The live demo on the sample shop: Bolo khata, Stock, Udhaar (Bharosa), Pakka khata.
import { t, lang, onLang, SPEECH } from './i18n.js';
import { understand, verifyAI, forecastRange, orderAdvice, bharosa, reminderAllowed, reminderText, chain, verify, passbook } from './engine.js';
import { SHOP, CATALOGUE, STOCK, CUSTOMERS, LEDGER, MONTHS, SHOP_UDHAAR_90D } from './shop.js';
import { SFX, unlock } from './audio.js';
import { whyBtn } from './motion.js';
import { initDay } from './day.js';
import { DAY } from './shop.js';
import { festivalOn } from './engine.js';
import { inDaysText, timeIST } from './clock.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const S = { ledger: [], chained: [], tampered: false, given: 0, back: 0, customers: CUSTOMERS.map(c => ({ ...c, history: [...c.history] })), sel: { stock: 0, cust: null }, order: {} };
S.given = S.customers.reduce((s, c) => s + c.history.filter(h => h.type === 'credit').reduce((a, h) => a + h.amount, 0), 0);
S.back = S.customers.reduce((s, c) => s + c.history.filter(h => h.type === 'payment').reduce((a, h) => a + h.amount, 0), 0);
S.ledger = LEDGER.map(e => ({ ...e }));
S.day = DAY.events.map(e => ({ ...e }));
const G0 = S.given, B0 = S.back;
export const shopUdhaar = () => ({ given: SHOP_UDHAAR_90D.given + S.given - G0, collected: SHOP_UDHAAR_90D.collected + S.back - B0 });
export const state = () => S;
export function miniScale(drop = null) {
  const tot = S.given + S.back, b = tot ? (S.given - S.back) / tot : 0, a = Math.max(-14, Math.min(14, b * 40));
  const beam = document.getElementById('miniBeam'); if (!beam) return;
  beam.style.transform = `rotate(${-a}deg)`;
  const rad = -a * Math.PI / 180, dy = x => Math.sin(rad) * (x - 60);
  document.getElementById('miniL').style.transform = `rotate(${a}deg)`; document.getElementById('miniL').style.transformOrigin = '18px 16px';
  document.getElementById('miniR').style.transform = `rotate(${a}deg)`; document.getElementById('miniR').style.transformOrigin = '102px 16px';
  if (drop) { const g = document.getElementById('drops'), x = drop === 'payment' ? 102 : 18, y = 36 + dy(x);
    const el = document.createElementNS('http://www.w3.org/2000/svg', drop === 'payment' ? 'ellipse' : 'rect');
    if (drop === 'payment') { el.setAttribute('cx', x); el.setAttribute('cy', y - 3); el.setAttribute('rx', 7); el.setAttribute('ry', 2.5); el.setAttribute('fill', '#e3a51c'); el.setAttribute('stroke', '#1e2230'); }
    else { el.setAttribute('x', x - 6); el.setAttribute('y', y - 10); el.setAttribute('width', 12); el.setAttribute('height', 9); el.setAttribute('fill', '#c8412b'); el.setAttribute('stroke', '#1e2230'); }
    el.setAttribute('class', 'drop'); g.appendChild(el); setTimeout(() => el.remove(), 2400); }
}
let onChange = () => {}, toast = () => {}, onSaved = () => {};

const EXAMPLES = [
  ['Took, paid part', 'Ravi ne 500 ka saman liya aur sirf 200 diye, baaki kal dega'],
  ['First person', 'maine 100 ka liya aur sirf 50 diya'],
  ['Half', 'Meena ne 300 ka liya aur aadhe paise diye'],
  ['Less than the bill', 'Joseph ne 600 ka saman liya aur 100 kam diye'],
  ['Return + payment', 'Ravi ne 500 ka liya, 100 ka wapas kiya, 300 diye'],
  ['Rate × quantity', 'Lakshmi ne 2 kilo cheeni 46 rupaye kilo li aur 1 litre tel, 100 diye'],
  ['Old udhaar', 'Iqbal ne pichle udhaar ka aadha chuka diya'],
  ['Two customers', 'Ravi ne 200 diye aur Meena ne 350 ka saman liya'],
  ['Hindi', 'रमेश ने ४०० का सामान लिया और सिर्फ़ डेढ़ सौ दिए'],
  ['Marathi', 'मीना ताईने ५०० चे सामान घेतले आणि ३०० दिले'],
  ['Shopkeeper speaking', 'maine Joseph ko 300 ka saman diya, usne 100 diye'],
  ['Check my maths', 'Iqbal ne 1200 ka liya, 1000 diye, baaki 300 udhaar'],
];

export function initDemo(opts) {
  onChange = opts.onChange; toast = opts.toast; onSaved = opts.onSaved || onSaved;
  $$('.tab').forEach(b => b.addEventListener('click', () => { $$('.tab').forEach(x => x.setAttribute('aria-selected', x === b)); $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + b.dataset.tab)); SFX.tick(); }));
  // Bolo
  $('#examples').innerHTML = EXAMPLES.map(([k, v]) => `<button class="ex" data-v="${esc(v)}" title="${k}">${esc(v)}</button>`).join('');
  $('#examples').addEventListener('click', e => { const b = e.target.closest('.ex'); if (!b) return; $('#said').value = b.dataset.v; runReader(); });
  $('#readIt').onclick = () => runReader();
  $('#said').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); runReader(); } });
  setupMic();
  renderStock(); renderCust(); rechain(); miniScale();
  initDay({ S, toast: m => toast(m), onChange: () => onChange(), onSaved: k => onSaved(k), rechain, renderCust, renderStock: () => renderStock(), planPacks, speak });
  onLang(() => { renderStock(); renderCust(); if (S.sel.cust) showCust(S.sel.cust); });
}

// ───── Bolo khata: read the whole sentence, then calculate ─────
let last = null, answers = { who: {}, extra: '' };
const readerCtx = () => ({ catalogue: CATALOGUE, customers: S.customers.map(c => c.name), outstanding: name => { const c = S.customers.find(x => x.name === name); return c ? bharosa(c).outstanding : null; } });
let aiOK = null;
async function aiAvailable() { if (aiOK !== null) return aiOK; try { const r = await fetch('/api/understand', { signal: AbortSignal.timeout(2500) }); aiOK = r.ok && (await r.json()).ai === true; } catch { aiOK = false; } return aiOK; }
async function runReader(fresh = true) {
  const text = $('#said').value.trim(); if (!text) return;
  if (fresh) answers = { who: {}, extra: '' };
  const ctx = readerCtx();
  // more than one customer's line (a light bill, something sold out): this small box only does khata lines, the app does the whole day
  const day = hear(text, { today: SHOP.today, catalogue: CATALOGUE, suppliers: [], customers: ctx.customers });
  if (day.type === 'ask' && day.q.kind === 'math') { $('#entryCard').innerHTML = `<h3>${esc(day.q.label[2])}</h3><p style="font-size:2rem;font-weight:700;margin:6px 0">${esc(day.q.big)}</p><p>${esc(day.q.how[2])}</p>${day.q.also ? `<p>${esc(day.q.also[2])}</p>` : ''}`; return; }
  if (day.type !== 'write' && day.type !== 'lost' && day.type !== 'yes' || day.type === 'write' && day.lines.some(l => !['sale', 'moneyin'].includes(l.kind))) { $('#entryCard').innerHTML = `<h3>This one is for the app</h3><p>It is more than a khata line. The app reads the whole of it, asks what is missing, and keeps it.</p><p style="margin-top:14px"><a class="btn sm brass" href="app/index.html?ask=${encodeURIComponent(text)}">Open it in the app</a></p>`; return; }
  let r = understand(text + answers.extra, ctx);
  if (fresh && (r.questions.some(q => q.q !== 'customer') || r.confidence < .55) && await aiAvailable()) {
    $('#entryCard').innerHTML = '<h3>What Tarazu understood</h3><p class="note">Reading it more carefully…</p>';
    try {
      const resp = await fetch('/api/understand', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, customers: ctx.customers, catalogue: CATALOGUE.map(c => ({ name: c.name, price: c.price })) }), signal: AbortSignal.timeout(12000) });
      if (resp.ok) { const j = await resp.json(); const a = verifyAI(text, j.events, ctx); if (a.people.length && a.questions.filter(q => q.q !== 'customer').length < r.questions.filter(q => q.q !== 'customer').length) r = a; }
    } catch {}
  }
  // apply answered names
  r.people.forEach(p => { if (answers.who[p.who]) { const nm = answers.who[p.who], c = S.customers.find(x => x.name === nm); p.label = nm; p.before = c ? bharosa(c).outstanding : 0; p.after = Math.max(0, p.before + p.change); } else p.label = p.who; });
  r.questions = r.questions.filter(q => !(q.q === 'customer' && r.people.every(p => !p.who.startsWith('__') || answers.who[p.who])));
  last = r; showResult(r);
}
const STEP_ICON = { '+': '+', '−': '−', paid: '✓', info: 'ℹ' };
function showResult(r) {
  const engineBadge = r.engine === 'ai-checked' ? '<span class="pill payment">AI read · numbers checked</span>' : '<span class="pill sale">Read by Tarazu rules</span>';
  const who = p => p.who.startsWith('__') ? `<label>Whose khata? <select class="whoSel" data-k="${p.who}"><option value="">choose…</option>${S.customers.map(c => `<option ${answers.who[p.who] === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="__new">+ new customer</option></select></label>` : `<b>${esc(p.label || p.who)}</b>`;
  const card = p => `<div class="person">
      <div class="row" style="justify-content:space-between">${who(p)}<span class="note">${p.change > 0 ? 'udhaar goes up' : p.change < 0 ? 'udhaar goes down' : 'no change to udhaar'}</span></div>
      <table class="calc"><tbody>${p.steps.map(s => `<tr class="${s.op === 'info' ? 'info' : ''}"><td class="op">${STEP_ICON[s.op] || ''}</td><td>${esc(s.label)}<div class="note">${esc(s.why || '')}</div></td><td class="num">${s.op === 'info' ? '' : inr(s.amount)}</td></tr>`).join('')}
        <tr class="tot"><td></td><td>Bill${p.paid ? ' − paid' : ''}</td><td class="num">${inr(p.bill)}${p.paid ? ' − ' + inr(p.paid) : ''}</td></tr>
        <tr class="tot big"><td></td><td>Change to khata</td><td class="num ${p.change > 0 ? 'up' : p.change < 0 ? 'down' : ''}">${p.change > 0 ? '+' : p.change < 0 ? '−' : ''}${inr(Math.abs(p.change))}</td></tr>
        ${p.before !== null && p.before !== undefined ? `<tr><td></td><td>Udhaar before → after</td><td class="num">${inr(p.before)} → <b>${inr(p.after)}</b></td></tr>` : ''}</tbody></table></div>`;
  const qs = r.questions.filter(q => q.q !== 'customer');
  $('#entryCard').innerHTML = `<h3>What Tarazu understood</h3>
    <div class="row" style="margin-bottom:8px">${engineBadge}<span class="note">confidence ${Math.round(r.confidence * 100)}%</span></div>
    ${r.people.length ? r.people.map(card).join('') : ''}
    ${r.notes.length ? `<p class="note">${r.notes.map(esc).join(' ')}</p>` : ''}
    ${qs.length ? `<div class="ask"><b>Tarazu needs to know before saving:</b>${qs.map((q, i) => `<label>${esc(q.text)} <input type="number" min="0" class="ansAmt" data-q="${q.q}" placeholder="₹"></label>`).join('')}<button class="btn sm" id="ansGo">Use these</button></div>` : ''}
    <div class="row" style="margin-top:10px"><button class="btn sm ghost" id="speakBack">🔊 ${t('readback')}</button><button class="btn sm brass" id="saveIt" ${r.people.length ? '' : 'disabled'}>${t('save')}</button></div>`;
  $$('.whoSel').forEach(sel => sel.onchange = () => { let v = sel.value; if (v === '__new') { v = (prompt('Customer name?') || '').trim(); if (!v) return; if (!S.customers.some(c => c.name === v)) S.customers.push({ id: v.toLowerCase().replace(/\W+/g, '-'), name: v, phone: '', lang: lang(), monthsAsCustomer: 0, monthlySpend: 3000, history: [], promises: [], lastReminderDaysAgo: null, remindersThisWeek: 0 }); } answers.who[sel.dataset.k] = v; runReader(false); });
  $('#ansGo')?.addEventListener('click', () => { let extra = ''; $$('.ansAmt').forEach(inp => { const v = +inp.value; if (!v) return; if (inp.dataset.q === 'pay-amount') extra += ` , ${v} diye`; else if (inp.dataset.q === 'take-amount' || inp.dataset.q === 'meaning') extra += ` , ${v} ka saman liya`; else if (inp.dataset.q === 'return-amount') extra += ` , ${v} ka wapas kiya`; }); answers.extra += extra; runReader(false); });
  $('#speakBack').onclick = () => speak(readBack(r));
  $('#saveIt').onclick = () => save(r);
}
function readBack(r) {
  const H = lang() === 'hi' || lang() === 'mr';
  return r.people.map(p => { const n = p.label && !p.label.startsWith('__') ? p.label : (H ? 'इस ग्राहक' : 'this customer'), ch = Math.abs(p.change);
    return H ? `${n}: ${p.bill} का सामान, ${p.paid} दिए। ${p.change > 0 ? ch + ' रुपये उधार बढ़ा' : p.change < 0 ? ch + ' रुपये उधार घटा' : 'उधार नहीं बदला'}। सही है?`
      : `${n}: goods worth ${p.bill}, paid ${p.paid}. ${p.change > 0 ? 'Udhaar goes up by ' + ch : p.change < 0 ? 'Udhaar goes down by ' + ch : 'No change to udhaar'}. Is that right?`; }).join(' ');
}
function speak(text) {
  if (!('speechSynthesis' in window)) { toast('This browser cannot speak'); return; }
  const u = new SpeechSynthesisUtterance(text); u.lang = SPEECH[lang()] || 'en-IN';
  const v = speechSynthesis.getVoices().find(v => v.lang === u.lang) || speechSynthesis.getVoices().find(v => v.lang.startsWith(u.lang.slice(0, 2))); if (v) u.voice = v;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
async function save(r) {
  if (r.questions.length) { toast(r.questions[0].text); SFX.warn(); return; }
  if (r.people.some(p => p.who.startsWith('__') && !answers.who[p.who])) { toast('Whose khata is this?'); SFX.warn(); return; }
  let firstType = null, n0 = S.ledger.length;
  const said = ($('#said').value || '').toLowerCase(), payMode = /upi|gpay|phonepe|paytm|online|qr/.test(said) ? 'upi' : 'cash', now = timeIST();
  for (const p of r.people) {
    const name = answers.who[p.who] || p.who, c = S.customers.find(x => x.name === name);
    // galla: goods paid on the spot are a sale in cash/UPI; the rest of the bill goes on the khata; extra money is udhaar paid back
    const onSpot = Math.min(p.bill, p.paid), toKhata = p.bill - onSpot, back = p.paid - onSpot;
    if (onSpot > 0) S.day.push({ t: now, kind: 'sale', mode: payMode, amount: onSpot, note: `${name} (spoken)` });
    if (toKhata > 0) S.day.push({ t: now, kind: 'sale', mode: 'khata', amount: toKhata, note: `${name} (spoken)` });
    if (back > 0) S.day.push({ t: now, kind: 'payment', mode: payMode, amount: back, note: `${name}, udhaar (spoken)` });
    if (p.bill > 0) { S.ledger.push({ date: SHOP.today, customer: name, type: 'credit', amount: p.bill, note: 'goods (spoken)' }); S.given += p.bill; c?.history.push({ type: 'credit', amount: p.bill, day: 0 }); firstType ??= 'credit'; }
    if (p.paid > 0) { S.ledger.push({ date: SHOP.today, customer: name, type: 'payment', amount: p.paid, note: 'paid (spoken)' }); S.back += p.paid; c?.history.push({ type: 'payment', amount: p.paid, day: 0 }); firstType ??= 'payment'; }
  }
  await rechain(); renderCust(); SFX.save(); miniScale(r.people.reduce((s, p) => s + p.change, 0) > 0 ? 'credit' : 'payment');
  r.people.forEach((p, i) => { if (p.bill > 0) setTimeout(() => onSaved('credit'), i * 500); if (p.paid > 0) setTimeout(() => onSaved('payment'), i * 500 + 350); });
  $('#entryCard').insertAdjacentHTML('beforeend', `<p class="okbar ok" style="margin-top:10px">Saved as entr${S.ledger.length - n0 > 1 ? 'ies' : 'y'} #${n0 + 1}${S.ledger.length - n0 > 1 ? '–#' + S.ledger.length : ''}, chained. Bharosa scores updated.</p>`);
  $('#saveIt').disabled = true; onChange(); dispatchEvent(new Event('tarazu:day'));
}
function setupMic() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, btn = $('#mic');
  if (!SR) { btn.addEventListener('click', () => { toast('Voice needs Chrome or Edge. Type the line instead.'); $('#said').focus(); }); return; }
  let rec = null;
  btn.addEventListener('click', () => {
    unlock();
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = SPEECH[lang()] || 'hi-IN'; rec.interimResults = true; rec.maxAlternatives = 1;
    btn.classList.add('rec'); $('#micNote').textContent = 'Listening…';
    rec.onresult = ev => { const r = [...ev.results].map(x => x[0].transcript).join(' '); $('#said').value = r; if (ev.results[ev.results.length - 1].isFinal) runReader(); };
    rec.onerror = ev => toast(ev.error === 'not-allowed' ? 'Allow the microphone to speak' : 'Could not hear clearly, try again');
    rec.onend = () => { btn.classList.remove('rec'); $('#micNote').textContent = t('mic'); rec = null; };
    rec.start();
  });
}

// ───── Stock ─────
const plans = () => STOCK.map(s => { const c = CATALOGUE.find(x => x.id === s.id); const r = forecastRange({ sales: s.sales, horizon: s.daysToSupplier + s.cycle, tag: c.tag }); return { s, c, r }; });
let P = null;
function renderStock() {
  P = P || plans();
  const max = Math.max(...P.map(p => Math.max(p.r.p90, p.s.onShelf))) * 1.1;
  $('#stockT tbody').innerHTML = P.map((p, i) => `<tr class="click ${i === S.sel.stock ? 'sel' : ''}" data-i="${i}"><td><b>${esc(p.c.name)}</b>${p.r.festival ? ` <span class="fest">${p.r.festival.name}</span>` : ''}</td><td class="num">${p.s.onShelf}</td>
    <td><div class="band" title="${p.r.p10}–${p.r.p90}, most likely ${p.r.p50}"><i style="left:${p.r.p10 / max * 100}%;width:${(p.r.p90 - p.r.p10) / max * 100}%"></i><b style="left:${p.r.p50 / max * 100}%"></b><s style="left:${p.s.onShelf / max * 100}%"></s></div><span class="note">${p.r.p10}–${p.r.p90}</span></td></tr>`).join('');
  $$('#stockT tr.click').forEach(tr => tr.onclick = () => { S.sel.stock = +tr.dataset.i; renderStock(); SFX.tick(); });
  showOrder();
}
function showOrder() {
  const p = P[S.sel.stock], base = orderAdvice({ range: p.r, onShelf: p.s.onShelf, packSize: p.c.pack, chosenPacks: 0 });
  const chosen = S.order[p.c.id] ?? base.plan;
  const a = orderAdvice({ range: p.r, onShelf: p.s.onShelf, packSize: p.c.pack, chosenPacks: chosen });
  const msg = { ok: `Inside the likely range: ${a.units} units for ${p.r.p10}–${p.r.p90} expected sales.`, sellout: `Below the 1-in-10 low (${p.r.p10}): likely to run out before the supplier comes.`, leftover: `Above the 1-in-10 high (${p.r.p90}): some stock may sit on the shelf.` }[a.verdict];
  $('#orderCard').innerHTML = `<h3>${esc(p.c.name)}</h3>
    <div class="kv"><span>Supplier comes in</span><b>${p.s.daysToSupplier} days, then every ${p.s.cycle}</b></div>
    <div class="kv"><span>Likely sales till the visit after <span id="whyStock"></span></span><b>${p.r.p10}–${p.r.p90} (most likely ${p.r.p50})</b></div>
    ${p.r.festival ? `<div class="kv"><span>Festival</span><b><span class="fest">${p.r.festival.name}, ${inDaysText(p.r.festival.inDays)}</span></b></div>` : ''}
    <div class="kv"><span>On the shelf</span><b>${p.s.onShelf}</b></div>
    <p style="margin:12px 0 6px;font-weight:700">How many ${p.c.pack}-packs to order? <span class="note">(Tarazu suggests ${base.plan}; you decide)</span></p>
    <div class="qty"><button id="qm" aria-label="Fewer">−</button><input type="number" id="qv" value="${chosen}" min="0" max="40" aria-label="Packs"><button id="qp" aria-label="More">+</button></div>
    <div class="row" style="margin-top:8px"><button class="btn sm ghost" data-q="${base.lean}">Lean ${base.lean}</button><button class="btn sm ghost" data-q="${base.plan}">Plan ${base.plan}</button><button class="btn sm ghost" data-q="${base.safe}">Safe ${base.safe}</button></div>
    <input type="range" id="qr" min="0" max="${Math.max(10, base.safe * 2)}" value="${chosen}" aria-label="Packs slider" style="margin:10px 0">
    <div class="verdict ${a.verdict}">${msg}</div>
    <p class="note" style="margin-top:10px">Your choice goes into the supplier orders below.</p>`;
  const days = p.s.daysToSupplier + p.s.cycle, last4 = p.s.sales.slice(-28);
  $('#whyStock').appendChild(whyBtn(`${p.c.name}: ${p.r.p10}–${p.r.p90}`, [['History used', `last ${p.s.sales.length} days of sales`], ['Usual day (median, last 4 weeks)', `${p.r.level.toFixed(1)} units`], ['Busiest vs quietest day', `${Math.max(...last4)} vs ${Math.min(...last4)}`], ['Days to cover', `${p.s.daysToSupplier} to supplier + ${p.s.cycle} till the next visit = ${days}`], ['Festival', p.r.festival ? `${p.r.festival.name} in ${p.r.festival.inDays} days (×${p.r.festival.lift[p.c.tag]} around it)` : 'none in this window'], ['Simulated futures', `${p.r.sims}`]],
    'Each simulated future replays real days from the history with the weekday rhythm and the week-to-week swing. 8 in 10 futures fall between the two ends of the range; the middle one is "most likely".'));
  const set = v => { S.order[p.c.id] = Math.max(0, Math.min(40, Math.round(v))); showOrder(); SFX.tick(); };
  $('#qm').onclick = () => set(chosen - 1); $('#qp').onclick = () => set(chosen + 1); $('#qv').onchange = e => set(+e.target.value); $('#qr').oninput = e => set(+e.target.value);
  $$('#orderCard [data-q]').forEach(b => b.onclick = () => set(+b.dataset.q));
  dispatchEvent(new Event('tarazu:plan'));
}
function planPacks() { P = P || plans(); const o = {}; P.forEach(q => { o[q.c.id] = S.order[q.c.id] ?? orderAdvice({ range: q.r, onShelf: q.s.onShelf, packSize: q.c.pack, chosenPacks: 0 }).plan; }); return o; }

// ───── Udhaar + Bharosa ─────
function ring(score, band) { const c = band === 'trusted' ? '#1e7a4c' : band === 'watch' ? '#b07a1f' : '#c8412b', r = 26, L = 2 * Math.PI * r; return `<svg class="ring" viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#efe5d4" stroke-width="7"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${L * score / 100} ${L}" transform="rotate(-90 32 32)"/><text x="32" y="38" text-anchor="middle" font-family="Space Grotesk" font-weight="800" font-size="18" fill="#1e2230">${score}</text></svg>`; }
function renderCust() {
  const rows = S.customers.map(c => ({ c, b: bharosa(c) })).sort((a, b) => b.b.outstanding - a.b.outstanding);
  $('#custT tbody').innerHTML = rows.map(({ c, b }) => `<tr class="click ${S.sel.cust === c.id ? 'sel' : ''}" data-id="${c.id}"><td><b>${esc(c.name)}</b></td><td class="num">${inr(b.outstanding)}</td><td><span class="band-t ${b.band}">${b.score} · ${b.band}</span></td></tr>`).join('');
  $$('#custT tr.click').forEach(tr => tr.onclick = () => showCust(tr.dataset.id));
  if (!S.sel.cust) showCust(rows[0].c.id); else showCust(S.sel.cust);
}
function showCust(id) {
  S.sel.cust = id; $$('#custT tr.click').forEach(tr => tr.classList.toggle('sel', tr.dataset.id === id));
  const c = S.customers.find(x => x.id === id), b = bharosa(c);
  const gate = reminderAllowed({ now: new Date(), lastSentDaysAgo: c.lastReminderDaysAgo, sentThisWeek: c.remindersThisWeek, festivalToday: !!festivalOn(SHOP.today) });
  const text = reminderText(c.lang, c.name.split(' ')[0], b.outstanding, SHOP.name);
  $('#custCard').innerHTML = `<div class="cust">${ring(b.score, b.band)}<div><h3 style="margin:0">${esc(c.name)}</h3><span class="band-t ${b.band}">${b.band}</span> · <span class="note">customer for ${c.monthsAsCustomer} months</span></div></div>
    <div class="kv" style="margin-top:12px"><span>Owes now</span><b>${inr(b.outstanding)}</b></div>
    <div class="kv"><span>Safe to give more udhaar, up to</span><b>${inr(b.limit)}</b></div>
    <p style="font-weight:700;margin:12px 0 4px">Why this score <span id="whyB"></span></p>
    <ul class="why">${b.reasons.map(r => `<li><span class="p ${r.pts >= 0 ? 'g' : 'b'}">${r.pts >= 0 ? '+' : ''}${r.pts}</span><span>${esc(r.text)}</span></li>`).join('')}</ul>
    ${b.outstanding > 0 ? `<p style="font-weight:700;margin:14px 0 6px">Reminder, in ${esc(c.name.split(' ')[0])}'s language</p><div class="msg" ${c.lang === 'ur' ? 'dir="rtl"' : ''}>${esc(text)}</div>
    <div class="gate ${gate.ok ? 'ok' : 'no'}" style="margin-top:8px">${gate.ok ? '✓ ' : '⏸ '}${esc(gate.why)}</div>
    <div class="row" style="margin-top:10px">${gate.ok ? `<a class="btn sm brass" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text)}" id="sendRem">Open in WhatsApp</a>` : `<button class="btn sm ghost" disabled>Held: ${esc(gate.code.replace('_', ' ').toLowerCase())}</button>`}</div>
    <p class="note" style="margin-top:6px">Rules: 9 AM to 9 PM only, at most twice a week, 3 days apart, never on a festival day, and only after you tap.</p>` : '<p class="okbar ok" style="margin-top:12px">Nothing pending. No reminder needed.</p>'}`;
  $('#whyB').appendChild(whyBtn(`${c.name}: ${b.score}`, [['Start', '50'], ...b.reasons.map(r => [r.text, (r.pts >= 0 ? '+' : '') + r.pts]), ['Safe extra udhaar', `${b.band === 'trusted' ? '80' : b.band === 'watch' ? '40' : '10'}% of a usual month (₹${c.monthlySpend.toLocaleString('en-IN')})`]],
    'Only this customer\'s own history at this shop is used: no caste, religion, address or phone data. 75+ is trusted, 50–74 watch, under 50 careful.'));
  $('#sendRem')?.addEventListener('click', () => { c.lastReminderDaysAgo = 0; c.remindersThisWeek++; setTimeout(() => showCust(id), 400); });
}

// ───── Pakka khata + passbook ─────
async function rechain() {
  S.chained = await chain(S.ledger); S.tampered = false; renderLedger(); await check(false); renderPass();
}
function renderLedger(badAt = null) {
  $('#ledT tbody').innerHTML = S.chained.map(e => `<tr class="${badAt && e.n >= badAt ? 'bad' : ''}"><td>${e.n}</td><td>${esc(e.customer)} <span class="pill ${e.type}" style="font-size:10px">${e.type}</span></td><td class="num">${e.amount.toLocaleString('en-IN')}</td><td class="hash">${e.hash.slice(0, 10)}…</td></tr>`).join('');
}
async function check(sound = true) {
  const r = await verify(S.chained);
  $('#chainStatus').innerHTML = r.ok ? `<div class="okbar ok">✓ All ${S.chained.length} entries match their fingerprints. Nobody has changed this khata.</div>` : `<div class="okbar no">✗ Entry #${r.at} was changed after it was written. Every entry from #${r.at} on no longer matches.</div>`;
  renderLedger(r.ok ? null : r.at); if (sound) r.ok ? SFX.save() : SFX.warn();
  return r;
}
function initPakkaButtons() {
  $('#verifyBtn').onclick = () => check();
  $('#tamperBtn').onclick = async () => {
    if (!S.tampered) { S.chained[1] = { ...S.chained[1], amount: 95 }; S.tampered = true; $('#tamperBtn').textContent = 'Undo the change'; toast('Entry #2 changed from ₹950 to ₹95, quietly'); renderLedger(); await check(); }
    else { $('#tamperBtn').textContent = 'Try to change entry #2'; await rechain(); toast('Back to the real khata'); }
  };
  $('#csvBtn').onclick = () => {
    const rows = [['#', 'date', 'customer', 'type', 'amount', 'note', 'prev_hash', 'hash'], ...S.chained.map(e => [e.n, e.date, e.customer, e.type, e.amount, e.note || '', e.prev, e.hash])];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'tarazu-khata.csv'; a.click();
  };
}
function renderPass() {
  const pb = passbook({ months: MONTHS, ...shopUdhaar() });
  const ang = (pb.score - 300) / 600 * Math.PI, x = 130 - 100 * Math.cos(ang), y = 120 - 100 * Math.sin(ang);
  const max = Math.max(...MONTHS.map(m => m.sales));
  $('#passCard').innerHTML = `<h3>Dukaan passbook</h3><p class="note">The shop's own credit summary, from its khata, for a bank or NBFC.</p>
    <svg class="gauge" viewBox="0 0 260 140" aria-label="Passbook score ${pb.score} of 900"><path d="M30 120 A100 100 0 0 1 230 120" fill="none" stroke="#efe5d4" stroke-width="16" stroke-linecap="round"/>
    <path d="M30 120 A100 100 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="#1e7a4c" stroke-width="16" stroke-linecap="round"/><text x="130" y="108" text-anchor="middle" font-family="Space Grotesk" font-weight="800" font-size="34" fill="#1e2230">${pb.score}</text><text x="130" y="128" text-anchor="middle" font-family="IBM Plex Mono" font-size="10" fill="#7a7163">OUT OF 900</text></svg>
    <svg viewBox="0 0 270 70" style="width:100%;margin:6px 0" aria-label="Monthly sales">${MONTHS.map((m, i) => `<rect x="${i * 30 + 4}" y="${58 - m.sales / max * 50}" width="22" height="${m.sales / max * 50}" rx="3" fill="${i >= MONTHS.length - 3 ? '#b07a1f' : '#e2d3b8'}"/><text x="${i * 30 + 15}" y="68" font-size="8" text-anchor="middle" fill="#7a7163">${m.label}</text>`).join('')}</svg>
    <ul class="why">${pb.reasons.map(r => `<li><span class="p ${r.good ? 'g' : 'b'}">${r.pts >= 0 ? '+' : ''}${r.pts}</span><span>${esc(r.text)}</span></li>`).join('')}</ul>
    <div class="kv" style="margin-top:10px"><span>Score worked out from <span id="whyPass"></span></span><b>500 + reasons</b></div>
    <div class="kv"><span>Average monthly sales</span><b>${inr(pb.avgMonthlySales)}</b></div>
    <div class="kv"><span>Working capital a lender could consider</span><b>${inr(pb.suggestedWorkingCapital)}</b></div>
    <label class="toggle" style="margin-top:12px"><input type="checkbox" id="share"> Share this passbook with a lender</label>
    <div id="shareNote" class="note"></div>`;
  const u = shopUdhaar();
  $('#whyPass').appendChild(whyBtn(`Dukaan passbook: ${pb.score}`, [['Start', '500'], ...pb.reasons.map(r => [r.text, (r.pts >= 0 ? '+' : '') + r.pts]), ['Udhaar given (90 days)', '₹' + u.given.toLocaleString('en-IN')], ['Udhaar collected (90 days)', '₹' + u.collected.toLocaleString('en-IN')], ['Capped to', '300–900']],
    'Every input comes from the shop\'s own chained khata, so a lender can check it against the fingerprints. Working capital shown = about 35% of an average month\'s sales.'));
  $('#share').onchange = e => { $('#shareNote').textContent = e.target.checked ? 'Shared view ready: only this summary and the chain fingerprint are shared, never customer names.' : ''; };
}
setTimeout(initPakkaButtons, 0);
