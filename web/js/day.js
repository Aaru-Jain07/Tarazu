// The rest of the shop's day in the demo: WhatsApp orders, "Paisa aaya?", supplier orders, supplier bill → stock,
// galla closing and GST. All maths comes from dukaan.js; this file only draws and wires the screens.
import { lang, SPEECH } from './i18n.js';
import { SFX } from './audio.js';
import { soFar, timeIST } from './clock.js';
import { gstBill, gstSplit, gstPeriod, SCHEMES, parseOrder, orderReply, parseScreenshotText, checkPayment, parseBankSms, gallaClose, spokenAmount, NOTES, supplierOrders, parseSupplierBill } from './dukaan.js';
import { SHOP, CATALOGUE, STOCK, MONTHS_SO_FAR, REF, SUPPLIERS, GST_SETUP, INBOX, USED_REFS, ORDERS_IN, SAMPLE_BILL, DAY } from './shop.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const inr = n => '₹' + (Math.round(n * 100) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const now = () => timeIST();
const cat = id => CATALOGUE.find(c => c.id === id);
const reveal = sel => { if (innerWidth < 760) $(sel)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
let A, S;

// shelf counts: forecast items live in STOCK (the Stock tab reads them), the rest in S.shelf
const shelf = id => STOCK.find(x => x.id === id)?.onShelf ?? S.shelf[id] ?? 0;
const addShelf = (id, n) => { const st = STOCK.find(x => x.id === id); if (st) st.onShelf = Math.max(0, st.onShelf + n); else S.shelf[id] = Math.max(0, (S.shelf[id] ?? 0) + n); };
const custNames = () => S.customers.map(c => c.name);
const customer = name => S.customers.find(c => c.name === name);
function writeKhata(name, type, amount, note) {
  S.ledger.push({ date: SHOP.today, customer: name, type, amount, note });
  const c = customer(name); c?.history.push({ type, amount, day: 0 });
  if (type === 'credit') S.given += amount; if (type === 'payment') S.back += amount;
}
async function after(kind) { await A.rechain(); A.renderCust(); A.onChange(); if (kind) A.onSaved(kind); renderDay(); renderGst(); }

// voice in, for the order and galla boxes
function listen(btn, onText) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  btn.addEventListener('click', () => {
    if (!SR) { A.toast('Voice needs Chrome or Edge. Type it instead.'); return; }
    const rec = new SR(); rec.lang = SPEECH[lang()] || 'hi-IN'; btn.classList.add('rec');
    rec.onresult = ev => onText([...ev.results].map(x => x[0].transcript).join(' '));
    rec.onerror = () => A.toast('Could not hear clearly, try again'); rec.onend = () => btn.classList.remove('rec'); rec.start();
  });
}
// reading a photo: Tesseract.js, loaded only when someone uploads a picture
async function ocr(file, note) {
  if (!window.Tesseract) {
    note.textContent = 'Loading the reader…';
    await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'; s.onload = res; s.onerror = () => rej(new Error('offline')); document.head.appendChild(s); });
  }
  const r = await window.Tesseract.recognize(file, 'eng', { logger: m => { if (m.status === 'recognizing text') note.textContent = `Reading the photo… ${Math.round(m.progress * 100)}%`; } });
  return r.data.text;
}

export function initDay(api) {
  A = api; S = api.S;
  S.shelf = Object.fromEntries(CATALOGUE.filter(c => c.shelf !== undefined).map(c => [c.id, c.shelf]));
  S.inbox = INBOX.map(m => ({ ...m })); S.used = [...USED_REFS]; S.bills = []; S.scheme = GST_SETUP.scheme; S.supLang = {}; S.delivered = new Set();
  initOrders(); initPaisa(); initBill(); initGalla();
  addEventListener('tarazu:plan', renderSup); addEventListener('tarazu:day', () => { renderDay(); renderGst(); });
  renderSup(); renderDay(); renderGst();
}

// ───────────────────────── WhatsApp orders ─────────────────────────
let O = null;
function initOrders() {
  renderChat();
  $('#orderChat').addEventListener('click', e => { const b = e.target.closest('.bubble-o'); if (!b) return; const o = ORDERS_IN[+b.dataset.i]; O = { idx: +b.dataset.i, ...readOrder(o.text, o.from) }; $('#orderText').value = o.text; renderOrder(); SFX.tick(); reveal('#orderBill'); });
  $('#orderRead').onclick = () => { const t = $('#orderText').value.trim(); if (!t) return; O = { idx: null, ...readOrder(t, null) }; renderOrder(); };
  listen($('#orderMic'), t => { $('#orderText').value = t; O = { idx: null, ...readOrder(t, null) }; renderOrder(); });
}
const readOrder = (text, from) => parseOrder(text, { catalogue: CATALOGUE, customers: custNames(), from, shelf });
function renderChat() {
  $('#orderChat').innerHTML = ORDERS_IN.map((o, i) => `<button class="bubble-o ${S.delivered.has(i) ? 'done' : ''}" data-i="${i}"><b>${esc(o.from)}</b><span class="t">${o.at}${S.delivered.has(i) ? ' · ✓ delivered' : ''}</span>
    <span class="msg-t">${o.voice ? '<span class="vn">🎤 voice note · 0:07</span> ' : ''}${esc(o.text)}</span></button>`).join('');
}
function billHTML(lines, scheme) {
  const b = gstBill(lines, scheme);
  return `<div class="gstbill"><div class="gb-h">${esc(b.header)}</div>
    ${b.showTax ? `<table class="mini-t"><thead><tr><th>GST</th><th class="num">Taxable value</th><th class="num">CGST</th><th class="num">SGST</th></tr></thead><tbody>${b.rates.map(r => `<tr><td>${r.rate}%</td><td class="num">${inr(r.taxable)}</td><td class="num">${inr(r.cgst)}</td><td class="num">${inr(r.sgst)}</td></tr>`).join('')}</tbody></table><p class="note">Prices are MRP: the GST shown is already inside them (${inr(b.taxInside)} in all).</p>`
    : scheme === 'composition' ? `<p class="note">Composition shop: no GST is charged on this bill. The shop pays 1% of its taxable sales itself.</p>` : `<p class="note">Shop not registered for GST: no GST on this memo.</p>`}</div>`;
}
function renderOrder() {
  if (!O) return;
  const total = O.lines.reduce((s, l) => s + l.amount, 0);
  const qs = O.questions.filter(q => !(q.q === 'customer' && O.customer) && !(q.q === 'mode' && O.mode) && q.q !== 'stock');
  const done = O.idx !== null && S.delivered.has(O.idx);
  $('#orderBill').innerHTML = `<h3>Packing list and bill</h3>
    <div class="row"><label>Customer <select id="oWho"><option value="">choose…</option>${custNames().map(n => `<option ${n === O.customer ? 'selected' : ''}>${esc(n)}</option>`).join('')}<option value="Walk-in" ${O.customer === 'Walk-in' ? 'selected' : ''}>Walk-in</option></select></label>
      <div class="seg" id="oMode">${['khata', 'cash', 'upi'].map(m => `<button class="${O.mode === m ? 'on' : ''}" data-m="${m}">${m === 'upi' ? 'UPI' : m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div></div>
    ${O.delivery ? '<p class="note">🛵 Home delivery asked</p>' : ''}
    <table class="calc olines"><tbody>${O.lines.map((l, i) => `<tr><td>${esc(l.name)}<div class="note">said "${esc(l.said)}"${l.assumed ? ' · quantity not said, 1 assumed' : ''}${l.loose ? ' · loose weight' : ''} · GST ${l.gst}%</div>${l.short ? `<div class="warn-t">Only ${shelf(l.id)} on the shelf</div>` : ''}</td>
      <td><div class="qty sm"><button data-d="-1" data-i="${i}">−</button><span>${l.packs}</span><button data-d="1" data-i="${i}">+</button></div></td><td class="num">${inr(l.amount)}</td><td><button class="x" data-x="${i}" aria-label="Remove">✕</button></td></tr>`).join('')}
      <tr class="tot big"><td>Total</td><td></td><td class="num">${inr(total)}</td><td></td></tr></tbody></table>
    ${qs.length ? `<div class="ask">${qs.map(q => q.q === 'item' ? `<label>${esc(q.text)} <select class="oMap" data-raw="${esc(q.raw)}"><option value="">not stocked</option>${CATALOGUE.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>` : `<div>${esc(q.text)}</div>`).join('')}</div>` : ''}
    ${billHTML(O.lines, S.scheme)}
    <div class="row" style="margin-top:12px"><button class="btn sm brass" id="oDone" ${done || !O.lines.length ? 'disabled' : ''}>${done ? '✓ Handed over' : 'Packed and handed over'}</button>
      <a class="btn sm ghost" id="oReply" target="_blank" rel="noopener">Send bill on WhatsApp</a></div>
    <p class="note" style="margin-top:6px">Handing over takes the items off the shelf, adds the sale to today's galla and, for khata orders, writes the udhaar.</p>`;
  $('#oReply').href = 'https://wa.me/?text=' + encodeURIComponent(orderReply({ ...O, total }, SHOP.name));
  $('#oWho').onchange = e => { O.customer = e.target.value || null; renderOrder(); };
  $$('#oMode button').forEach(b => b.onclick = () => { O.mode = b.dataset.m; renderOrder(); SFX.tick(); });
  $$('.olines .qty button').forEach(b => b.onclick = () => { const l = O.lines[+b.dataset.i]; l.packs = Math.max(0, Math.round((l.packs + +b.dataset.d) * 100) / 100); l.amount = Math.round(l.packs * l.price); l.short = Math.max(0, Math.ceil(l.packs) - shelf(l.id)); if (!l.packs) O.lines.splice(+b.dataset.i, 1); renderOrder(); });
  $$('.olines .x').forEach(b => b.onclick = () => { O.lines.splice(+b.dataset.x, 1); renderOrder(); });
  $$('.oMap').forEach(sel => sel.onchange = () => { const c = cat(sel.value); if (!c) return; const n = parseFloat((sel.dataset.raw.match(/\d+(\.\d+)?/) || ['1'])[0]); O.lines.push({ id: c.id, name: c.name, packs: n, said: sel.dataset.raw, price: c.price, amount: Math.round(n * c.price), gst: c.gst, hsn: c.hsn, short: 0 }); O.questions = O.questions.filter(q => q.raw !== sel.dataset.raw); renderOrder(); });
  $('#oDone').onclick = () => handOver(total);
}
async function handOver(total) {
  if (!O.customer) { A.toast('Whose order is this?'); SFX.warn(); return; }
  if (!O.mode) { A.toast('Khata, cash or UPI?'); SFX.warn(); return; }
  if (O.mode === 'khata' && O.customer === 'Walk-in') { A.toast('A walk-in customer has no khata'); SFX.warn(); return; }
  O.lines.forEach(l => addShelf(l.id, -Math.ceil(l.packs)));
  S.day.push({ t: now(), kind: 'sale', mode: O.mode, amount: total, note: `WhatsApp order: ${O.customer}` });
  if (O.mode === 'khata') writeKhata(O.customer, 'credit', total, 'WhatsApp order');
  S.bills.push({ no: S.bills.length + 1, at: now(), customer: O.customer, lines: O.lines.map(l => ({ ...l })), total, scheme: S.scheme, mode: O.mode });
  if (O.idx !== null) S.delivered.add(O.idx);
  SFX.save(); A.toast(`Handed over · ${inr(total)} ${O.mode === 'khata' ? 'on ' + O.customer.split(' ')[0] + "'s khata" : 'by ' + O.mode.toUpperCase()}`);
  renderChat(); renderOrder(); A.renderStock(); await after('credit');
}

// ───────────────────────── Paisa aaya? ─────────────────────────
const SHOTS = [
  { who: "Joseph D'Souza", app: 'GPay', c: '#1a73e8', amount: 640, ref: REF.joseph, status: 'success', at: soFar('16:47') },
  { who: 'Ravi Kumar', app: 'PhonePe', c: '#5f259f', amount: 1500, ref: REF.ravi, status: 'success', at: soFar('15:51') },
  { who: 'Meena Patil', app: 'Paytm', c: '#00b9f1', amount: 800, ref: REF.old, status: 'success', at: 'Yesterday' },
  { who: 'Lakshmi Iyer', app: 'GPay', c: '#1a73e8', amount: 950, ref: REF.fake, status: 'success', at: soFar('17:20') },
  { who: 'Ravi Kumar', app: 'PhonePe', c: '#5f259f', amount: 400, ref: REF.pending, status: 'pending', at: soFar('17:31') },
  { who: 'Iqbal Shaikh', say: '"Bhai, ₹1,200 ki request bheji hai, accept kar lo"', amount: 1200, at: soFar('17:02') },
  { who: 'Unknown caller', say: '"Sir, cashback of ₹2,000: enter your UPI PIN to receive it"', amount: 2000, pinTrap: true },
];
let lastClaim = null;
function initPaisa() {
  $('#shots').innerHTML = SHOTS.map((s, i) => s.say ? `<button class="shot say" data-i="${i}"><span class="who">${esc(s.who)}</span><span class="said">${esc(s.say)}</span></button>`
    : `<button class="shot" data-i="${i}" style="--app:${s.c}"><span class="app">${s.app}</span><span class="st ${s.status}">${s.status === 'pending' ? '⏳ Pending' : '✓ Paid'}</span><b>₹${s.amount.toLocaleString('en-IN')}</b><span class="to">to LAXMI KIRANA</span><span class="ref">UPI ref ${s.ref}</span><span class="who">${esc(s.who.split(' ')[0])} · ${s.at}</span></button>`).join('');
  $('#shots').addEventListener('click', e => { const b = e.target.closest('.shot'); if (!b) return; const s = SHOTS[+b.dataset.i]; $$('.shot').forEach(x => x.classList.toggle('sel', x === b)); runCheck({ amount: s.amount, ref: s.ref || null, name: s.who, at: /\d/.test(s.at || '') ? s.at : null, status: s.status || null, pinTrap: !!s.pinTrap }); reveal('#payVerdict'); });
  $('#pWho').innerHTML = '<option value="">—</option>' + custNames().map(n => `<option>${esc(n)}</option>`).join('');
  $('#pCheck').onclick = () => { const amount = +$('#pAmt').value; if (!amount) { A.toast('Type the amount'); return; } runCheck({ amount, ref: ($('#pRef').value || '').replace(/\D/g, '') || null, name: $('#pWho').value || null, at: now() }); };
  $('#pShot').onchange = async e => { const f = e.target.files[0]; if (!f) return; const note = $('#pOcr');
    try { const text = await ocr(f, note); const r = parseScreenshotText(text); note.textContent = r.amount ? `Read: ₹${r.amount}${r.ref ? ', ref ' + r.ref : ', no ref found'}${r.status ? ', ' + r.status : ''}. Check the numbers.` : 'Could not find an amount in that picture. Type it instead.';
      if (r.amount) $('#pAmt').value = r.amount; if (r.ref) $('#pRef').value = r.ref; if (r.amount) runCheck({ amount: r.amount, ref: r.ref, status: r.status, pinTrap: r.pinTrap, name: $('#pWho').value || null, at: now() }); }
    catch { note.textContent = 'The photo reader needs the internet the first time. Type the amount and ref instead.'; } };
  $('#smsAdd').onclick = () => { const t = $('#smsText').value.trim(); if (!t) return; const m = parseBankSms(t); if (!m.amount) { A.toast('No amount found in that message'); return; } S.inbox.push({ at: now(), from: 'pasted', text: t }); $('#smsText').value = ''; renderInbox(); A.toast('Message added'); };
  renderInbox();
}
function renderInbox() {
  $('#inbox').innerHTML = S.inbox.map(parseBankSms).reverse().map(m => `<div class="sms ${m.kind}"><div class="row" style="justify-content:space-between"><span class="pill ${m.kind === 'credit' ? 'payment' : m.kind === 'request' ? 'credit' : 'sale'}">${m.kind === 'credit' ? 'money in' : m.kind === 'request' ? 'request to pay' : m.kind}</span><span class="note">${m.at || ''}</span></div>
    <div><b>${m.amount ? inr(m.amount) : ''}</b> ${m.name ? 'from ' + esc(m.name) : ''} ${m.ref ? `<span class="hash">ref ${m.ref}${S.used.includes(m.ref) ? ' · on khata' : ''}</span>` : ''}</div></div>`).join('');
}
function runCheck(claim) {
  lastClaim = claim;
  const r = checkPayment(claim, S.inbox, S.used), ok = r.status === 'verified' || r.status === 'likely';
  const who = claim.name && customer(claim.name) ? claim.name : '';
  $('#payVerdict').innerHTML = `<h3>Paisa aaya?</h3><div class="verdict-b ${r.tone}"><div class="big-i">${r.tone === 'ok' ? '✓' : r.tone === 'warn' ? '⏳' : '✗'}</div><div><b>${esc(r.title)}</b><p>${esc(r.advice)}</p></div></div>
    ${r.sms ? `<div class="quote-sms">Bank message ${r.sms.at ? 'at ' + r.sms.at : ''}: "${esc(r.sms.text)}"</div>` : ''}
    ${ok ? `<div class="row" style="margin-top:10px"><label>Customer <select id="vWho"><option value="">choose…</option>${custNames().map(n => `<option ${n === who ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <button class="btn sm brass" id="vMark">Mark ${inr(r.sms.amount)} paid on the khata</button></div>` : ''}
    <p class="note" style="margin-top:10px">Rule: only the bank's own message (or the soundbox) counts as money received. A screenshot is a claim, not proof.</p>`;
  r.tone === 'ok' ? SFX.save() : SFX.warn();
  $('#vMark')?.addEventListener('click', async () => {
    const name = $('#vWho').value; if (!name) { A.toast('Whose payment is it?'); return; }
    if (r.sms.ref && S.used.includes(r.sms.ref)) { A.toast('Already on the khata'); return; }
    if (r.sms.ref) S.used.push(r.sms.ref);
    writeKhata(name, 'payment', r.sms.amount, `UPI ref ${r.sms.ref || ''}`);
    S.day.push({ t: r.sms.at || now(), kind: 'payment', mode: 'upi', amount: r.sms.amount, note: `${name}, udhaar (UPI checked)` });
    A.toast(`${inr(r.sms.amount)} marked paid on ${name.split(' ')[0]}'s khata`); renderInbox(); runCheck(lastClaim); await after('payment');
  });
}

// ───────────────────────── supplier orders (Stock tab) ─────────────────────────
function renderSup() {
  const plan = A.planPacks(), orders = supplierOrders(plan, SUPPLIERS.map(s => ({ ...s, lang: S.supLang[s.id] || s.lang })), CATALOGUE, SHOP);
  $('#supOrders').innerHTML = orders.length ? orders.map(o => `<div class="sup"><div class="row" style="justify-content:space-between"><b>${esc(o.supplier.name)}</b>
      <select class="supLang" data-s="${o.supplier.id}" aria-label="Message language">${[['hi', 'Hindi'], ['mr', 'Marathi'], ['en', 'English']].map(([k, v]) => `<option value="${k}" ${o.supplier.lang === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      <pre class="msg">${esc(o.text)}</pre><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(o.text)}">Open in WhatsApp</a></div>`).join('')
    : '<p class="note">Nothing to order right now.</p>';
  $$('.supLang').forEach(s => s.onchange = () => { S.supLang[s.dataset.s] = s.value; renderSup(); });
}

// ───────────────────────── supplier's bill → stock ─────────────────────────
let B = null;
function initBill() {
  $('#billPhoto').textContent = SAMPLE_BILL;
  $('#billSample').onclick = () => { B = parseSupplierBill(SAMPLE_BILL, CATALOGUE); B.src = 'sample'; renderBill(); SFX.tick(); reveal('#billOut'); };
  $('#billRead').onclick = () => { const t = $('#billText').value.trim(); if (!t) return; B = parseSupplierBill(t, CATALOGUE); renderBill(); };
  $('#billFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; const note = $('#billOcr');
    try { const text = await ocr(f, note); $('#billText').value = text; $('#billText').closest('details').open = true; B = parseSupplierBill(text, CATALOGUE); note.textContent = `Read ${B.lines.length} line${B.lines.length === 1 ? '' : 's'} from the photo. Check them before adding to stock; fix the text below and press Read if needed.`; renderBill(); }
    catch { note.textContent = 'The photo reader needs the internet the first time. Paste the bill text instead.'; } };
}
function renderBill() {
  if (!B) return;
  const tot = B.total === null ? '<div class="okbar">No total found on the bill. Check the lines yourself.</div>' : B.totalOk ? `<div class="okbar ok">✓ Lines add up to the bill total, ${inr(B.total)}.</div>` : `<div class="okbar no">✗ Lines add up to ${inr(B.linesSum)} but the bill says ${inr(B.total)}. A line was missed or the total is wrong: ask the supplier.</div>`;
  const itc = B.lines.reduce((s, l) => s + gstSplit(l.amount, l.gst).tax, 0);
  $('#billOut').innerHTML = `<h3>${esc(B.supplier || 'Supplier bill')}</h3><p class="note">${B.billNo ? 'Bill ' + esc(B.billNo) : ''}${B.date ? ' · ' + esc(B.date) : ''}${B.gstin ? ' · GSTIN ' + esc(B.gstin) : ''}</p>${tot}
    <table class="calc"><thead><tr><th>Item</th><th class="num">Units</th><th class="num">Cost / unit</th><th class="num">Your MRP</th><th class="num">Margin</th></tr></thead><tbody>
    ${B.lines.map((l, i) => { const m = B.margin[i]; return `<tr><td>${esc(l.name)}${l.check ? '' : '<div class="warn-t">qty × rate ≠ amount</div>'}</td><td class="num"><input type="number" class="bQty" data-i="${i}" value="${l.units}" min="0" style="width:64px"></td><td class="num">${inr(m.cost)}</td><td class="num">${inr(m.mrp)}</td><td class="num ${m.marginPct < 8 ? 'up' : ''}">${m.marginPct}%</td></tr>`; }).join('')}</tbody></table>
    ${B.unmatched.length ? `<div class="ask"><b>Not in your item list:</b>${B.unmatched.map(u => `<div class="note">${esc(u)}</div>`).join('')}<div class="note">Add these items to the shop first, or skip them.</div></div>` : ''}
    <div class="kv"><span>Bill amount</span><b>${inr(B.total ?? B.linesSum)}</b></div>
    ${S.scheme === 'regular' ? `<div class="kv"><span>GST on this bill you can set off (ITC)</span><b>${inr(itc)}</b></div>` : S.scheme === 'composition' ? '<p class="note">Composition shops cannot claim back GST paid on purchases.</p>' : ''}
    ${B.margin.some(m => m.marginPct < 8) ? '<p class="note">Red margin: under 8%, the supplier\'s rate has gone up or your MRP is too low.</p>' : ''}
    <div class="seg" id="bPay" style="margin-top:10px"><button data-p="credit" class="on">On credit (pay later)</button><button data-p="cash">Paid cash from galla</button></div>
    <div class="row" style="margin-top:10px"><button class="btn sm brass" id="bAdd" ${B.added ? 'disabled' : ''}>${B.added ? '✓ Added to stock' : 'Add to stock'}</button></div>`;
  let pay = 'credit';
  $$('#bPay button').forEach(b => b.onclick = () => { pay = b.dataset.p; $$('#bPay button').forEach(x => x.classList.toggle('on', x === b)); });
  $$('.bQty').forEach(inp => inp.onchange = () => { B.lines[+inp.dataset.i].units = Math.max(0, Math.round(+inp.value)); });
  $('#bAdd').onclick = async () => {
    B.lines.forEach(l => addShelf(l.id, l.units)); B.added = true;
    const amt = B.total ?? B.linesSum;
    if (pay === 'cash') S.day.push({ t: now(), kind: 'supplier', mode: 'cash', amount: amt, note: `${B.supplier || 'Supplier'} bill ${B.billNo || ''}` });
    else S.payables = (S.payables || 0) + amt;
    A.toast(`${B.lines.reduce((s, l) => s + l.units, 0)} units added to stock${pay === 'cash' ? ', paid from the galla' : `, ${inr(amt)} owed to the supplier`}`); SFX.save();
    renderBill(); A.renderStock(); await after('credit');
  };
}

// ───────────────────────── galla closing ─────────────────────────
function initGalla() {
  $('#notes').innerHTML = NOTES.map(n => `<label class="note-c"><span>₹${n}</span><input type="number" min="0" data-n="${n}" placeholder="0"></label>`).join('') + '<div class="kv"><span>Counted</span><b id="notesSum">₹0</b></div>';
  $('#notes').addEventListener('input', () => { const t = $$('#notes input').reduce((s, i) => s + (+i.value || 0) * +i.dataset.n, 0); $('#notesSum').textContent = inr(t); $('#gallaSaid').value = t ? String(t) : ''; });
  $('#gallaGo').onclick = () => closeGalla();
  $('#gallaSaid').addEventListener('keydown', e => { if (e.key === 'Enter') closeGalla(); });
  $('#gallaEx').onclick = () => { $('#gallaSaid').value = $('#gallaEx').textContent; closeGalla(); };
  listen($('#gallaMic'), t => { $('#gallaSaid').value = t; closeGalla(); });
}
function renderDay() {
  const ev = [...S.day].sort((a, b) => a.t.localeCompare(b.t));
  const sign = e => e.kind === 'supplier' || e.kind === 'expense' ? '−' : '+';
  $('#dayList').innerHTML = ev.map(e => `<div class="ev ${e.mode}"><span class="t">${e.t}</span><span class="n">${esc(e.note)}</span><span class="pill ${e.mode === 'cash' ? 'sale' : e.mode === 'upi' ? 'payment' : 'credit'}">${e.mode}</span><span class="num">${sign(e)}${inr(e.amount)}</span></div>`).join('');
  if ($('#gallaOut').innerHTML) closeGalla(true);
}
function closeGalla(quiet = false) {
  const said = $('#gallaSaid').value.trim(), counted = said ? spokenAmount(said) : null;
  const g = gallaClose({ opening: DAY.opening, events: S.day, counted });
  $('#gallaOut').innerHTML = `<table class="calc" style="margin-top:10px"><tbody>${g.rows.map(([l, v, s]) => `<tr><td class="op">${s}</td><td>${l}</td><td class="num">${inr(v)}</td></tr>`).join('')}
    <tr class="tot big"><td></td><td>Cash that should be in the galla</td><td class="num">${inr(g.expected)}</td></tr>
    ${counted !== null ? `<tr><td></td><td>You counted</td><td class="num">${inr(counted)}</td></tr><tr class="tot"><td></td><td>${g.diff === 0 ? 'Matches' : g.diff < 0 ? 'Short' : 'Extra'}</td><td class="num ${g.diff < 0 ? 'up' : g.diff > 0 ? 'down' : ''}">${g.diff === 0 ? '✓' : inr(Math.abs(g.diff))}</td></tr>` : ''}</tbody></table>
    <div class="kv"><span>UPI today (in the bank, not the drawer)</span><b>${inr(g.upi)}</b></div><div class="kv"><span>Goods given on khata today (not money yet)</span><b>${inr(g.khata)}</b></div>
    ${g.hints.map(h => `<div class="gate ${h.tone === 'ok' ? 'ok' : 'no'}" style="margin-top:8px">${esc(h.text)}</div>`).join('')}
    ${counted !== null ? `<div class="row" style="margin-top:10px"><button class="btn sm brass" id="gClose" ${S.closed ? 'disabled' : ''}>${S.closed ? '✓ Day closed' : 'Close the day and write it in the khata'}</button></div>` : '<p class="note" style="margin-top:8px">Say or count the cash to compare.</p>'}`;
  if (counted === null && said && !quiet) A.toast('No amount heard. Say it like "galle mein 4,290 hai"');
  if (counted !== null && !quiet) g.diff === 0 ? SFX.save() : SFX.warn();
  $('#gClose')?.addEventListener('click', async () => { S.closed = true; S.ledger.push({ date: SHOP.today, customer: 'Galla closing', type: 'close', amount: counted, note: `expected ${g.expected}, ${g.diff === 0 ? 'matched' : (g.diff < 0 ? 'short ' : 'extra ') + Math.abs(g.diff)}` }); A.toast('Day closed and chained into the khata'); closeGalla(true); await A.rechain(); });
}

// ───────────────────────── GST (Pakka tab) ─────────────────────────
function renderGst() {
  const g = gstPeriod({ months: MONTHS_SO_FAR, mix: GST_SETUP.mix, scheme: S.scheme, today: SHOP.today });
  const lakh = n => '₹' + (n / 100000).toFixed(1) + ' lakh';
  const billed = S.bills.reduce((s, b) => s + b.total, 0);
  $('#gstCard').innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-start"><div><h3>GST, worked out from the khata</h3><p class="note">Every bill carries its GST. Here are the figures a return needs for ${g.month} ${SHOP.today.slice(0, 4)}, up to today. Sample shop, sample sales mix.</p></div>
      <div class="seg" id="gstScheme">${Object.entries(SCHEMES).map(([k, v]) => `<button data-s="${k}" class="${S.scheme === k ? 'on' : ''}">${v.label}</button>`).join('')}</div></div>
    <div class="gate ${g.needsReg && S.scheme === 'none' ? 'no' : 'ok'}">Sales this year, projected: <b>${lakh(g.yearSales)}</b>. GST registration is needed above ${lakh(g.regLimit)} for a shop selling goods in ${GST_SETUP.state}; the composition scheme is open up to ${lakh(g.compLimit)}.${S.scheme === 'none' && g.needsReg ? ' This shop should register.' : ''}</div>
    <div class="grid2" style="margin-top:12px"><div>
      <table class="calc"><thead><tr><th>GST rate</th><th class="num">Sales (${g.month})</th><th class="num">Taxable value</th><th class="num">GST inside MRP</th></tr></thead><tbody>${g.monthRows.map(r => `<tr><td>${r.rate}%${r.rate === 0 ? ' <span class="note">milk, salt, loose gud</span>' : r.rate === 40 ? ' <span class="note">cold drinks</span>' : ''}</td><td class="num">${inr(r.sales)}</td><td class="num">${inr(r.taxable)}</td><td class="num">${inr(r.tax)}</td></tr>`).join('')}</tbody></table>
      <p class="note">${esc(g.rateText)}.</p></div><div>
      ${S.scheme === 'composition' ? `<div class="kv"><span>${g.month}: composition tax</span><b>${inr(g.monthTax)}</b></div><div class="kv"><span>${g.quarter.name} (${g.quarter.rows.map(r => r.label).join(', ')}): to pay</span><b>${inr(g.quarter.tax)}</b></div><div class="kv"><span>of which CGST / SGST</span><b>${inr(g.quarter.cgst)} / ${inr(g.quarter.sgst)}</b></div>`
      : S.scheme === 'regular' ? `<div class="kv"><span>GST collected on sales</span><b>${inr(g.outputTax)}</b></div><div class="kv"><span>GST paid on purchases (ITC, estimated)</span><b>− ${inr(g.itc)}</b></div><div class="kv"><span>To pay for ${g.month}</span><b>${inr(g.payable)}</b></div><p class="note">${esc(g.note)}</p>` : '<p class="note">Not registered: nothing to file.</p>'}
      ${g.due ? `<p style="font-weight:700;margin:10px 0 4px">Due next</p>${g.due.map(d => `<div class="kv"><span>${d.form}: ${d.what}</span><b>${d.date}</b></div>`).join('')}` : ''}
      <div class="kv"><span>Bills made in this demo</span><b>${S.bills.length} · ${inr(billed)}</b></div>
      <div class="row" style="margin-top:8px"><button class="btn sm ghost" id="gstCsv">Download sales register (CSV)</button></div></div></div>
    <p class="note" style="margin-top:8px">Tarazu prepares the figures; the return is filed on the GST portal or by your CA. Rates are the GST 2.0 slabs in force since 22 Sep 2025; check any item you are unsure of.</p>`;
  $$('#gstScheme button').forEach(b => b.onclick = () => { S.scheme = b.dataset.s; renderGst(); if (O) renderOrder(); if (B) renderBill(); SFX.tick(); });
  $('#gstCsv').onclick = () => {
    const rows = [['bill', 'time', 'customer', 'item', 'hsn', 'qty', 'amount', 'gst_rate', 'taxable_value', 'cgst', 'sgst', 'scheme']];
    S.bills.forEach(b => b.lines.forEach(l => { const sp = gstSplit(l.amount, l.gst); rows.push([b.no, b.at, b.customer, l.name, l.hsn || '', l.packs, l.amount, l.gst, sp.taxable, sp.cgst, sp.sgst, b.scheme]); }));
    if (rows.length === 1) { A.toast('No bills yet: hand over a WhatsApp order first'); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' })); a.download = 'tarazu-sales-register.csv'; a.click();
  };
}
