// Tarazu, the app. One box takes everything: a sentence, a pasted WhatsApp order or bank SMS, or a photo of a bill.
// brain.js hears, store.js keeps, this file asks, reads back and draws. Nothing is written until the owner says so.
import { hear, tok, shift } from '../js/brain.js';
import { Books, dayOf } from '../js/store.js';
import { dockScale } from '../js/film.js';
import { forecastRange, orderAdvice, bharosa, reminderText, reminderAllowed, festivalOn } from '../js/engine.js';
import { parseOrder, orderReply, parseBankSms, parseScreenshotText, checkPayment, parseSupplierBill, supplierOrders, gstPeriod } from '../js/dukaan.js';
import { readCount, checkDelivery, claimText, planBudget, schemeCheck, readScheme, readBudget, rankToday } from '../js/maal.js';
import { STOCK, CUSTOMERS, ORDERS_IN, SAMPLE_BILL, INBOX, MONTHS_SO_FAR, REF, GST_SETUP } from '../js/shop.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const inr = n => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const B = new Books(); let L = 'ro', thread = [], draft = null, lastSaved = [], milao = null, scale = null, offered = null;
try { L = localStorage.getItem('tarazu.applang') || 'ro'; } catch { /* private window */ }
// three ways to say every line: Hinglish, Hindi, English
const T = (ro, hi, en) => L === 'hi' ? hi : L === 'en' ? en : ro;
const nice = d => d === B.today ? T('aaj', 'आज', 'today') : d === shift(B.today, 1) ? T('kal', 'कल', 'tomorrow') : d === shift(B.today, -1) ? T('kal (beeta)', 'बीता कल', 'yesterday') : new Date(d + 'T12:00:00').toLocaleDateString(L === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short' });
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); };
const first = n => n.split(' ')[0];

const ctx = () => { const S = B.state(); return { today: B.today, customers: Object.keys(S.people), suppliers: B.d.suppliers, catalogue: B.d.items, balance: n => S.people[n]?.due ?? 0 }; };
const push = m => { thread.push(m); if (thread.length > 60) thread.splice(0, 20); draw(true); };
const slip = (html, x = {}) => push({ from: 'tarazu', html, ...x });

// ───────── what the owner says ─────────
function say(text, { quiet = false } = {}) {
  text = text.trim(); if (!text) return; if (!quiet) push({ from: 'me', text });
  offered = null;
  if (/[\u0900-\u097f]/.test(text) && L === 'ro') { L = 'hi'; $('#lang').value = 'hi'; labels(); }
  // something pasted: a bank message, a supplier's bill, a WhatsApp order
  const sms = parseBankSms(text), items = parseOrder(text, { catalogue: B.d.items, customers: Object.keys(B.state().people), shelf: id => B.state().shelf[id] ?? 0 });
  if ((sms.kind === 'credit' || sms.kind === 'request') && sms.amount && (sms.ref || /a\/c|upi|bank/i.test(text))) return bankSms(text, sms);
  if (/(paid to|payment (successful|pending|failed)|transaction id)/i.test(text) && parseScreenshotText(text).amount) return shot(text);
  if (text.split('\n').length > 3) { const b = parseSupplierBill(text, B.d.items); if (b.lines.length) return bill(b); }
  // an open question gets the first chance at a short reply
  if (draft && answer(text)) return;
  if (milao && milaoSay(text)) return;
  if (/^(ginti|gino|maal gino|गिनती|count the delivery)|maal (aaya|aa gaya).*(gin|mila)|माल आया/i.test(text)) { const c = readCount(text, B.d.items).counts; if (Object.keys(c).length || text.split(' ').length < 6) return startMilao(null, c); }
  const sc = readScheme(text); if (sc) return scheme(sc, text); const bud = readBudget(text); if (bud) return budget(bud);
  if (/dukaan band|din ka hisaab|day report|close the (shop|day)|दुकान बंद|दिन का हिसाब/i.test(text)) return dayReport();
  const r = hear(text, ctx());
  const wants = /\b(chahiye|chaiye|bhej|bhejo|bhijwa|need|please|send|pack)\b|चाहिए|भेज/i.test(text) && items.lines.length;
  if (wants && r.type !== 'ask') return order(items, text);
  if (r.type === 'yes') return draft ? save() : slip(`<p>${T('Abhi likhne ko kuch baaki nahi hai.', 'अभी लिखने को कुछ बाकी नहीं है।', 'Nothing is waiting to be written.')}</p>`);
  if (r.type === 'no') { if (draft) { draft = null; return slip(`<p>${T('Theek hai, kuch nahi likha.', 'ठीक है, कुछ नहीं लिखा।', 'Fine, nothing was written.')}</p>`); } return draw(); }
  if (r.type === 'undo') return undo();
  if (r.type === 'warn') return warn(r.why);
  if (r.type === 'change') return slip(`<p>${T('Wapas dena hai', 'वापस देना है', 'Give back')}</p><div class="big">${inr(r.back)}</div><p class="src">${inr(r.given)} − ${inr(r.bill)}</p>`);
  if (r.type === 'ask') return reply(r.q, text);
  if (r.type === 'write') { draft ??= { lines: [], left: [] }; draft.lines.push(...r.lines); draft.left.push(...r.left); return draw(true); }
  slip(`<p>${T('Yeh samajh nahi aaya. Kaun, kya aur kitna, aise bolo:', 'यह समझ नहीं आया। कौन, क्या और कितना, ऐसे बोलो:', 'I did not get that. Say who, what and how much, like this:')}</p>${chips(['Ravi ne 500 ka saman liya, 200 diye', 'maida khatam', 'galle mein kitna hona chahiye'])}`);
}
const chips = (list, attr = 'data-say') => `<div class="chips" style="margin-top:10px">${list.map(x => `<button ${attr}="${esc(Array.isArray(x) ? x[0] : x)}">${esc(Array.isArray(x) ? x[1] : x)}</button>`).join('')}</div>`;

// ───────── the open slip: read back, asked about, then written ─────────
const Q = {
  which: l => [T(`Kaunsa ${first(l.options[0])}?`, `कौन सा ${first(l.options[0])}?`, `Which ${first(l.options[0])}?`), [...l.options.map(o => ['name:' + o, o]), ['name:+', T('Koi naya', 'कोई नया', 'Someone new')]]],
  who: () => [T('Kiske khate mein?', 'किसके खाते में?', 'Whose khata?'), [...Object.values(B.state().people).sort((a, b) => b.last > a.last ? 1 : -1).slice(0, 5).map(p => ['name:' + p.name, p.name]), ['name:+', T('Koi naya', 'कोई नया', 'Someone new')]]],
  direction: l => [T(`${l.who} ko ${inr(l.amt)} udhaar diya, ya unhone paise diye?`, `${l.who} को ${inr(l.amt)} उधार दिया, या उन्होंने पैसे दिए?`, `Did ${l.who} take ${inr(l.amt)} on udhaar, or pay it?`), [['dir:take', T('Udhaar liya', 'उधार लिया', 'Took udhaar')], ['dir:pay', T('Paise diye', 'पैसे दिए', 'Paid')]]],
  settle: l => [T(`${inr(l.bill)} ka kya hua?`, `${inr(l.bill)} का क्या हुआ?`, `And the ${inr(l.bill)}?`), l.kind === 'delivery' ? [['pay:0', T('Baad mein dena hai', 'बाद में देना है', 'To pay later')], ['pay:all', T('Poora de diya', 'पूरा दे दिया', 'Paid in full')], ['pay:half', T('Aadha diya', 'आधा दिया', 'Paid half')]] : [['pay:0', T('Khate mein likho', 'खाते में लिखो', 'On the khata')], ['pay:all', T('Paise de diye', 'पैसे दे दिए', 'Paid')], ['pay:half', T('Aadha diya', 'आधा दिया', 'Paid half')]]],
  cost: () => [T('Bill kitne ka hai?', 'बिल कितने का है?', 'How much is the bill?'), []],
  price: l => [T(`"${l.unpriced[0]}" ka daam kitna?`, `"${l.unpriced[0]}" का दाम कितना?`, `What does "${l.unpriced[0]}" cost in all?`), []],
  from: l => [T(`${inr(l.amt)} kahan se aaye?`, `${inr(l.amt)} कहाँ से आए?`, `Where did the ${inr(l.amt)} come from?`), [['from:sale', T('Counter ki bikri', 'काउंटर की बिक्री', 'A counter sale')], ['from:who', T('Kisi ne udhaar chukaya', 'किसी ने उधार चुकाया', 'Someone cleared udhaar')]]],
  supplier: () => [T('Maal kiske yahan se aaya?', 'माल किसके यहाँ से आया?', 'Who delivered it?'), [...B.d.suppliers.map(s => ['name:' + s.name, s.name]), ['name:+', T('Koi naya', 'कोई नया', 'Someone new')]]],
};
const need = l => l.ask || (l.kind === 'delivery' && !l.who ? 'supplier' : l.kind === 'sale' && !l.who ? 'who' : null);
const settleNext = l => { l.ask = null; if (l.kind === 'sale' && l.bill && l.paid === null) l.ask = 'settle'; };
function apply(l, key) {
  const [k, v] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
  if (k === 'name') { if (v === '+') { l.naming = true; draw(); $(`[data-name="${l.id}"]`)?.focus(); return; } l.who = v; l.isNew = false; l.naming = false; l.ask = l.next || (l.kind === 'sale' && !l.bill && !l.paid && l.amt ? 'direction' : null); l.next = null; }
  if (k === 'dir') { if (v === 'take') { l.bill = l.amt; l.paid = 0; } else { l.bill = 0; l.paid = l.amt; } l.ask = null; }
  if (k === 'pay') { l.paid = v === 'all' ? l.bill : v === 'half' ? Math.round(l.bill / 2) : v === '0' ? 0 : Math.min(+v, l.bill); l.ask = null; }
  if (k === 'cost') { l.bill = +v; l.ask = l.paid === null ? 'settle' : null; }
  if (k === 'price') { l.bill += +v; l.unpriced.shift(); l.ask = l.unpriced.length ? 'price' : 'settle'; }
  if (k === 'from') { if (v === 'sale') { l.kind = 'counter'; l.amount = l.amt; l.ask = null; } else { l.kind = 'sale'; l.bill = 0; l.paid = l.amt; l.who = null; l.ask = 'who'; } }
  draw(true);
}
// a short typed or spoken reply to the first open question
function answer(text) {
  const l = draft.lines.find(need); if (!l) return false; const a = need(l), ws = tok(text.toLowerCase()), j = ws.join(' '), n = hear('galla ' + j, ctx()).lines?.[0]?.amount;
  if (ws.length > 5) return false;
  if ((a === 'cost' || a === 'price') && n) { apply(l, `${a}:${n}`); return true; }
  if (a === 'which' || a === 'who' || a === 'supplier') { const pool = a === 'which' ? l.options : a === 'who' ? Object.keys(B.state().people) : B.d.suppliers.map(s => s.name), hit = pool.filter(p => ws.some(w => w.length > 2 && p.toLowerCase().split(' ').includes(w))), last = hit.length > 1 ? hit.filter(p => ws.includes(p.toLowerCase().split(' ').pop())) : hit; if (last.length === 1) { apply(l, 'name:' + last[0]); return true; } return false; }
  if (a === 'direction') { if (/udhaar|udhar|liya|took|उधार|लिया|ko|को/.test(j) && !n) { apply(l, 'dir:take'); return true; } if (/diya|diye|paid|wapas|chuk|दिए|दिया/.test(j) && !n) { apply(l, 'dir:pay'); return true; } }
  if (a === 'settle') { if (n && /diy|paid|दि/.test(j) || (n && ws.length === 1)) { apply(l, 'pay:' + n); return true; } if (/aadh|half|आध/.test(j)) { apply(l, 'pay:half'); return true; } if (/udhaar|udhar|baad|later|khat|nahi|उधार|बाद|खात|नहीं/.test(j)) { apply(l, 'pay:0'); return true; } if (/poora|pura|sab|cash|upi|diy|paid|पूरा|दिय|दिए/.test(j)) { apply(l, 'pay:all'); return true; } }
  if (a === 'from' && /sale|bikri|counter|बिक्री/.test(j)) { apply(l, 'from:sale'); return true; }
  return false;
}
function lineView(l) {
  const d = l.day && l.day !== B.today ? ` · ${nice(l.day)}` : '', S = B.state(), R = (t, amt, s = '', f = '') => ({ t, amt, s: s + (s && d ? d : d.replace(' · ', '')), f });
  if (l.kind === 'sale') {
    const due = S.people[l.who]?.due ?? 0, un = l.bill - (l.paid || 0), goods = l.items?.length ? l.items.map(i => `${i.name}${i.qty ? ' × ' + i.qty : ''}`).join(', ') + '. ' : '';
    if (l.ask === 'direction') return R(esc(l.who), l.amt, '');
    const what = l.bill && l.paid ? T(`${inr(l.bill)} ka liya, ${inr(l.paid)} diye. `, `${inr(l.bill)} का लिया, ${inr(l.paid)} दिए। `, `Took ${inr(l.bill)}, paid ${inr(l.paid)}. `) : l.bill ? T('Udhaar. ', 'उधार। ', 'Udhaar. ') : T('Paise aaye. ', 'पैसे आए। ', 'Money came in. ');
    return R(esc(l.who || T('Kiska?', 'किसका?', 'Who?')) + (l.isNew ? ` <span class="pill sale">${T('naya', 'नया', 'new')}</span>` : ''), l.bill && l.paid ? Math.abs(un) : l.bill || l.paid, esc(goods) + what + (l.who && !need(l) ? T(`Khata: ${inr(due)} se ${inr(due + un)}`, `खाता: ${inr(due)} से ${inr(due + un)}`, `Khata goes from ${inr(due)} to ${inr(due + un)}`) : ''), l.bill && !l.paid ? 'bill' : !l.bill ? 'paid' : '');
  }
  if (l.kind === 'delivery') return R(esc(l.who || T('Maal aaya', 'माल आया', 'Delivery')), l.bill, `${l.items.map(i => `${esc(i.name)} × ${i.qty}`).join(', ')}${l.bill && l.paid !== null ? '. ' + (l.bill > l.paid ? T(`${inr(l.bill - l.paid)} dena baaki`, `${inr(l.bill - l.paid)} देना बाकी`, `${inr(l.bill - l.paid)} still to pay`) + (l.due ? ', ' + nice(l.due) : '') : T('poora diya', 'पूरा दिया', 'paid in full')) : ''}`, 'bill');
  const M = { claim: [esc(l.who), T('Wapas lena hai: ', 'वापस लेना है: ', 'To claim back: ') + esc(l.what)], suppay: [esc(l.who), T('Supplier ko diya', 'सप्लायर को दिया', 'Paid to supplier')], count: [T('Galla gina', 'गल्ला गिना', 'Cash counted'), gallaNote(l.amount)], home: [T('Ghar ke liye', 'घर के लिए', 'Taken home'), T('Dukaan ka kharcha nahi gina jayega', 'दुकान का खर्च नहीं गिना जाएगा', 'Not counted as a shop cost')], expense: [esc(l.what), T('Dukaan ka kharcha', 'दुकान का खर्च', 'Shop expense')], staff: [esc(l.who), T('Helper ko diya', 'हेल्पर को दिया', 'Given to helper')], daysale: [T('Din ki bikri', 'दिन की बिक्री', "Day's sale"), ''], counter: [T('Counter bikri', 'काउंटर बिक्री', 'Counter sale'), ''], moneyin: [T('Paise aaye', 'पैसे आए', 'Money came in'), ''] };
  if (M[l.kind]) return R(M[l.kind][0], l.amount ?? l.amt, M[l.kind][1], l.amt ? '' : 'amount');
  if (l.kind === 'soldout') return R(esc(l.name), null, T('Khatam. Agli list mein jayega', 'खत्म। अगली लिस्ट में जाएगा', 'Sold out. Goes on the next order'));
  if (l.kind === 'spoiled') return R(`${esc(l.name)} × ${l.qty}`, null, T('Kharab. Bikri nahi gini jayegi', 'खराब। बिक्री नहीं गिनी जाएगी', 'Spoiled. Not counted as a sale'));
  if (l.kind === 'remind') return R(esc(l.what || T('Yaad dilana', 'याद दिलाना', 'Reminder')), null, T('Yaad dilaunga: ', 'याद दिलाऊँगा: ', 'Will remind you: ') + nice(l.due));
  return R(l.kind, null);
}
const cashIn = l => l.day && l.day !== B.today ? 0 : l.mode === 'upi' ? 0 : l.kind === 'sale' || l.kind === 'delivery' ? (l.kind === 'sale' ? 1 : -1) * (l.paid || 0) : l.kind === 'counter' ? l.amount : ['expense', 'staff', 'home', 'suppay'].includes(l.kind) ? -l.amount : 0;
const gallaNote = a => { const e = B.state().day.cash + (draft?.lines || []).reduce((s, l) => s + cashIn(l), 0), d = a - e; return d === 0 ? T('Hisaab se bilkul barabar', 'हिसाब से बिल्कुल बराबर', 'Matches the khata exactly') : T(`Hisaab se ${inr(e)} hona chahiye: ${inr(Math.abs(d))} ${d > 0 ? 'zyada' : 'kam'}`, `हिसाब से ${inr(e)} होना चाहिए: ${inr(Math.abs(d))} ${d > 0 ? 'ज़्यादा' : 'कम'}`, `The khata says ${inr(e)}: ${inr(Math.abs(d))} ${d > 0 ? 'more' : 'short'}`); };
function draftView() {
  const open = draft.lines.find(need), n = draft.lines.length;
  return `<div class="slip" id="draft"><h3>${open ? T('Ek baat batao', 'एक बात बताओ', 'One thing to check') : T('Itna likh doon?', 'इतना लिख दूँ?', 'Shall I write this?')}</h3><div class="lines">${draft.lines.map(l => {
    const v = lineView(l), a = l === open ? need(l) : null, q = a ? Q[a](l) : null;
    return `<div class="ln" data-l="${l.id}"><span class="t">${v.t}</span>${v.amt === null ? '<span></span>' : l.edit ? `<input class="amt" type="number" data-edit="${l.id}" value="${v.amt}">` : v.f ? `<button class="amt" data-fix="${l.id}" title="${T('Badlo', 'बदलो', 'Change')}">${inr(v.amt || 0)}</button>` : `<span class="amt">${inr(v.amt || 0)}</span>`}<button class="x" data-drop="${l.id}" aria-label="Remove">✕</button>${v.s ? `<span class="s">${v.s}</span>` : ''}
      ${q ? `<div class="ask"><p>${esc(q[0])}</p>${l.naming ? `<form class="go" data-namef="${l.id}"><input type="text" data-name="${l.id}" placeholder="${T('Naam', 'नाम', 'Name')}" style="flex:1"><button class="btn sm">${T('Theek', 'ठीक', 'OK')}</button></form>` : q[1].length ? `<div class="chips">${q[1].map(([k, t]) => `<button data-pick="${l.id}" data-k="${esc(k)}">${esc(t)}</button>`).join('')}</div>` : `<form class="go" data-numf="${l.id}" data-a="${a}"><input type="number" min="1" placeholder="₹" style="width:140px"><button class="btn sm">${T('Theek', 'ठीक', 'OK')}</button></form>`}</div>` : ''}</div>`; }).join('')}</div>
    ${draft.left.length ? `<p class="src">${T('Yeh hissa samajh nahi aaya', 'यह हिस्सा समझ नहीं आया', 'I could not place')}: "${draft.left.map(esc).join('", "')}"</p>` : ''}
    <div class="go"><button class="btn" id="save" ${open ? 'disabled' : ''}>${n > 1 ? T(`Haan, ${n} likh do`, `हाँ, ${n} लिख दो`, `Yes, write all ${n}`) : T('Haan, likh do', 'हाँ, लिख दो', 'Yes, write it')}</button><button class="btn ghost" id="cancel">${T('Rehne do', 'रहने दो', 'Leave it')}</button></div></div>`;
}
async function save() {
  if (!draft || saving) return; const open = draft.lines.find(need); if (open) { toast(T('Pehle sawaal ka jawab do', 'पहले सवाल का जवाब दो', 'Answer the question first')); return; }
  saving = true; const D = draft; draft = null; D.lines.sort((a, b) => (a.kind === 'count') - (b.kind === 'count'));
  try {
    const list = D.lines.map(l => { const x = { ...l }; for (const k of ['id', 'ask', 'day', 'kind', 'edit', 'naming', 'options', 'next', 'isNew', 'steps', 'amt', 'unpriced']) delete x[k];
      if (l.kind === 'delivery') B.addSupplier(l.who, l.items.map(i => i.id)); return { day: l.day, kind: l.kind, data: x }; });
    const extra = D.lines.filter(l => l.kind === 'delivery' && l.due && l.bill > l.paid).map(l => ({ kind: 'remind', data: { due: l.due, what: `${l.who}: ${inr(l.bill - l.paid)} dena hai` } }));
    lastSaved = await B.add([...list, ...extra]);
    D.lines.forEach((l, i) => setTimeout(() => { const g = l.kind === 'sale' && l.bill || l.kind === 'delivery', m = l.kind === 'sale' && l.paid || l.kind === 'counter' || l.kind === 'daysale'; if (g) scale?.drop('credit'); if (m) scale?.drop('payment'); }, i * 260));
    const who = D.lines.filter(l => l.kind === 'sale'), S = B.state(), cnt = D.lines.find(l => l.kind === 'count');
    slip(`<p><b>${T('Likh diya.', 'लिख दिया।', 'Written.')}</b> ${who.map(l => { const d = S.people[l.who].due, n = esc(l.who); return d < 0 ? T(`${n} ke ${inr(-d)} jama hain.`, `${n} के ${inr(-d)} जमा हैं।`, `${n} has ${inr(-d)} in advance with you.`) : d === 0 ? T(`${n} ka hisaab barabar.`, `${n} का हिसाब बराबर।`, `${n} is all clear.`) : T(`${n} ka khata ab ${inr(d)}.`, `${n} का खाता अब ${inr(d)}।`, `${n} now owes ${inr(d)}.`); }).join(' ')}${cnt ? ' ' + T(`Galla ab ${inr(cnt.amount)} se chalega.`, `गल्ला अब ${inr(cnt.amount)} से चलेगा।`, `The galla now starts from ${inr(cnt.amount)}.`) : ''}</p><div class="go"><button class="btn sm ghost" data-undo="${lastSaved.join()}">${T('Wapas lo', 'वापस लो', 'Undo')}</button></div>`);
    if (!B.saved) toast(T('Phone ne save nahi kiya. Hisaab se backup le lo.', 'फ़ोन ने सेव नहीं किया। हिसाब से बैकअप ले लो।', 'The browser refused to save. Take a backup from Hisaab.'));
  } finally { saving = false; }
}
let saving = false;
async function undo(ids = lastSaved) {
  if (!ids.length) return slip(`<p>${T('Wapas lene ko kuch nahi hai.', 'वापस लेने को कुछ नहीं है।', 'Nothing to undo.')}</p>`);
  const gone = B.state().gone, go = ids.filter(i => !gone.has(i)); if (!go.length) return toast(T('Pehle hi wapas le liya', 'पहले ही वापस ले लिया', 'Already undone')); await B.takeBack(go); lastSaved = [];
  slip(`<p>${T('Wapas le liya. Khate mein dono entry dikhengi, kuch mitaya nahi.', 'वापस ले लिया। खाते में दोनों एंट्री दिखेंगी, कुछ मिटाया नहीं।', 'Taken back. The khata shows both entries; nothing was erased.')}</p>`);
}
function warn(why) {
  const X = { pin: [T('Ruko. PIN ya OTP kisi ko mat do.', 'रुको। पिन या ओटीपी किसी को मत दो।', 'Stop. Never give your PIN or OTP.'), T('Paise lene ke liye PIN kabhi nahi lagta. PIN daalte hi aapke paise jaate hain.', 'पैसे लेने के लिए पिन कभी नहीं लगता। पिन डालते ही आपके पैसे जाते हैं।', 'You never need a PIN to receive money. Entering it always sends your money out.')],
    mistake: [T('Ruko. Abhi paise wapas mat bhejo.', 'रुको। अभी पैसे वापस मत भेजो।', 'Stop. Do not send money back yet.'), T('Pehle bank app mein dekho ki paise aaye bhi hain ya nahi. Aaye hain to unse bolo apne bank se wapas karayein, aap khud mat bhejo.', 'पहले बैंक ऐप में देखो कि पैसे आए भी हैं या नहीं। आए हैं तो उनसे बोलो अपने बैंक से वापस कराएँ, आप खुद मत भेजो।', 'Check your bank app first: did any money arrive? If it did, ask them to reverse it through their own bank. Do not send it yourself.')],
    request: [T('Ruko. Yeh paise lene ka tareeka nahi hai.', 'रुको। यह पैसे लेने का तरीका नहीं है।', 'Stop. This is not how money is received.'), T('Request accept karne ya kisi ka QR scan karne se paise jaate hain, aate nahi. Unse bolo aapka QR scan karein.', 'रिक्वेस्ट मानने या किसी का क्यूआर स्कैन करने से पैसे जाते हैं, आते नहीं। उनसे बोलो आपका क्यूआर स्कैन करें।', 'Accepting a request or scanning their QR sends money out. Ask them to scan your QR.')] }[why];
  slip(`<h3>${X[0]}</h3><p>${X[1]}</p>`, { cls: 'warn' });
}

// ───────── answers, always worked out from the entries ─────────
const how = s => `<details class="src"><summary>${T('Kaise pata?', 'कैसे पता?', 'How do I know?')}</summary>${s}</details>`;
const festWhen = n => n === 0 ? T('aaj hai', 'आज है', 'is today') : n === 1 ? T('kal hai', 'कल है', 'is tomorrow') : T(`${n} din mein`, `${n} दिन में`, `in ${n} days`);
function restock() { // sample shop: sales history and festivals; your own shop: what sold out or ran low
  const S = B.state(), plan = {}, why = {};
  if (B.d.mode === 'sample') STOCK.forEach(s => { const it = B.item(s.id), h = s.daysToSupplier + s.cycle, r = forecastRange({ sales: s.sales, horizon: h, today: B.today, tag: it.tag }), a = orderAdvice({ range: r, onShelf: S.shelf[s.id], packSize: it.pack, chosenPacks: 0 }); if (a.plan) { plan[s.id] = a.plan; why[s.id] = T(`${h} din mein ${r.p10} se ${r.p90} bikega, shelf par ${S.shelf[s.id]}`, `${h} दिन में ${r.p10} से ${r.p90} बिकेगा, शेल्फ पर ${S.shelf[s.id]}`, `${r.p10} to ${r.p90} will sell in ${h} days, ${S.shelf[s.id]} on the shelf`) + (r.festival ? `. ${r.festival.name} ${festWhen(r.festival.inDays)}` : ''); } });
  B.d.items.forEach(i => { if (!plan[i.id] && S.shelf[i.id] === 0 && (B.d.mode === 'sample' || S.sold[i.id] || B.d.entries.some(e => e.kind === 'soldout' && e.data.item === i.id && !S.gone.has(e.id)))) { plan[i.id] = 1; why[i.id] = T('khatam hai', 'खत्म है', 'sold out'); } });
  return { plan, why };
}
function reply(q) {
  const S = B.state(), D = S.day, owers = Object.values(S.people).filter(p => p.due > 0).sort((a, b) => b.due - a.due);
  const list = rows => `<div class="lines">${rows.map(r => `<div class="ln"><span class="t">${esc(r[0])}</span><span class="amt">${r[1]}</span><span></span>${r[2] ? `<span class="s">${esc(r[2])}</span>` : ''}</div>`).join('')}</div>`;
  if (q.kind === 'balance') { const names = [q.who, ...(q.others || [])]; return names.forEach(n => { const p = S.people[n]; slip(`<p>${esc(n)}</p><div class="big ${p.due > 0 ? 'red' : ''}">${p.due > 0 ? inr(p.due) : T('Hisaab barabar', 'हिसाब बराबर', 'All clear')}</div>${p.due < 0 ? `<p>${T(`${inr(-p.due)} unke jama hain`, `${inr(-p.due)} उनके जमा हैं`, `${inr(-p.due)} in advance with you`)}</p>` : ''}${how(`${p.log.length} ${T('entry', 'एंट्री', 'entries')}: ${inr(p.taken)} − ${inr(p.given)}. ${T('Aakhri', 'आखिरी', 'Last')}: ${nice(p.last)}`)}${p.due > 0 ? chips([['khata:' + n, T('Khata dekho', 'खाता देखो', 'Open khata')]], 'data-go') : ''}`); }); }
  if (q.kind === 'owers') return slip(`<p>${T('Kul baaki', 'कुल बाकी', 'Owed to you in all')}</p><div class="big red">${inr(owers.reduce((s, p) => s + p.due, 0))}</div>${list(owers.slice(0, 6).map(p => [p.name, inr(p.due), T('Aakhri entry ', 'आखिरी एंट्री ', 'Last entry ') + nice(p.last)]))}`);
  if (q.kind === 'cash') return slip(`<p>${T('Galle mein hona chahiye', 'गल्ले में होना चाहिए', 'The galla should have')}</p><div class="big">${inr(D.cash)}</div>${how(T(`Subah ${inr(D.open)}, phir har cash entry jodi aur ghatayi. Ginkar bolo "galle mein ..." to main farak bata dunga.`, `सुबह ${inr(D.open)}, फिर हर कैश एंट्री जोड़ी और घटाई। गिनकर बोलो "गल्ले में ..." तो मैं फर्क बता दूँगा।`, `Opened with ${inr(D.open)}, then every cash entry added or taken away. Count it and say "galle mein ..." and I will tell you the gap.`))}`);
  if (q.kind === 'sales') { const d = q.day === 'yesterday' ? shift(B.today, -1) : B.today, x = S.days[d]; return slip(`<p>${T('Bikri, ', 'बिक्री, ', 'Sales, ')}${nice(d)}</p><div class="big">${inr(x?.total || 0)}</div>${x && d === B.today ? list([['Cash', inr(D.sales - D.credit - upiSales(d)), ''], ['UPI', inr(upiSales(d)), ''], [T('Udhaar par', 'उधार पर', 'On udhaar'), inr(D.credit), '']]) : ''}${bars(S)}`); }
  if (q.kind === 'profit') { const m = B.d.shop.margin, g = D.total * m / 100, net = g - D.expense - D.staff; return slip(`<p>${T('Aaj ki kamai, andaza', 'आज की कमाई, अंदाज़ा', "Today's profit, an estimate")}</p><div class="big ${net < 0 ? 'red' : ''}">${inr(net)}</div>${list([[T(`Bikri ${inr(D.total)} par ${m}%`, `बिक्री ${inr(D.total)} पर ${m}%`, `${m}% of ${inr(D.total)} sales`), inr(g), ''], [T('Kharcha aur helper', 'खर्च और हेल्पर', 'Expenses and helper'), '− ' + inr(D.expense + D.staff), '']])}${how(T(`${m}% margin aapne set kiya hai, Hisaab mein badal sakte ho. Ghar ke liye nikala paisa kharcha nahi hai.`, `${m}% मार्जिन आपने सेट किया है, हिसाब में बदल सकते हो। घर के लिए निकाला पैसा खर्च नहीं है।`, `The ${m}% margin is a setting you can change in Hisaab. Money taken home is not a cost.`))}`); }
  if (q.kind === 'payable') { const o = Object.values(S.owe).filter(x => x.due > 0 && (!q.who || x.name === q.who)); return slip(`<p>${esc(q.who || T('Suppliers ko dena hai', 'सप्लायर को देना है', 'You owe suppliers'))}</p><div class="big red">${inr(o.reduce((s, x) => s + x.due, 0))}</div>${list(o.flatMap(x => x.bills.map(b => [x.name, inr(b.left), T('Bill ', 'बिल ', 'Bill of ') + nice(b.day) + (b.due ? T(', dena hai ', ', देना है ', ', due ') + nice(b.due) : '')])))}`); }
  if (q.kind === 'stock') { const i = B.item(q.item), n = S.shelf[q.item]; return slip(`<p>${esc(i.name)}</p><div class="big ${n < 4 ? 'red' : ''}">${n}</div>${how(T('Jo entry aapne boli, usi se. Counter par bina bole bika maal isme nahi hai, isliye ise andaza maano.', 'जो एंट्री आपने बोली, उसी से। काउंटर पर बिना बोले बिका माल इसमें नहीं है, इसलिए इसे अंदाज़ा मानो।', 'From the entries you told me. Things sold without telling me are not in it, so treat it as an estimate.'))}`); }
  if (q.kind === 'restock' || q.kind === 'low') { const { plan, why } = restock(), ids = Object.keys(plan); if (!ids.length) return slip(`<p>${T('Abhi kuch mangana zaroori nahi.', 'अभी कुछ मँगाना ज़रूरी नहीं।', 'Nothing needs ordering right now.')}</p>`);
    return slip(`<h3>${T('Yeh mangao', 'यह मँगाओ', 'Order these')}</h3>${list(ids.map(id => [B.item(id).name, plan[id] + (B.item(id).pack > 1 ? ' × ' + B.item(id).pack : ''), why[id]]))}${chips([['stock', T('Supplier ke message dekho', 'सप्लायर के मैसेज देखो', 'See the supplier messages')]], 'data-go')}`); }
  if (q.kind === 'expenses') return slip(`<p>${T('Aaj ka kharcha', 'आज का खर्च', "Today's costs")}</p><div class="big">${inr(D.expense + D.staff)}</div>${D.home ? `<p>${T(`Ghar ke liye alag se ${inr(D.home)}`, `घर के लिए अलग से ${inr(D.home)}`, `Taken home separately: ${inr(D.home)}`)}</p>` : ''}`);
  if (q.kind === 'todo') return slip(todo() || `<p>${T('Aaj ke liye kuch baaki nahi.', 'आज के लिए कुछ बाकी नहीं।', 'Nothing is waiting today.')}</p>`);
  if (q.kind === 'gst') { go('books'); return slip(`<p>${T('GST Hisaab mein khol diya hai. Main sirf hisaab deta hoon, tax ki salaah CA se lo.', 'जीएसटी हिसाब में खोल दिया है। मैं सिर्फ हिसाब देता हूँ, टैक्स की सलाह सीए से लो।', 'GST is open in Hisaab. I give the figures; ask your CA for advice.')}</p>`); }
  slip(`<p>${T('Yeh sawaal abhi nahi aata. Yeh pooch sakte ho:', 'यह सवाल अभी नहीं आता। यह पूछ सकते हो:', 'I cannot answer that yet. You can ask:')}</p>${chips([T('Kiska kitna baaki hai?', 'किसका कितना बाकी है?', 'Who owes me?'), T('Kal kya mangana hai?', 'कल क्या मंगाना है?', 'What should I order?'), T('Aaj kitna kamaya?', 'आज कितना कमाया?', 'What was my profit today?')])}`);
}
const upiSales = d => B.d.entries.filter(e => e.day === d && !B.state().gone.has(e.id) && e.data.mode === 'upi' && (e.kind === 'counter' || e.kind === 'sale')).reduce((s, e) => s + (e.kind === 'counter' ? e.data.amount : Math.min(e.data.bill, e.data.paid)), 0);
function bars(S) { const ds = [...Array(8)].map((_, i) => shift(B.today, i - 7)), v = ds.map(d => S.days[d]?.total || 0), m = Math.max(...v, 1); return `<div class="bars">${ds.map((d, i) => `<div class="${i === 7 ? 'on' : ''}" title="${inr(v[i])}"><i style="height:${Math.round(v[i] / m * 100)}px"></i>${new Date(d + 'T12:00:00').toLocaleDateString(L === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short' })}</div>`).join('')}</div>`; }
function todo() {
  const S = B.state(), x = [];
  Object.values(S.owe).forEach(o => o.bills.filter(b => b.due && b.due <= shift(B.today, 1)).forEach(b => x.push({ t: o.name, rupees: b.left, s: T('Dena hai ', 'देना है ', 'To pay ') + nice(b.due), urgent: b.due <= B.today, say: `${o.name} ko ${b.left} diye`, b: T('De diya', 'दे दिया', 'Paid it') })));
  S.claims.forEach(c => x.push({ t: c.who, rupees: c.amount, s: T('Wapas lena hai: ', 'वापस लेना है: ', 'To claim back: ') + c.what, done: c.id, b: T('Mil gaya', 'मिल गया', 'Got it') }));
  S.notes.filter(n => n.due <= B.today).forEach(n => x.push({ t: n.what, rupees: 0, s: T('Aaj ka kaam', 'आज का काम', 'For today'), urgent: true, done: n.id, b: T('Ho gaya', 'हो गया', 'Done') }));
  Object.values(S.people).filter(p => p.due > 0 && p.last < shift(B.today, -8)).sort((a, b) => b.due - a.due).slice(0, 2).forEach(p => x.push({ t: p.name, rupees: p.due, s: T('Kaafi din se baaki', 'काफी दिन से बाकी', 'Pending for a while'), go: 'khata:' + p.name, b: T('Khata dekho', 'खाता देखो', 'Open khata') }));
  // goods that will run out before the supplier can come: the profit that walks away
  if (B.d.mode === 'sample') STOCK.forEach(s => { const i = B.item(s.id), H = s.daysToSupplier + s.cycle, miss = Math.max(0, perDay(s.id, S) * H - S.shelf[s.id]), lost = Math.round(miss * i.price); if (lost > 300) x.push({ t: i.name, rupees: lost, est: true, s: T(`Nahi mangaya to ${H} din mein itni bikri jaa sakti hai`, `नहीं मँगाया तो ${H} दिन में इतनी बिक्री जा सकती है`, `Sales you could miss in ${H} days if you do not order`), go: 'stock', b: T('Order dekho', 'ऑर्डर देखो', 'See the order') }); });
  if (!x.length) return ''; return `<h3>${T('Aaj dhyaan do', 'आज ध्यान दो', 'Needs you today')}</h3><div class="lines">${rankToday(x).slice(0, 5).map(r => `<div class="ln"><span class="t">${esc(r.t)}</span><span class="amt">${r.rupees ? inr(r.rupees) : ''}</span><span></span><span class="s">${esc(r.s)}${r.est ? ` (${T('andaza', 'अंदाज़ा', 'estimate')})` : ''}</span><span class="chips" style="grid-column:1/-1">${r.say ? `<button data-say="${esc(r.say)}">${r.b}</button>` : r.done ? `<button data-done="${r.done}">${r.b}</button>` : `<button data-go="${esc(r.go)}">${r.b}</button>`}</span></div>`).join('')}</div>`;
}

// ───────── pasted or photographed things ─────────
const usedRefs = () => { const g = B.state().gone; return B.d.entries.filter(e => e.data.ref && !g.has(e.id)).map(e => e.data.ref); };
const matchName = n => n ? Object.keys(B.state().people).find(p => first(p).toLowerCase() === first(n).toLowerCase()) : null;
function bankSms(text, m) {
  B.sms = [...(B.sms || []), { at: null, text }];
  if (m.kind === 'request') return warn('request');
  if (m.ref && usedRefs().includes(m.ref)) return slip(`<h3>${T('Yeh payment pehle se khate mein hai.', 'यह पेमेंट पहले से खाते में है।', 'This payment is already on the khata.')}</h3><p class="src">UPI ref ${m.ref}</p>`);
  const who = matchName(m.name); draft ??= { lines: [], left: [] };
  draft.lines.push({ id: 'p' + Date.now(), kind: 'sale', who, bill: 0, paid: m.amount, mode: 'upi', ref: m.ref, ask: null }); draw(true);
}
function shot(text) {
  const c = parseScreenshotText(text), inbox = [...(B.d.mode === 'sample' ? INBOX : []), ...(B.sms || [])], r = checkPayment({ amount: c.amount, ref: c.ref, status: c.status, pinTrap: c.pinTrap }, inbox, usedRefs()), ok = r.tone === 'ok';
  const m = r.sms?.amount, SAY = { amount: [`Bank mein sirf ${inr(m)} aaye, screenshot mein ${inr(c.amount)} hai. Screenshot badla hua lagta hai.`, `बैंक में सिर्फ ${inr(m)} आए, स्क्रीनशॉट में ${inr(c.amount)} है। स्क्रीनशॉट बदला हुआ लगता है।`], reused: ['Yeh screenshot purana hai, yeh payment pehle se khate mein hai.', 'यह स्क्रीनशॉट पुराना है, यह पेमेंट पहले से खाते में है।'], missing: ['Bank ka koi message is payment se nahi milta. Bank ya soundbox ke bolne tak ruko.', 'बैंक का कोई मैसेज इस पेमेंट से नहीं मिलता। बैंक या साउंडबॉक्स के बोलने तक रुको।'], pending: ['Payment abhi atka hua hai, wapas bhi ja sakta hai.', 'पेमेंट अभी अटका हुआ है, वापस भी जा सकता है।'], failed: ['Screenshot mein hi likha hai ki payment fail hua.', 'स्क्रीनशॉट में ही लिखा है कि पेमेंट फेल हुआ।'], verified: [`Bank ke message mein wahi UPI number aur ${inr(m)} hai.`, `बैंक के मैसेज में वही यूपीआई नंबर और ${inr(m)} है।`], likely: [`${inr(m)} ka message mila hai. UPI number bhi pooch lo.`, `${inr(m)} का मैसेज मिला है। यूपीआई नंबर भी पूछ लो।`] }[r.status];
  const body = SAY && L !== 'en' ? SAY[L === 'hi' ? 1 : 0] : `${r.title}. ${r.advice}`;
  slip(`<h3>${ok ? T('Paisa aa gaya.', 'पैसा आ गया।', 'The money is in.') : r.tone === 'warn' ? T('Abhi ruko.', 'अभी रुको।', 'Wait.') : T('Maal mat do.', 'माल मत दो।', 'Do not hand over the goods.')}</h3><p>${esc(body)}</p><p class="src">${T('Screenshot sirf daava hai. Main bank ke message se milata hoon.', 'स्क्रीनशॉट सिर्फ दावा है। मैं बैंक के मैसेज से मिलाता हूँ।', 'A screenshot is only a claim. I check it against the bank messages.')}</p>`, { cls: ok ? '' : r.tone === 'warn' ? '' : 'warn' });
  if (ok && r.sms) { draft ??= { lines: [], left: [] }; draft.lines.push({ id: 'p' + Date.now(), kind: 'sale', who: matchName(r.sms.name), bill: 0, paid: r.sms.amount, mode: 'upi', ref: r.sms.ref, ask: null }); draw(true); }
}
const billAmt = b => Math.round(b.total ?? b.linesSum), titled = n => n ? n.toLowerCase().replace(/(^|\s)[a-z]/g, m => m.toUpperCase()) : null;
const billFrom = b => { const name = titled(b.supplier); return B.d.suppliers.find(s => name && s.name.toLowerCase() === name.toLowerCase())?.name || name; };
function bill(b) {
  if (milao && !milao.bill) return startMilao(b, milao.counts);
  const low = b.margin.filter(m => m.marginPct < 8).map(m => B.item(m.id).name), amt = billAmt(b);
  slip(`<h3>${T('Bill padh liya', 'बिल पढ़ लिया', 'Bill read')}</h3><p>${T(`${b.lines.length} cheezein, kul ${inr(amt)}.`, `${b.lines.length} चीज़ें, कुल ${inr(amt)}।`, `${b.lines.length} items, ${inr(amt)} in all.`)} ${b.totalOk === false ? `<b class="warn-t">${T(`Jod ${inr(b.linesSum)} aata hai, bill mein ${inr(b.total)} likha hai. Supplier se poocho.`, `जोड़ ${inr(b.linesSum)} आता है, बिल में ${inr(b.total)} लिखा है। सप्लायर से पूछो।`, `The lines add up to ${inr(b.linesSum)}, not ${inr(b.total)}. Ask the supplier.`)}</b>` : b.totalOk ? T('Jod sahi hai.', 'जोड़ सही है।', 'The total is right.') : ''} ${low.length ? T('Kam margin: ', 'कम मार्जिन: ', 'Thin margin: ') + low.map(esc).join(', ') + '.' : ''}</p>`);
  startMilao(b, {});
}

// ───────── maal milao: what was counted against what the bill says, before the money goes ─────────
function startMilao(b, counts) { milao = { bill: b, counts: { ...counts } }; go('talk'); draw(true); weighMilao(); if (!b) slip(`<h3>${T('Ginti likh raha hoon', 'गिनती लिख रहा हूँ', 'Taking the count')}</h3><p>${T('Bolte jao: "atta 8, cheeni 18". Phir bill ki photo lo ya paste karo.', 'बोलते जाओ: "आटा 8, चीनी 18"। फिर बिल की फोटो लो या पेस्ट करो।', 'Keep saying it: "atta 8, cheeni 18". Then photograph or paste the bill.')}</p>`); }
const milaoRes = () => checkDelivery(milao.bill, milao.counts, B.state().rates);
function weighMilao() { if (!milao?.bill || !scale) return; const r = milaoRes(); if (r.rows.length === r.open) return; const done = r.rows.filter(x => x.got !== null); scale.weigh(done.reduce((s, x) => s + x.got * x.rate, 0), done.reduce((s, x) => s + x.billed * x.rate, 0)); }
function milaoSay(text) {
  const j = text.toLowerCase().trim(); if (/^(rehne do|cancel|chhodo|रहने दो|nahi|नहीं|no)\b/.test(j)) { milao = null; slip(`<p>${T('Theek hai, delivery nahi likhi.', 'ठीक है, डिलीवरी नहीं लिखी।', 'Fine, the delivery was not written.')}</p>`); return true; }
  if (milao.bill && /(baaki|baki|sab|rest|all).*(sahi|theek|barabar|right|ok)|ginti (poori|puri)|(सब|बाकी).*(सही|ठीक|बराबर)|गिनती पूरी/.test(j)) { milaoRest(); return true; }
  if (milao.bill && !milaoRes().open && /^(haan|han|ha|yes|likh do|हाँ|हां|लिख दो)\b/.test(j + ' ')) { finishMilao('got'); return true; }
  const c = readCount(text, B.d.items); if (!Object.keys(c.counts).length || Object.keys(B.state().people).some(p => j.includes(first(p).toLowerCase()))) return false;
  Object.assign(milao.counts, c.counts); draw(true); weighMilao(); if (c.left.length) toast(T('Kitna? ', 'कितना? ', 'How many? ') + c.left.join(', ')); return true;
}
const milaoRest = () => { milao.bill.lines.forEach(l => { milao.counts[l.id] ??= l.units; }); draw(true); weighMilao(); };
function milaoView() {
  const step = (id, n) => `<span class="step2"><button data-ct="${id}" data-by="-1" aria-label="${T('Kam', 'कम', 'Less')}">−</button><input type="number" min="0" inputmode="numeric" data-ctin="${id}" value="${n ?? ''}" placeholder="?" aria-label="${T('Kitna mila', 'कितना मिला', 'Received')}"><button data-ct="${id}" data-by="1" aria-label="${T('Zyada', 'ज़्यादा', 'More')}">+</button></span>`;
  if (!milao.bill) return `<div class="slip"><h3>${T('Kitna maal aaya?', 'कितना माल आया?', 'What arrived?')}</h3><div class="lines">${Object.entries(milao.counts).map(([id, n]) => `<div class="mr"><b>${esc(B.item(id).name)}</b><span></span>${step(id, n)}</div>`).join('') || `<p class="src">${T('Abhi kuch nahi gina.', 'अभी कुछ नहीं गिना।', 'Nothing counted yet.')}</p>`}</div><div class="go"><label class="btn" for="photo">${T('Bill ki photo lo', 'बिल की फोटो लो', 'Photograph the bill')}</label>${B.d.mode === 'sample' ? `<button class="btn ghost" data-samplebill>${T('Namoona bill lagao', 'नमूना बिल लगाओ', 'Use the sample bill')}</button>` : ''}<button class="btn ghost" data-milaox>${T('Rehne do', 'रहने दो', 'Leave it')}</button></div></div>`;
  const r = milaoRes(), any = r.short || r.rateUp || r.over;
  return `<div class="slip" id="milao"><h3>${r.open ? T('Paise dene se pehle gin lo', 'पैसे देने से पहले गिन लो', 'Count it before you pay') : r.short ? T(`${inr(r.short)} ka maal kam aaya`, `${inr(r.short)} का माल कम आया`, `${inr(r.short)} of goods did not arrive`) : any ? T('Ginti sahi, ek baat dekho', 'गिनती सही, एक बात देखो', 'The count is right, but look at this') : T('Bilkul barabar', 'बिल्कुल बराबर', 'It all matches')}</h3>
    <div class="lines"><div class="mr mh"><span>${esc(billFrom(milao.bill) || '')}</span><span>${T('Bill', 'बिल', 'Bill')}</span><span>${T('Mila', 'मिला', 'Received')}</span></div>${r.rows.map(x => `<div class="mr ${x.money ? 'bad' : x.got !== null && !x.up ? 'ok' : ''}"><b>${esc(x.name)}</b><span class="n">${x.billed}</span>${step(x.id, x.got)}${x.money ? `<small class="warn-t">${T(`${-x.gap} kam, ${inr(x.money)}`, `${-x.gap} कम, ${inr(x.money)}`, `${-x.gap} missing, ${inr(x.money)}`)}</small>` : x.gap > 0 ? `<small>${T(`${x.gap} zyada mila, bill mein nahi`, `${x.gap} ज़्यादा मिला, बिल में नहीं`, `${x.gap} more than billed`)}</small>` : ''}${x.up ? `<small class="up">${T(`Rate badha: ${inr(x.was)} se ${inr(x.rate)}`, `रेट बढ़ा: ${inr(x.was)} से ${inr(x.rate)}`, `Rate went up: ${inr(x.was)} to ${inr(x.rate)}`)}</small>` : ''}</div>`).join('')}</div>
    ${r.notOnBill.length ? `<p class="src">${T('Bill mein nahi hai', 'बिल में नहीं है', 'Not on the bill')}: ${r.notOnBill.map(x => `${esc(B.item(x.id).name)} × ${x.got}`).join(', ')}</p>` : ''}
    ${r.open ? `<p class="src">${T(`${r.open} cheez baaki. Bolo "cheeni 18", ya likho.`, `${r.open} चीज़ बाकी। बोलो "चीनी 18", या लिखो।`, `${r.open} left. Say "cheeni 18", or type it.`)}</p><div class="go"><button class="btn" data-milaorest>${T('Baaki sab sahi hai', 'बाकी सब सही है', 'The rest is right')}</button>${B.d.mode === 'sample' && r.open === r.rows.length ? `<button class="btn ghost" data-say="atta 8, cheeni 18, dal 10, maida 10, namak 12, gud 5">${T('Namoona ginti bolo', 'नमूना गिनती बोलो', 'Say a sample count')}</button>` : ''}<button class="btn ghost" data-milaox>${T('Rehne do', 'रहने दो', 'Leave it')}</button></div>`
    : `<p>${T('Itna dena banta hai', 'इतना देना बनता है', 'You should pay')}</p><div class="big">${inr(r.payable)}</div>${r.short || r.over ? `<p class="src">${inr(r.printed)}${r.over ? ` − ${inr(r.over)} (${T('jod galat', 'जोड़ गलत', 'wrong total')})` : ''}${r.short ? ` − ${inr(r.short)} (${T('kam maal', 'कम माल', 'missing goods')})` : ''}</p>` : ''}
      <div class="go"><button class="btn" data-milaogo="got">${T(`${inr(r.payable)} likho`, `${inr(r.payable)} लिखो`, `Write ${inr(r.payable)}`)}</button>${r.short || r.over ? `<button class="btn ghost" data-milaogo="claim">${T('Poora bill likho, farak baad mein lunga', 'पूरा बिल लिखो, फर्क बाद में लूँगा', 'Write the full bill, claim the gap later')}</button>` : ''}<button class="btn ghost" data-milaox>${T('Rehne do', 'रहने दो', 'Leave it')}</button></div>
      ${any ? `<details class="src"><summary>${T('Supplier ko message', 'सप्लायर को मैसेज', 'Message for the supplier')}</summary><div class="msg" style="white-space:pre-wrap">${esc(milaoMsg(r))}</div><div class="go"><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(milaoMsg(r))}">${T('WhatsApp kholo', 'व्हाट्सऐप खोलो', 'Open WhatsApp')}</a></div></details>` : ''}`}</div>`;
}
const milaoMsg = r => claimText(L, { supplier: billFrom(milao.bill) || '', shop: B.d.shop.name, billNo: milao.bill.billNo, check: r });
function finishMilao(how) {
  const r = milaoRes(), b = milao.bill, who = billFrom(b), gap = Math.round(r.short + r.over), full = how === 'claim'; milao = null;
  const items = [...r.rows.map(x => ({ id: x.id, name: x.name, qty: x.got, rate: x.rate })), ...r.notOnBill.map(x => ({ id: x.id, name: B.item(x.id).name, qty: x.got }))].filter(x => x.qty > 0);
  draft ??= { lines: [], left: [] }; draft.lines.push({ id: 'b' + Date.now(), kind: 'delivery', who, items, bill: full ? Math.round(r.printed) : r.payable, paid: null, mode: 'cash', ask: 'settle', billNo: b.billNo }); draft.left.push(...b.unmatched);
  if (full && gap) draft.lines.push({ id: 'k' + Date.now(), kind: 'claim', who, amount: gap, what: [...r.rows.filter(x => x.money).map(x => `${x.name} × ${-x.gap}`), ...(r.over ? [T('jod ka farak', 'जोड़ का फर्क', 'wrong total')] : [])].join(', ') }); draw(true);
}

// ───────── money in hand, schemes, and closing the day ─────────
const rateOf = (i, S) => S.rates[i.id]?.rate ?? i.price * (1 - B.d.shop.margin / 100);
const perDay = (id, S) => { const s = B.d.mode === 'sample' && STOCK.find(x => x.id === id); if (s) return s.sales.slice(-28).reduce((a, b) => a + b, 0) / 28; const days = Math.round((new Date(B.today) - new Date(B.d.made)) / 864e5) + 1; return days >= 7 && S.sold[id] ? S.sold[id] / days : 0; };
function budget(money) {
  const S = B.state(), H = 10, goods = B.d.items.map(i => ({ id: i.id, name: i.name, pack: i.pack, price: i.price, cost: rateOf(i, S), shelf: S.shelf[i.id] || 0, demand: Math.round(perDay(i.id, S) * H) })).filter(g => g.demand > 0 && g.price > g.cost);
  if (!goods.length) return slip(`<p>${T('Iske liye kam se kam 7 din ki bikri chahiye. Tab tak "kya mangana hai" poocho.', 'इसके लिए कम से कम 7 दिन की बिक्री चाहिए। तब तक "क्या मँगाना है" पूछो।', 'I need at least 7 days of sales for this. Until then, ask "what should I order".')}</p>`);
  const p = planBudget(money, goods); if (!p.lines.length) return slip(`<p>${T(`${inr(money)} mein poori peti ka koi zaroori maal nahi aata.`, `${inr(money)} में पूरी पेटी का कोई ज़रूरी माल नहीं आता।`, `No whole case you need fits in ${inr(money)}.`)}</p>`);
  slip(`<h3>${T(`${inr(money)} mein yeh lo`, `${inr(money)} में यह लो`, `With ${inr(money)}, buy this`)}</h3><div class="lines">${p.lines.map(l => `<div class="ln"><span class="t">${esc(l.name)} × ${l.packs * l.pack}</span><span class="amt">${inr(l.cost)}</span><span></span><span class="s">${T(`${l.packs} peti, kamai andazan ${inr(l.earn)}`, `${l.packs} पेटी, कमाई अंदाज़न ${inr(l.earn)}`, `${l.packs} case${l.packs > 1 ? 's' : ''}, about ${inr(l.earn)} profit`)}</span></div>`).join('')}</div><p>${T(`Bachega ${inr(p.left)}. 10 din mein kamai andazan ${inr(p.earn)}.`, `बचेगा ${inr(p.left)}। 10 दिन में कमाई अंदाज़न ${inr(p.earn)}।`, `${inr(p.left)} left over. About ${inr(p.earn)} profit in 10 days.`)}</p>${how(T('Har poori peti ka mel jaancha: kitna 10 din mein bikega, pichhle bill ka rate, aur bechne ka daam. Jo nahi bikega use nahi gina. Jiska bill nahi hai uska rate aapke margin se maana hai.', 'हर पूरी पेटी का मेल जाँचा: कितना 10 दिन में बिकेगा, पिछले बिल का रेट, और बेचने का दाम। जो नहीं बिकेगा उसे नहीं गिना। जिसका बिल नहीं है उसका रेट आपके मार्जिन से माना है।', 'Every mix of whole cases was compared using likely sales in 10 days, the rate on your last bill and your selling price. Goods that would not sell are not counted. With no bill on record, the rate is assumed from your margin.'))}`);
}
function scheme(sc, text) {
  const S = B.state(), i = B.d.items.find(c => tok(text.toLowerCase()).some(w => c.aliases.includes(w))); if (!i) return slip(`<p>${T(`Kis cheez par? Jaise "maida ${sc.buy} par ${sc.free} free".`, `किस चीज़ पर? जैसे "मैदा ${sc.buy} पर ${sc.free} फ्री"।`, `On which item? For example "maida ${sc.buy} par ${sc.free} free".`)}</p>`);
  const r = schemeCheck({ ...sc, perDay: perDay(i.id, S), shelf: S.shelf[i.id] || 0, cost: rateOf(i, S) }), V = { take: T('Le lo', 'ले लो', 'Take it'), less: T('Kam lo ya mat lo', 'कम लो या मत लो', 'Take less, or skip it'), skip: T('Mat lo', 'मत लो', 'Skip it'), unknown: T('Abhi nahi bata sakta', 'अभी नहीं बता सकता', 'I cannot say yet') }[r.verdict];
  slip(`<h3>${V}</h3><p>${r.days === null ? T(`${esc(i.name)} roz kitna bikta hai, iski entry nahi hai.`, `${esc(i.name)} रोज़ कितना बिकता है, इसकी एंट्री नहीं है।`, `There is no record of how fast ${esc(i.name)} sells.`) : T(`${r.lot} ka maal bikne mein karib ${r.days} din lagenge. Bachat ${inr(r.saves)}, par ${inr(r.pay)} fasenge.`, `${r.lot} का माल बिकने में करीब ${r.days} दिन लगेंगे। बचत ${inr(r.saves)}, पर ${inr(r.pay)} फँसेंगे।`, `${r.lot} would take about ${r.days} days to sell. You save ${inr(r.saves)} but tie up ${inr(r.pay)}.`)}</p>${how(T(`Asli chhoot ${r.off}% hai, kyunki ${sc.free} free ${r.lot} mein se hai. Shelf par abhi ${S.shelf[i.id] || 0}. 21 din tak theek, 45 se zyada nahi.`, `असली छूट ${r.off}% है, क्योंकि ${sc.free} फ्री ${r.lot} में से है। शेल्फ पर अभी ${S.shelf[i.id] || 0}। 21 दिन तक ठीक, 45 से ज़्यादा नहीं।`, `The real discount is ${r.off}%, because ${sc.free} are free out of ${r.lot}. ${S.shelf[i.id] || 0} on the shelf now. Up to 21 days is fine, over 45 is not.`))}`);
}
function dayReport() {
  const S = B.state(), D = S.day, net = D.total * B.d.shop.margin / 100 - D.expense - D.staff, R = [[T('Bikri', 'बिक्री', 'Sales'), D.total], [T('Udhaar par gaya', 'उधार पर गया', 'Went on udhaar'), D.credit], [T('Purana udhaar aaya', 'पुराना उधार आया', 'Old udhaar came in'), D.collected], [T('Supplier ko diya', 'सप्लायर को दिया', 'Paid to suppliers'), D.suppliers], [T('Kharcha', 'खर्च', 'Costs'), D.expense + D.staff], [T('Kamai, andaza', 'कमाई, अंदाज़ा', 'Profit, an estimate'), net]].filter(r => Math.round(r[1]));
  const cnt = S.counts.some(c => c.day === B.today); slip(`<h3>${T('Aaj ka hisaab', 'आज का हिसाब', "Today's accounts")}</h3><div class="lines">${R.map(r => `<div class="ln"><span class="t">${r[0]}</span><span class="amt">${inr(r[1])}</span></div>`).join('')}</div><p>${cnt ? T('Galla gin liya hai.', 'गल्ला गिन लिया है।', 'The cash has been counted.') : T(`Galle mein ${inr(D.cash)} hona chahiye. Ginkar bolo: "galle mein ... hai".`, `गल्ले में ${inr(D.cash)} होना चाहिए। गिनकर बोलो: "गल्ले में ... है"।`, `The galla should have ${inr(D.cash)}. Count it and say "galle mein ... hai".`)}</p>${chips([[T('Kal kya mangana hai?', 'कल क्या मँगाना है?', 'What should I order?'), T('Kal kya mangana hai?', 'कल क्या मँगाना है?', 'What should I order?')], ['Aaj kya karna hai?', T('Kya baaki hai?', 'क्या बाकी है?', 'What is left to do?')]])}`);
}
function order(o) {
  draft ??= { lines: [], left: [] }; const short = o.lines.filter(l => l.short).map(l => l.name);
  draft.lines.push({ id: 'o' + Date.now(), kind: 'sale', who: o.customer, bill: o.total, paid: o.mode === 'khata' ? 0 : o.mode ? o.total : null, mode: o.mode === 'upi' ? 'upi' : 'cash', items: o.lines.map(l => ({ id: l.id, name: l.name, qty: l.packs, amount: l.amount })), ask: o.customer ? (o.mode ? null : 'settle') : 'who', next: o.mode ? null : 'settle' }); draft.left.push(...o.unknown);
  slip(`<h3>${T('Order pack karo', 'ऑर्डर पैक करो', 'Pack this order')}</h3><div class="lines">${o.lines.map(l => `<div class="ln"><span class="t">${esc(l.name)} × ${l.packs}</span><span class="amt">${inr(l.amount)}</span><span></span>${l.short ? `<span class="s warn-t">${T('Shelf par kam hai', 'शेल्फ पर कम है', 'Not enough on the shelf')}</span>` : ''}</div>`).join('')}</div><div class="chips"><a target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(orderReply(o, B.d.shop.name))}">${T('WhatsApp par bill bhejo', 'व्हाट्सऐप पर बिल भेजो', 'Send the bill on WhatsApp')}</a></div>`); draw(true);
}
async function photo(f) {
  push({ from: 'me', text: '📷 ' + f.name }); const m = { from: 'tarazu', html: `<p>${T('Photo padh raha hoon…', 'फोटो पढ़ रहा हूँ…', 'Reading the photo…')}</p>` }; push(m);
  try {
    if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    const text = (await window.Tesseract.recognize(f, 'eng')).data.text; thread = thread.filter(x => x !== m);
    if (parseSupplierBill(text, B.d.items).lines.length) return bill(parseSupplierBill(text, B.d.items));
    if (parseScreenshotText(text).amount) return shot(text);
    slip(`<p>${T('Is photo mein bill ya payment nahi mila. Saaf photo lo, ya likh kar batao.', 'इस फोटो में बिल या पेमेंट नहीं मिला। साफ फोटो लो, या लिखकर बताओ।', 'I could not find a bill or a payment in this photo. Take a clearer one, or type it.')}</p>`);
  } catch { thread = thread.filter(x => x !== m); slip(`<p>${T('Photo padhne ke liye pehli baar internet chahiye. Abhi likh kar batao.', 'फोटो पढ़ने के लिए पहली बार इंटरनेट चाहिए। अभी लिखकर बताओ।', 'Reading photos needs internet the first time. Type it for now.')}</p>`); }
}

// ───────── drawing ─────────
function draw(down) {
  const t = $('#thread');
  t.innerHTML = `${thread.length ? '' : `<div class="slip">${todo() || `<h3>${T('Namaste!', 'नमस्ते!', 'Hello!')}</h3><p>${T('Aaj dukaan mein kya hua, bas bol do.', 'आज दुकान में क्या हुआ, बस बोल दो।', 'Just tell me what happened in the shop today.')}</p>`}</div>`}${thread.map((m, i) => m.from === 'me' ? `<div class="me">${esc(m.text)}</div>` : `<div class="slip ${m.cls || ''} ${down && i === thread.length - 1 && !draft ? 'new' : ''}">${m.html}</div>`).join('')}${milao ? milaoView() : ''}${draft ? draftView() : ''}`;
  if (down) { t.scrollTop = t.scrollHeight; const m = milao && !draft && $('#milao'); if (m && m.offsetHeight > t.clientHeight - 20) t.scrollTop = m.offsetTop - t.offsetTop - 8; }
}
function labels() {
  document.documentElement.lang = L === 'hi' ? 'hi' : 'en';
  const X = { talk: T('Baat', 'बात', 'Talk'), khata: T('Khata', 'खाता', 'Khata'), stock: T('Stock', 'स्टॉक', 'Stock'), books: T('Hisaab', 'हिसाब', 'Accounts') }; $$('[data-t]').forEach(e => { e.textContent = X[e.dataset.t]; });
  $('#box').placeholder = innerWidth < 480 ? T('Bolo ya likho', 'बोलो या लिखो', 'Say or type it') : T('Bolo, likho ya paste karo', 'बोलो, लिखो या पेस्ट करो', 'Say it, type it, or paste a message');
  $('#quick').innerHTML = `<button data-free class="hf ${free ? 'on' : ''}" aria-pressed="${free}">${free ? T('Sun raha hoon, ruko bolo', 'सुन रहा हूँ, रुको बोलो', 'Listening, say stop') : T('Haath khaali nahi?', 'हाथ खाली नहीं?', 'Hands full?')}</button>` + [[T('Udhaar', 'उधार', 'Udhaar'), T(' ko  udhaar', ' को  उधार', ' took  on udhaar')], [T('Paise aaye', 'पैसे आए', 'Money came'), T(' ne  diye', ' ने  दिए', ' paid ')], [T('Khatam', 'खत्म', 'Sold out'), T(' khatam', ' खत्म', ' finished')], [T('Kharcha', 'खर्च', 'Expense'), T('light bill  diya', 'बिजली बिल  दिया', 'light bill  paid')], [T('Galla gino', 'गल्ला गिनो', 'Count cash'), T('galle mein  hai', 'गल्ले में  है', 'galla ')]].map(([n, t]) => `<button data-fill="${esc(t)}">${n}</button>`).join('');
  $('#try').innerHTML = B.d?.mode !== 'sample' ? '' : `<h4>${T('Yeh karke dekho', 'यह करके देखो', 'Try these')}</h4>` + MOMENTS.map((m, i) => `<button data-m="${i}">${T(...m.n)}</button>`).join('');
}
const MOMENTS = [
  { n: ['Maal aaya: ginti aur bill milao', 'माल आया: गिनती और बिल मिलाओ', 'Goods arrive: count against the bill'], s: SAMPLE_BILL },
  { n: ['Poora din, ek saans mein', 'पूरा दिन, एक साँस में', 'A whole day in one breath'], s: 'aaj galle mein 580 hai, Ravi ne 500 ka saman liya 200 diye, maida khatam, light bill 900 diya, chhotu ko 500 advance' },
  { n: ['WhatsApp par order aaya', 'व्हाट्सऐप पर ऑर्डर आया', 'An order comes on WhatsApp'], s: 'Meena: ' + ORDERS_IN[0].text },
  { n: ['Customer ne screenshot dikhaya', 'ग्राहक ने स्क्रीनशॉट दिखाया', 'A customer shows a screenshot'], s: `Payment Successful\n₹1,500\nPaid to LAXMI KIRANA\nUPI transaction ID ${REF.ravi}` },
  { n: ['Bank ka message aaya', 'बैंक का मैसेज आया', 'A bank message arrives'], s: INBOX[2].text },
  { n: ['"Galti se bhej diya, wapas karo"', '"गलती से भेज दिया, वापस करो"', '"Sent by mistake, return it"'], s: 'usne galti se 5000 bheja, wapas maang raha hai' },
  { n: ['5,000 mein kya mangaun?', '5,000 में क्या मँगाऊँ?', 'What should I buy with ₹5,000?'], s: '5000 mein kya mangaun?' }, { n: ['Maida 40 par 4 free, loon?', 'मैदा 40 पर 4 फ्री, लूँ?', 'Maida, buy 40 get 4 free?'], s: 'maida 40 par 4 free, loon?' }, { n: ['Dukaan band karo', 'दुकान बंद करो', 'Close the shop'], s: 'dukaan band karo' },
  { n: ['Kal kya mangana hai?', 'कल क्या मंगाना है?', 'What should I order?'], s: 'Kal kya mangana hai?' }, { n: ['Aaj kitna kamaya?', 'आज कितना कमाया?', 'What did I earn today?'], s: 'Aaj kitna kamaya?' },
];
function head() {
  const S = B.state(), D = S.day, owed = Object.values(S.people).reduce((s, p) => s + Math.max(0, p.due), 0);
  $('#shopBtn').textContent = B.d.shop.name; $('#sum').innerHTML = `<span class="day">${new Date(B.today + 'T12:00:00').toLocaleDateString(L === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span><span>${T('Bikri', 'बिक्री', 'Sales')}<b>${inr(D.total)}</b></span><span>${T('Galla', 'गल्ला', 'Cash')}<b>${inr(D.cash)}</b></span><span>${T('Baaki', 'बाकी', 'Owed')}<b>${inr(owed)}</b></span>`;
  const g = D.goods, m = D.money, d = g - m; $('#weights').innerHTML = `<div>${T('Maal gaya', 'माल गया', 'Goods out')}<b>${inr(g)}</b></div><div>${T('Paisa aaya', 'पैसा आया', 'Money in')}<b>${inr(m)}</b></div><p>${d > 0 ? T(`Aaj ${inr(d)} khate par gaya`, `आज ${inr(d)} खाते पर गया`, `${inr(d)} went on the khata today`) : d < 0 ? T(`Aaj ${inr(-d)} purana udhaar aaya`, `आज ${inr(-d)} पुराना उधार आया`, `${inr(-d)} of old udhaar came back today`) : T('Aaj ka taraju barabar', 'आज का तराजू बराबर', 'Level today')}</p>`;
}
const customerFor = p => { const c = CUSTOMERS.find(c => c.name === p.name), day = d => Math.round((new Date(B.today) - new Date(d)) / 864e5), history = p.log.flatMap(e => [e.data.bill > e.data.paid ? { type: 'credit', amount: e.data.bill - e.data.paid, day: day(e.day) } : null, e.data.paid > e.data.bill ? { type: 'payment', amount: e.data.paid - e.data.bill, day: day(e.day) } : null].filter(Boolean)); const months = Math.max(1, Math.round((history[0]?.day || 0) / 30)); return { history, promises: B.d.mode === 'sample' && c ? c.promises : [], monthsAsCustomer: c && B.d.mode === 'sample' ? c.monthsAsCustomer : months, monthlySpend: c && B.d.mode === 'sample' ? c.monthlySpend : p.taken / months }; };
let open1 = null;
function vKhata() {
  const S = B.state(), P = Object.values(S.people).sort((a, b) => b.due - a.due), p = open1 && S.people[open1];
  if (p) {
    const t = bharosa(customerFor(p)), when = new Date().getHours(), sent = B.d.entries.filter(e => e.kind === 'nudge' && e.data.who === p.name), ago = sent.length ? Math.round((new Date(B.today) - new Date(sent[sent.length - 1].day)) / 864e5) : null, gate = reminderAllowed({ now: new Date(), lastSentDaysAgo: ago, sentThisWeek: sent.filter(e => e.day > shift(B.today, -7)).length, festivalToday: !!festivalOn(B.today) }), msg = reminderText(L === 'hi' ? 'hi' : 'en', first(p.name), p.due, B.d.shop.name);
    $('#v-khata').innerHTML = `<div class="go" style="margin:0 0 8px"><button class="btn sm ghost" data-back>← ${T('Sab log', 'सब लोग', 'Everyone')}</button></div><h2>${esc(p.name)}</h2><div class="cols"><div class="sheet"><p>${T('Baaki', 'बाकी', 'Owes')}</p><div class="big ${p.due > 0 ? 'red' : ''}">${inr(Math.max(0, p.due))}</div>${p.log.slice(-14).reverse().map(e => `<div class="pl"><b>${nice(e.day)}</b><span class="amt">${inr(e.due)}</span><small>${e.data.bill ? T('liya ', 'लिया ', 'took ') + inr(e.data.bill) : ''}${e.data.bill && e.data.paid ? ', ' : ''}${e.data.paid ? T('diya ', 'दिया ', 'paid ') + inr(e.data.paid) + (e.data.ref ? ' UPI' : '') : ''}</small></div>`).join('')}</div>
      <div><div class="sheet"><h3>Bharosa <span class="band-t ${t.band}">${t.score}/100</span></h3><ul class="why">${t.reasons.map(r => `<li><span class="p ${r.pts >= 0 ? 'g' : 'b'}">${r.pts > 0 ? '+' : ''}${r.pts}</span>${esc(r.text)}</li>`).join('')}</ul><p class="src">${T(`Is hisaab se udhaar ${inr(t.limit)} tak theek hai. Faisla aapka.`, `इस हिसाब से उधार ${inr(t.limit)} तक ठीक है। फैसला आपका।`, `By this, udhaar up to ${inr(t.limit)} is comfortable. The decision is yours.`)}</p></div>
      ${p.due > 0 ? `<div class="sheet"><h3>${T('Pyaar se yaad dilao', 'प्यार से याद दिलाओ', 'A polite reminder')}</h3><div class="msg">${esc(msg)}</div><div class="go">${gate.ok ?? gate.allowed ? `<a class="btn sm" data-nudge="${esc(p.name)}" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${T('WhatsApp kholo', 'व्हाट्सऐप खोलो', 'Open WhatsApp')}</a>` : `<p class="gate no">${esc(gate.reason || gate.why || '')}</p>`}</div></div>` : ''}</div></div>`; return;
  }
  $('#v-khata').innerHTML = `<h2>${T('Khata', 'खाता', 'Khata')}</h2><div class="cols"><div class="sheet"><h3>${T('Lena hai', 'लेना है', 'To collect')}</h3>${P.length ? P.map(p => `<button class="pl" data-p="${esc(p.name)}"><b>${esc(p.name)}</b><span class="amt">${p.due < 0 ? T('jama ', 'जमा ', 'advance ') + inr(-p.due) : inr(p.due)}</span><small>${T('Aakhri entry ', 'आखिरी एंट्री ', 'Last entry ') + nice(p.last)}</small></button>`).join('') : `<p>${T('Abhi koi khata nahi. Baat mein bolo: "Ravi ko 200 udhaar".', 'अभी कोई खाता नहीं। बात में बोलो: "रवि को 200 उधार"।', 'No one yet. In Talk, say "Ravi ko 200 udhaar".')}</p>`}</div>
    <div class="sheet"><h3>${T('Dena hai', 'देना है', 'To pay')}</h3>${Object.values(S.owe).filter(o => o.due > 0).map(o => `<div class="pl"><b>${esc(o.name)}</b><span class="amt">${inr(o.due)}</span><small>${o.bills.map(b => inr(b.left) + (b.due ? ', ' + nice(b.due) : '')).join('; ')}</small></div>`).join('') || `<p>${T('Kisi supplier ka baaki nahi.', 'किसी सप्लायर का बाकी नहीं।', 'You owe no supplier.')}</p>`}</div></div>`;
}
function vStock() {
  const S = B.state(), { plan, why } = restock(), sup = supplierOrders(plan, B.d.suppliers, B.d.items, B.d.shop);
  $('#v-stock').innerHTML = `<h2>${T('Stock', 'स्टॉक', 'Stock')}</h2><div class="cols"><div class="sheet"><h3>${T('Shelf par', 'शेल्फ पर', 'On the shelf')}</h3>${B.d.items.map(i => { const n = S.shelf[i.id], top = Math.max(i.shelf0 || 0, i.pack, n, 1); return `<div class="pl"><b>${esc(i.name)}</b><span class="amt">${n}</span><small>${inr(i.price)}${why[i.id] ? ', ' + esc(why[i.id]) : ''}</small><span class="lvl"><i class="${n / top < .3 ? 'low' : ''}" style="width:${Math.min(100, n / top * 100)}%"></i></span></div>`; }).join('')}
      <form class="go" id="newItem"><input type="text" name="n" placeholder="${T('Naya item', 'नया आइटम', 'New item')}" required style="flex:2"><input type="number" name="p" placeholder="₹" min="1" required style="flex:1;min-width:80px"><button class="btn sm">${T('Jodo', 'जोड़ो', 'Add')}</button></form></div>
    <div>${sup.length ? sup.map(o => `<div class="sheet"><h3>${esc(o.supplier.name)}</h3><div class="msg" style="white-space:pre-wrap">${esc(o.text)}</div><div class="go"><a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(o.text)}">${T('WhatsApp kholo', 'व्हाट्सऐप खोलो', 'Open WhatsApp')}</a></div></div>`).join('') : `<div class="sheet"><p>${T('Abhi kuch mangana zaroori nahi.', 'अभी कुछ मँगाना ज़रूरी नहीं।', 'Nothing needs ordering right now.')}</p></div>`}</div></div>`;
}
const KIND = { sale: ['Khata', 'खाता', 'Khata'], counter: ['Bikri', 'बिक्री', 'Sale'], daysale: ['Din ki bikri', 'दिन की बिक्री', 'Day sale'], expense: ['Kharcha', 'खर्च', 'Expense'], staff: ['Helper', 'हेल्पर', 'Helper'], home: ['Ghar', 'घर', 'Home'], delivery: ['Maal aaya', 'माल आया', 'Delivery'], suppay: ['Supplier ko', 'सप्लायर को', 'To supplier'], soldout: ['Khatam', 'खत्म', 'Sold out'], spoiled: ['Kharab', 'खराब', 'Spoiled'], count: ['Galla gina', 'गल्ला गिना', 'Counted'], open: ['Subah ka galla', 'सुबह का गल्ला', 'Opening cash'], remind: ['Yaad', 'याद', 'Reminder'], claim: ['Claim', 'क्लेम', 'Claim'], back: ['Wapas liya', 'वापस लिया', 'Taken back'], done: ['Ho gaya', 'हो गया', 'Done'], nudge: ['Yaad dilaya', 'याद दिलाया', 'Reminded'] };
function vBooks() {
  const S = B.state(), mo = B.today.slice(0, 7), own = Object.entries(S.days).filter(([d]) => d.startsWith(mo)).reduce((s, [, d]) => s + (d.total ?? 0), 0), g = gstPeriod({ months: B.d.mode === 'sample' ? MONTHS_SO_FAR : [{ label: 'This month', sales: own }], mix: GST_SETUP.mix, scheme: 'composition', today: B.today });
  const E = B.d.entries.filter(e => e.day === B.today || e.id > B.d.entries.length - 12).slice(-40).reverse();
  $('#v-books').innerHTML = `<h2>${T('Hisaab', 'हिसाब', 'Accounts')}</h2><div class="cols"><div class="sheet"><h3>${T('Entries', 'एंट्री', 'Entries')}</h3>${E.map(e => `<div class="pl" ${S.gone.has(e.id) ? 'style="opacity:.5;text-decoration:line-through"' : ''}><b>${T(...(KIND[e.kind] || [e.kind, e.kind, e.kind]))}${e.data.who || e.data.what || e.data.name ? ': ' + esc(e.data.who || e.data.what || e.data.name) : ''}</b><span class="amt">${e.data.of ? '#' + e.data.of : e.data.amount !== undefined ? inr(e.data.amount) : e.data.bill || e.data.paid ? inr(e.data.bill || e.data.paid) : e.data.qty ?? ''}</span><small>${nice(e.day)}, ${e.at.slice(11, 16)} <span class="hash">#${e.id} ${e.hash.slice(0, 8)}</span></small></div>`).join('')}</div>
    <div><div class="sheet"><h3>${T('Khata kisi ne badla?', 'खाता किसी ने बदला?', 'Has anyone changed the khata?')}</h3><p class="note">${T('Har entry par pichhli entry ki chhaap hai. Ek bhi badli to pata chal jayega.', 'हर एंट्री पर पिछली एंट्री की छाप है। एक भी बदली तो पता चल जाएगा।', 'Each entry carries the fingerprint of the one before it, so a changed one shows up.')}</p><div class="go"><button class="btn sm" id="chk">${T('Jaancho', 'जाँचो', 'Check it')}</button></div><p id="chkOut" style="margin-top:8px;font-weight:600"></p></div>
    <div class="sheet"><h3>GST</h3><div class="kv"><span>${T('Is mahine ka andaza', 'इस महीने का अंदाज़ा', 'This month, estimate')}</span><b>${inr(g.monthTax)}</b></div>${g.due.map(d => `<div class="kv"><span>${d.form}</span><b>${d.date}</b></div>`).join('')}<p class="note">${T('Composition scheme, 1%. Return CA ya portal se bharo.', 'कंपोज़िशन स्कीम, 1%। रिटर्न सीए या पोर्टल से भरो।', 'Composition scheme at 1%. File through your CA or the portal.')}</p></div>
    <div class="sheet"><h3>${T('Sambhal kar rakho', 'सँभालकर रखो', 'Keep it safe')}</h3><p class="note">${T('Khata isi phone ke browser mein hai. Browser ka data saaf kiya to chala jayega, isliye backup lete raho.', 'खाता इसी फ़ोन के ब्राउज़र में है। ब्राउज़र का डेटा साफ किया तो चला जाएगा, इसलिए बैकअप लेते रहो।', 'The khata lives in this browser only. Clearing browser data erases it, so take backups.')}</p><div class="go"><button class="btn sm" id="bk">Backup</button><button class="btn sm ghost" id="csv">CSV</button><label class="btn sm ghost">${T('Backup kholo', 'बैकअप खोलो', 'Open a backup')}<input type="file" id="rst" accept=".json" hidden></label></div>
      <label class="kv" style="margin-top:12px;align-items:center"><span>${T('Aam margin %', 'आम मार्जिन %', 'Usual margin %')}</span><input type="number" id="mg" min="1" max="80" value="${B.d.shop.margin}" style="width:86px"></label></div></div></div>`;
}
const VIEW = { khata: vKhata, stock: vStock, books: vBooks }; let view = 'talk';
function go(v) { const [a, b] = [v.split(':')[0], v.slice(v.indexOf(':') + 1)]; view = a; open1 = v.includes(':') ? b : null; $$('#tabs button').forEach(x => x.classList.toggle('on', x.dataset.v === a)); $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + a)); VIEW[a]?.(); if (a === 'talk') { const t = $('#thread'); t.scrollTop = t.scrollHeight; } }
const down = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };

// ───────── shops ─────────
const dlg = $('#dlg');
function shops() {
  let own = null; try { own = JSON.parse(localStorage.getItem('tarazu.shop.own'))?.shop?.name; } catch { /* none */ }
  dlg.innerHTML = `<h2>${T('Kaunsi dukaan?', 'कौन सी दुकान?', 'Which shop?')}</h2><div class="go" style="flex-direction:column;align-items:stretch"><button class="btn ${B.d.mode === 'sample' ? '' : 'ghost'}" data-open="sample">Laxmi Kirana (${T('namoona', 'नमूना', 'sample')})</button>${own ? `<button class="btn ${B.d.mode === 'own' ? '' : 'ghost'}" data-open="own">${esc(own)}</button>` : `<button class="btn brass" data-new>${T('Apni dukaan shuru karo', 'अपनी दुकान शुरू करो', 'Start my own shop')}</button>`}${B.d.mode === 'sample' ? `<button class="btn ghost" data-reset>${T('Namoona phir se shuru', 'नमूना फिर से शुरू', 'Start the sample again')}</button>` : ''}</div>`; dlg.showModal();
}
function setup() {
  dlg.innerHTML = `<form method="dialog" id="mk"><h2>${T('Apni dukaan', 'अपनी दुकान', 'Your shop')}</h2><label>${T('Dukaan ka naam', 'दुकान का नाम', 'Shop name')}</label><input type="text" name="name" required maxlength="40"><label>${T('Ilaaka', 'इलाका', 'Area')}</label><input type="text" name="area" maxlength="60"><label>${T('Abhi galle mein kitna hai?', 'अभी गल्ले में कितना है?', 'Cash in the galla now')}</label><input type="number" name="open" min="0"><label><input type="checkbox" name="list" checked style="width:20px;height:20px;vertical-align:-4px;accent-color:var(--green)"> ${T('Aam kirana ke 13 item jod do', 'आम किराना के 13 आइटम जोड़ दो', 'Add 13 common kirana items')}</label><div class="go"><button class="btn">${T('Shuru karo', 'शुरू करो', 'Start')}</button></div></form>`;
  $('#mk').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target), { CATALOGUE } = await import('../js/shop.js'); await B.create({ name: f.get('name').trim(), area: (f.get('area') || '').trim(), opening: +f.get('open') || 0, items: f.get('list') ? CATALOGUE.map(c => ({ ...c, shelf0: 0 })) : [] }); thread = []; draft = milao = null; dlg.close(); labels(); refresh(); go('talk'); };
}
function guide() {
  dlg.innerHTML = `<h2>${T('Bas bolo.', 'बस बोलो।', 'Just say it.')}</h2><ol class="first"><li><b>${T('Jo hua, waise hi bolo', 'जो हुआ, वैसे ही बोलो', 'Tell it as it happened')}</b><br>"Ravi ne 500 ka saman liya, 200 diye, maida khatam"</li><li><b>${T('Main padh kar sunaunga', 'मैं पढ़कर सुनाऊँगा', 'I read it back')}</b><br>${T('Aapke "haan" ke bina kuch nahi likhta.', 'आपके "हाँ" के बिना कुछ नहीं लिखता।', 'Nothing is written without your yes.')}</li><li><b>${T('Phir kuch bhi poocho', 'फिर कुछ भी पूछो', 'Then ask anything')}</b><br>"Ravi ka kitna baaki hai?"</li></ol><p class="note">${T('Yeh ek namoona dukaan hai. Upar naam dabakar apni dukaan shuru kar sakte ho.', 'यह एक नमूना दुकान है। ऊपर नाम दबाकर अपनी दुकान शुरू कर सकते हो।', 'This is a sample shop. Tap its name at the top to start your own.')}</p><div class="go"><button class="btn" data-close>${T('Chalo', 'चलो', "Let's go")}</button></div>`; dlg.showModal(); try { localStorage.setItem('tarazu.seen', '1'); } catch { /* private window */ }
}
function refresh() { head(); VIEW[view]?.(); draw(); }

// ───────── hands and voice ─────────
const box = $('#box'), grow = () => { box.style.height = 'auto'; box.style.height = Math.min(150, box.scrollHeight) + 'px'; };
box.addEventListener('input', grow); box.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#form').requestSubmit(); } });
$('#form').onsubmit = e => { e.preventDefault(); const t = box.value; box.value = ''; grow(); say(t); };
$('#photo').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) photo(f); };
$('#mic').onclick = () => { const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return toast(T('Awaaz Chrome mein chalti hai. Yahan likh do.', 'आवाज़ क्रोम में चलती है। यहाँ लिख दो।', 'Voice works in Chrome. Type it here.')); if ($('#mic').rec) return $('#mic').rec.stop(); const r = new SR(); $('#mic').rec = r; r.lang = L === 'en' ? 'en-IN' : 'hi-IN'; r.interimResults = true; $('#mic').classList.add('rec'); let fin = ''; r.onresult = ev => { fin = [...ev.results].map(x => x[0].transcript).join(' '); box.value = fin; grow(); }; r.onerror = () => toast(T('Saaf nahi suna, phir bolo', 'साफ नहीं सुना, फिर बोलो', 'Did not hear clearly, try again')); r.onend = () => { $('#mic').rec = null; $('#mic').classList.remove('rec'); if (fin) { box.value = ''; grow(); say(fin); } }; r.start(); };
// hands-free: it listens, writes the slip, says it aloud, then listens again. "Ruko" or four quiet minutes stops it.
let free = false, ear = null, quietT = 0; const SRec = window.SpeechRecognition || window.webkitSpeechRecognition;
function aloud() {
  const d = document.createElement('div'); if (milao?.bill) { const r = milaoRes(); return r.open ? T(`${r.open} cheez ginna baaki hai`, `${r.open} चीज़ गिनना बाकी है`, `${r.open} items left to count`) : [r.short ? T(`${r.short} rupaye ka maal kam aaya.`, `${r.short} रुपये का माल कम आया।`, `Goods worth ${r.short} rupees are missing.`) : T('Ginti barabar hai.', 'गिनती बराबर है।', 'The count matches.'), T(`${r.payable} rupaye dena banta hai. Likh doon?`, `${r.payable} रुपये देना बनता है। लिख दूँ?`, `You should pay ${r.payable} rupees. Shall I write it?`)].join(' '); }
  if (milao) { const n = Object.keys(milao.counts).length; return T(`${n} cheez gin li. Ab bill dikhao.`, `${n} चीज़ गिन ली। अब बिल दिखाओ।`, `${n} items counted. Now show me the bill.`); }
  if (draft) { const o = draft.lines.find(need); if (o) return Q[need(o)](o)[0]; d.innerHTML = draft.lines.map(l => { const v = lineView(l); return `${v.t} ${v.amt ? inr(v.amt) : ''}. ${v.s || ''}`; }).join(' ') + ' ' + T('Likh doon?', 'लिख दूँ?', 'Shall I write it?'); } else { const m = thread.at(-1); if (m?.from !== 'tarazu') return ''; d.innerHTML = m.html; d.querySelectorAll('.chips,.go,details,.src').forEach(x => x.remove()); d.querySelectorAll('h3,p,.ln,.big,.t,.amt').forEach(x => x.append('. ')); }
  return d.textContent.replace(/₹\s?([\d,]+)/g, (_, n) => n.replace(/,/g, '') + T(' rupaye', ' रुपये', ' rupees')).replace(/−/g, 'minus ').replace(/[\s.]*\.\s*/g, '. ').trim().slice(0, 320);
}
function speak(text, then) { if (!text || !window.speechSynthesis) return then(); const u = new SpeechSynthesisUtterance(text); u.lang = L === 'en' ? 'en-IN' : 'hi-IN'; let done = false; const end = () => { if (!done) { done = true; then(); } }; u.onend = u.onerror = end; setTimeout(end, 2500 + text.length * 110); speechSynthesis.cancel(); speechSynthesis.speak(u); }
function hands(on) {
  if (on && !SRec) return toast(T('Awaaz Chrome mein chalti hai. Yahan likh do.', 'आवाज़ क्रोम में चलती है। यहाँ लिख दो।', 'Voice works in Chrome. Type it here.'));
  free = on; clearTimeout(quietT); document.body.classList.toggle('free', on); labels(); if (!on) { ear?.abort(); ear = null; window.speechSynthesis?.cancel(); return; }
  go('talk'); speak(T('Boliye.', 'बोलिए।', 'Go ahead.'), listen);
}
function listen() {
  if (!free) return; const r = ear = new SRec(); let fin = ''; r.lang = L === 'en' ? 'en-IN' : 'hi-IN'; r.interimResults = true; clearTimeout(quietT); quietT = setTimeout(() => hands(false), Math.max(1000, 240000 - (Date.now() - (listen.heard ??= Date.now()))));
  r.onresult = ev => { fin = [...ev.results].map(x => x[0].transcript).join(' '); box.value = fin; grow(); };
  r.onerror = ev => { if (/not-allowed|service/.test(ev.error)) { hands(false); toast(T('Mic ki ijaazat do', 'माइक की इजाज़त दो', 'Allow the microphone')); } };
  r.onend = () => { if (ear !== r || !free) return; box.value = ''; grow(); if (!fin.trim()) return void setTimeout(listen, 250); listen.heard = Date.now(); if (/^(ruko|bas|stop|रुको|बस)\b/i.test(fin.trim() + ' ') || /^(रुको|बस)$/.test(fin.trim())) return hands(false); say(fin); setTimeout(() => speak(aloud(), listen), 350); }; r.start();
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if (d.v) return go(d.v); if (d.go) return go(d.go); if (d.p) return go('khata:' + d.p); if ('back' in d) return go('khata');
  if (d.say) return say(d.say); if (d.m) { go('talk'); return say(MOMENTS[+d.m].s); }
  if (d.fill !== undefined && b.closest('#quick')) { box.value = d.fill; box.focus(); const at = d.fill.indexOf('  '); const p = d.fill.startsWith(' ') ? 0 : at >= 0 ? at + 1 : d.fill.length; box.setSelectionRange(p, p); return; }
  if (d.ct) { const c = milao.counts, n = c[d.ct] ?? (milao.bill?.lines.find(l => l.id === d.ct)?.units ?? 0); c[d.ct] = Math.max(0, n + +d.by); draw(); return weighMilao(); } if ('milaorest' in d) return milaoRest(); if ('milaox' in d) return say('rehne do', { quiet: true }); if (d.milaogo) return finishMilao(d.milaogo); if ('samplebill' in d) return bill(parseSupplierBill(SAMPLE_BILL, B.d.items)); if ('free' in d) return hands(!free);
  if (d.pick) return apply(draft.lines.find(l => l.id === d.pick), d.k);
  if (d.drop) { draft.lines = draft.lines.filter(l => l.id !== d.drop); if (!draft.lines.length) draft = null; return draw(); }
  if (d.fix) { draft.lines.find(l => l.id === d.fix).edit = true; draw(); const i = $(`[data-edit="${d.fix}"]`); i.focus(); i.select(); return; }
  if (d.undo) return undo(d.undo.split(',').map(Number)); if (d.done) { await B.add([{ kind: 'done', data: { of: +d.done } }]); return; }
  if (d.nudge) return void B.add([{ kind: 'nudge', data: { who: d.nudge } }]);
  if (d.open) { await B.open(d.open); thread = []; draft = milao = null; dlg.close(); labels(); refresh(); return go('talk'); } if ('new' in d) return setup(); if ('reset' in d) { await B.reset(); thread = []; draft = milao = null; dlg.close(); refresh(); return go('talk'); } if ('close' in d) return dlg.close();
  if (b.id === 'save') return save(); if (b.id === 'cancel') return say('nahi', { quiet: true }); if (b.id === 'shopBtn') return shops();
  if (b.id === 'chk') { const r = await B.verify(); $('#chkOut').innerHTML = r.ok ? `<span class="band-t trusted">✓ ${T(`Sab ${r.n} entry sahi hain.`, `सब ${r.n} एंट्री सही हैं।`, `All ${r.n} entries are as written.`)}</span>` : `<span class="band-t careful">✗ ${T(`Entry #${r.at} badli gayi hai.`, `एंट्री #${r.at} बदली गई है।`, `Entry #${r.at} was changed.`)}</span>`; }
  if (b.id === 'bk') down(`tarazu-backup-${B.today}.json`, B.backup(), 'application/json'); if (b.id === 'csv') down(`tarazu-${B.today}.csv`, '\ufeff' + B.csv(), 'text/csv');
});
document.addEventListener('submit', e => { const f = e.target; if (f.dataset.namef) { e.preventDefault(); const v = f.querySelector('input').value.trim(); if (v) { const l = draft.lines.find(x => x.id === f.dataset.namef); apply(l, 'name:' + v); l.isNew = !B.state().people[v] && l.kind === 'sale'; draw(); } } if (f.dataset.numf) { e.preventDefault(); const v = +f.querySelector('input').value; if (v > 0) apply(draft.lines.find(x => x.id === f.dataset.numf), `${f.dataset.a}:${v}`); } if (f.id === 'newItem') { e.preventDefault(); const x = new FormData(f); B.addItem(x.get('n').trim(), +x.get('p')); vStock(); } });
document.addEventListener('change', async e => { const t = e.target; if (t.dataset.ctin) { const v = parseInt(t.value, 10); if (v >= 0) milao.counts[t.dataset.ctin] = v; else delete milao.counts[t.dataset.ctin]; draw(); return weighMilao(); } if (t.dataset.edit) { const l = draft?.lines.find(x => x.id === t.dataset.edit), v = Math.round(+t.value); if (!l) return; l.edit = false; if (v > 0) { if (l.kind === 'sale') { if (l.bill) l.bill = v; else l.paid = v; } else if (l.kind === 'delivery') l.bill = v; else l.amount = v; } draw(); }
  if (t.id === 'lang') { L = t.value; try { localStorage.setItem('tarazu.applang', L); } catch { /* private window */ } labels(); refresh(); } if (t.id === 'mg') { B.d.shop.margin = Math.min(80, Math.max(1, +t.value || 12)); B.save(); }
  if (t.id === 'rst' && t.files[0]) { try { const n = await B.restore(await t.files[0].text()); toast(`${n} ${T('entry wapas aa gayi', 'एंट्री वापस आ गई', 'entries restored')}`); thread = []; draft = null; labels(); refresh(); } catch (x) { toast(x.message.startsWith('Unexpected') || x instanceof SyntaxError ? 'This is not a Tarazu backup file.' : x.message); } } });

// ───────── start ─────────
// at midnight the shop moves to the new day by itself; an unsaved slip is left alone until it is saved
setInterval(async () => { if (B.d && dayOf() !== B.today && !draft && !milao) { await B.open(B.d.mode); labels(); refresh(); } }, 15000);
B.on(() => { if (B.d) { head(); VIEW[view]?.(); } });
const P = new URLSearchParams(location.search); let last = 'sample'; try { last = localStorage.getItem('tarazu.last') || 'sample'; } catch { /* private window */ }
if (!(await B.open(P.has('ask') || P.has('maal') ? 'sample' : last))) await B.open('sample');
$('#lang').value = L; labels(); refresh();
if (matchMedia('(min-width:1121px)').matches) dockScale($('#scale'), '../film/').then(s => { scale = s; }, () => $('.scale').remove());
if (P.get('ask')) say(P.get('ask')); else if (P.has('maal')) bill(parseSupplierBill(SAMPLE_BILL, B.d.items)); else { let seen = 1; try { seen = localStorage.getItem('tarazu.seen'); } catch { /* private window */ } if (!seen) guide(); }
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker?.register('../sw.js').catch(() => {});
