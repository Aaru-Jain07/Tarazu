// The rest of a kirana's day, as pure functions (no network, no DOM), so the demo, Munim ji and the tests share them:
//   GST on every bill + the period summary · WhatsApp/voice orders → packing list and bill · "Paisa aaya?" payment check
//   · night galla (cash drawer) closing · supplier orders · a supplier's bill (photo text) → stock.
import { todayIST } from './clock.js';
import { normDigits, readNumber } from './understand.js';

const r2 = n => Math.round(n * 100) / 100;
const low = s => s.toLowerCase();
const words = text => normDigits(String(text)).replace(/(\d),(?=\d{2,3}\b)/g, '$1').replace(/(\d)(kg|kgs|g|gm|gms|ml|l|ltr|k)\b/gi, '$1 $2')
  .replace(/[()"“”!?।|:]/g, ' ').split(/\s+/).filter(Boolean);
const findItem = (tokens, catalogue) => {
  for (const tk of tokens.map(low)) for (const c of catalogue) if (c.aliases.some(a => a === tk || (a.length >= 4 && (tk.startsWith(a) || tk.replace(/-/g, '') === a.replace(/-/g, ''))))) return c;
  return null;
};

// ───────────────────────── GST ─────────────────────────
// Prices on the shelf are MRP: GST is already inside. Split it out the way a tax invoice shows it.
export function gstSplit(inclusive, rate) {
  const taxable = r2(inclusive * 100 / (100 + rate)), tax = r2(inclusive - taxable), half = r2(tax / 2);
  return { taxable, tax, cgst: half, sgst: r2(tax - half) };
}
export const SCHEMES = {
  regular: { label: 'Regular GST', doc: 'Tax invoice', header: 'TAX INVOICE' },
  composition: { label: 'Composition scheme', doc: 'Bill of supply', header: 'BILL OF SUPPLY · Composition taxable person, not eligible to collect tax on supplies' },
  none: { label: 'Not registered', doc: 'Cash memo', header: 'CASH MEMO' },
};
// lines: [{ name, qty, amount, gst, hsn }] with amount = what the customer pays for the line
export function gstBill(lines, scheme = 'composition') {
  const total = r2(lines.reduce((s, l) => s + l.amount, 0));
  const byRate = {};
  const out = lines.map(l => { const sp = gstSplit(l.amount, l.gst || 0); const b = byRate[l.gst || 0] ??= { rate: l.gst || 0, taxable: 0, tax: 0, cgst: 0, sgst: 0 };
    b.taxable = r2(b.taxable + sp.taxable); b.tax = r2(b.tax + sp.tax); b.cgst = r2(b.cgst + sp.cgst); b.sgst = r2(b.sgst + sp.sgst); return { ...l, ...sp }; });
  const rates = Object.values(byRate).sort((a, b) => a.rate - b.rate);
  return { scheme, doc: SCHEMES[scheme].doc, header: SCHEMES[scheme].header, lines: out, total, rates, showTax: scheme === 'regular',
    taxInside: r2(rates.reduce((s, r) => s + r.tax, 0)) };
}
// Month and quarter figures a GST return needs. It does not file anything.
// months: [{label, sales}] oldest first, last = current month; mix: share of sales at each rate.
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function gstPeriod({ months, mix, scheme = 'composition', today = todayIST(), purchaseShare = .84, special = false }) {
  const d = new Date(today), y = d.getFullYear(), m = d.getMonth();
  const cur = months[months.length - 1];
  const split = sales => Object.entries(mix).map(([rate, sh]) => { const amt = sales * sh, sp = gstSplit(amt, +rate); return { rate: +rate, sales: Math.round(amt), taxable: Math.round(sp.taxable), tax: Math.round(sp.tax) }; });
  const monthRows = split(cur.sales);
  const yearSales = Math.round(months.reduce((s, x) => s + x.sales, 0) / months.length * 12);
  const regLimit = special ? 2000000 : 4000000, compLimit = special ? 7500000 : 15000000;
  const fyEnd = m >= 3 ? y + 1 : y, q = Math.floor(((m + 9) % 12) / 3); // FY quarters: Apr–Jun = 0
  const qMonths = months.slice(-(((m + 9) % 12) % 3) - 1);
  const qEndMonth = (m - ((m + 9) % 12) % 3 + 2) % 12, qDueY = qEndMonth === 11 ? y + 1 : y, qDueM = (qEndMonth + 1) % 12;
  const fmt = (dd, mm, yy) => `${dd} ${MON[mm]} ${yy}`;
  const nextM = (m + 1) % 12, nextY = m === 11 ? y + 1 : y;
  const base = { scheme, yearSales, regLimit, compLimit, needsReg: yearSales > regLimit, compOK: yearSales <= compLimit, month: cur.label, monthRows, monthSales: cur.sales };
  if (scheme === 'composition') {
    const taxableTurnover = r => r.filter(x => x.rate > 0).reduce((s, x) => s + x.sales, 0);
    const mTax = Math.round(taxableTurnover(monthRows) * .01);
    const qRows = qMonths.map(x => ({ label: x.label, sales: x.sales, taxableSales: Math.round(taxableTurnover(split(x.sales))) }));
    const qTax = Math.round(qRows.reduce((s, x) => s + x.taxableSales, 0) * .01);
    return { ...base, rateText: '1% of taxable sales (0.5% CGST + 0.5% SGST), paid by the shop, not charged to customers', monthTax: mTax,
      quarter: { name: `Q${q + 1} FY ${fyEnd - 1}-${String(fyEnd).slice(2)}`, rows: qRows, tax: qTax, cgst: Math.round(qTax / 2), sgst: qTax - Math.round(qTax / 2) },
      due: [{ form: 'CMP-08', what: 'pay the quarter\'s composition tax', date: fmt(18, qDueM, qDueY) }, { form: 'GSTR-4', what: 'yearly return', date: fmt(30, 5, fyEnd) }] };
  }
  if (scheme === 'regular') {
    const out = monthRows.reduce((s, x) => s + x.tax, 0);
    const itc = Math.round(monthRows.reduce((s, x) => s + gstSplit(x.sales * purchaseShare, x.rate).tax, 0));
    return { ...base, rateText: 'GST at each item\'s rate, collected inside the MRP; tax on purchases is set off', outputTax: out, itc, payable: Math.max(0, out - itc),
      due: [{ form: 'GSTR-1', what: 'sales details', date: fmt(11, nextM, nextY) }, { form: 'GSTR-3B', what: 'summary + pay the tax', date: fmt(20, nextM, nextY) }],
      note: 'Shops under ₹5 crore can choose quarterly filing (QRMP) instead.' };
  }
  return { ...base, rateText: 'No GST registration: no GST is charged or paid' };
}

// ───────────────────────── orders (WhatsApp text or voice note) ─────────────────────────
const KHATA = new Set(['khata', 'khate', 'khaate', 'udhaar', 'udhar', 'likh', 'likhna', 'likho', 'likhdo', 'likh-lena', 'credit', 'खाते', 'खाता', 'उधार', 'लिख', 'लिखना']);
const CASH = new Set(['cash', 'nakad', 'naqad', 'नकद', 'कॅश', 'कैश']), UPI = new Set(['upi', 'gpay', 'phonepe', 'paytm', 'online', 'qr', 'scan']);
const DELIVER = new Set(['bhej', 'bhejo', 'bhejna', 'bhejdo', 'bhijwa', 'deliver', 'delivery', 'ghar', 'send', 'भेज', 'भेजो', 'भेजना', 'पाठवा']);
const UNIT = { kilo: 'kg', kg: 'kg', kgs: 'kg', 'किलो': 'kg', gram: 'g', grams: 'g', gm: 'g', gms: 'g', g: 'g', 'ग्राम': 'g', litre: 'L', liter: 'L', ltr: 'L', l: 'L', 'लीटर': 'L', ml: 'ml',
  packet: 'pc', packets: 'pc', pkt: 'pc', pack: 'pc', 'पैकेट': 'pc', piece: 'pc', pcs: 'pc', pc: 'pc', bottle: 'pc', bottles: 'pc', 'बोतल': 'pc', dozen: 'dozen', darjan: 'dozen', 'दर्जन': 'dozen', bag: 'bag', bori: 'bag' };
const FILLER = new Set(['bhaiya', 'bhai', 'bhaiyya', 'ji', 'hi', 'hello', 'namaste', 'please', 'pls', 'plz', 'need', 'want', 'chahiye', 'chaiye', 'do', 'de', 'dena', 'dijiye', 'dedo', 'aur', 'and', 'also', 'bhi', 'ek', 'one', 'mein', 'me', 'lena', 'le', 'will', 'pay', 'on', 'by', 'dunga', 'dungi', 'denge', 'kar', 'karna', 'karo', 'the', 'a', 'of', 'for', 'to', 'kal', 'aaj', 'abhi', 'jaldi', 'thanks', 'thank', 'you', 'mujhe', 'humko', 'mera', 'meri', 'mere', 'apna', 'se', 'ko', 'ka', 'ki', 'ke', 'wala', 'wali', 'wale', 'size', 'bada', 'chhota', 'और', 'भी', 'एक', 'देना', 'दो', 'चाहिए', 'में', 'से', 'please.']);
// What each spoken quantity means for one catalogue item: packs to hand over and the money
function qtyFor(item, pairs) {
  const fam = item.unit === 'kg' || item.unit === 'g' ? 'mass' : item.unit === 'L' ? 'vol' : 'count';
  const toBase = (v, u) => u === 'kg' ? (item.unit === 'g' ? v * 1000 : v) : u === 'g' ? (item.unit === 'kg' ? v / 1000 : v) : u === 'L' ? v : u === 'ml' ? v / 1000 : null;
  const measured = pairs.filter(p => p.unit && p.unit !== 'pc' && p.unit !== 'dozen' && p.unit !== 'bag' && ((fam === 'mass' && (p.unit === 'kg' || p.unit === 'g')) || (fam === 'vol' && (p.unit === 'L' || p.unit === 'ml'))));
  const plain = pairs.filter(p => !p.unit || p.unit === 'pc' || p.unit === 'bag'), doz = pairs.find(p => p.unit === 'dozen');
  // "1 atta 5kg": the measured number is the pack size, the plain one is how many
  const sizeSpec = measured.find(p => Math.abs(toBase(p.v, p.unit) - item.size) < 1e-9);
  if (doz) return { packs: doz.v * 12, said: `${doz.v} dozen` };
  if (plain.length && (sizeSpec || !measured.length)) return { packs: plain[0].v, said: `${plain[0].v}` };
  if (measured.length) { const m = measured[0], base = toBase(m.v, m.unit); return { packs: r2(base / item.size), said: `${m.v} ${m.unit}`, loose: base % item.size !== 0 }; }
  return { packs: 1, said: '1', assumed: true };
}
export function parseOrder(text, { catalogue, customers = [], from = null, shelf = () => Infinity } = {}) {
  const all = words(text).map(low);
  const mode = all.some(w => KHATA.has(w)) ? 'khata' : all.some(w => UPI.has(w)) ? 'upi' : all.some(w => CASH.has(w)) ? 'cash' : null;
  const delivery = all.some(w => DELIVER.has(w));
  let customer = from;
  if (!customer) for (const c of customers) { const first = low(c.split(' ')[0]); if (all.includes(first)) { customer = c; break; } }
  const segs = normDigits(String(text)).split(/[,\n;+]|\s(?:aur|and|or|phir|और|आणि|ani)\s|\.\s/i).map(s => s.trim()).filter(Boolean);
  const lines = [], unknown = [];
  for (const seg of segs) {
    const tk = words(seg);
    const item = findItem(tk, catalogue);
    const pairs = [];
    for (let i = 0; i < tk.length; i++) {
      const w = low(tk[i]);
      if (w === 'do' && i === tk.length - 1) continue; // "bhej do"
      const n = readNumber(tk, i);
      if (n && !(['ek', 'one'].includes(w) && n.used === 1 && pairs.length)) { const u = UNIT[low(tk[i + n.used] || '')] || null; pairs.push({ v: n.value, unit: u }); i += n.used - (u ? 0 : 1); }
    }
    if (!item) {
      const rest = tk.map(low).filter(w => !FILLER.has(w) && !KHATA.has(w) && !CASH.has(w) && !UPI.has(w) && !DELIVER.has(w) && !UNIT[w] && !readNumber([w], 0) && /\p{L}{3,}/u.test(w) && !customers.some(c => low(c.split(' ')[0]) === w));
      if (rest.length && pairs.length) unknown.push(seg); else if (rest.length > 0 && rest.length <= 3) unknown.push(seg);
      continue;
    }
    const q = qtyFor(item, pairs);
    const prev = lines.find(l => l.id === item.id);
    if (prev) { prev.packs = r2(prev.packs + q.packs); prev.amount = Math.round(prev.packs * item.price); continue; }
    lines.push({ id: item.id, name: item.name, packs: q.packs, said: q.said, assumed: !!q.assumed, loose: !!q.loose, price: item.price, amount: Math.round(q.packs * item.price), gst: item.gst ?? 0, hsn: item.hsn,
      short: Math.max(0, Math.ceil(q.packs) - shelf(item.id)) });
  }
  const questions = [];
  if (!customer) questions.push({ q: 'customer', text: 'Whose order is this?' });
  if (!mode) questions.push({ q: 'mode', text: 'Paying how: khata, cash or UPI?' });
  unknown.forEach(u => questions.push({ q: 'item', text: `Which item is "${u}"?`, raw: u }));
  lines.filter(l => l.short).forEach(l => questions.push({ q: 'stock', text: `Only ${Math.max(0, Math.ceil(l.packs) - l.short)} ${l.name} on the shelf, ${Math.ceil(l.packs)} asked.`, id: l.id }));
  return { customer, mode, delivery, lines, unknown, questions, total: lines.reduce((s, l) => s + l.amount, 0) };
}
// The reply the shop sends back on WhatsApp
export function orderReply(o, shop) {
  const L = o.lines.map(l => `${l.name} × ${l.packs} = ₹${l.amount}`).join('\n');
  const how = o.mode === 'khata' ? 'Khate mein likh diya.' : o.mode === 'upi' ? 'UPI se bhej dijiye.' : o.mode === 'cash' ? 'Cash dena hai.' : '';
  return `Namaste ${o.customer ? o.customer.split(' ')[0] + ' ji' : ''}, ${shop} se aapka order:\n${L}\nTotal: ₹${o.total}. ${how}${o.delivery ? ' Thodi der mein pahunch jayega.' : ' Taiyaar hai, le jaiye.'}`;
}

// ───────────────────────── "Paisa aaya?" payment check ─────────────────────────
const amtRe = /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i;
const num = s => parseFloat(String(s).replace(/,/g, ''));
export function parseBankSms(sms) {
  const text = normDigits(typeof sms === 'string' ? sms : sms.text), at = typeof sms === 'string' ? null : sms.at;
  const a = text.match(amtRe), ref = (text.match(/(?:ref(?:\s*no)?|utr|rrn|txn(?:\s*id)?)[\s.:#-]*(\d{12})/i) || text.match(/\b(\d{12})\b/) || [])[1] || null;
  const kind = /request(?:ed)?|collect/i.test(text) ? 'request' : /credited|received|deposited|\bcr\b/i.test(text) ? 'credit' : /debited|sent to|paid to|\bdr\b/i.test(text) ? 'debit' : 'other';
  const name = (text.match(/(?:from|by)\s+([A-Z][A-Z .']{2,40}?)\s*(?:\(|\bon\b|\bvia\b|$|\.)/) || text.match(/^([A-Z][A-Z .']{2,40}?)\s+has requested/) || [])[1]?.trim() || null;
  const vpa = (text.match(/[\w.-]+@[a-z]+/i) || [])[0] || null;
  return { kind, amount: a ? num(a[1]) : null, ref, name, vpa, at, text };
}
// What a payment screenshot (or what the customer says) claims
export function parseScreenshotText(text) {
  const t = normDigits(text);
  const amounts = [...t.matchAll(/₹\s*([\d,]+(?:\.\d{1,2})?)/g)].map(m => num(m[1]));
  const ref = (t.match(/(?:utr|upi\s*(?:ref|transaction)(?:\s*(?:no|id))?|ref(?:erence)?\s*(?:no|id)?|transaction\s*id)[\s.:#-]*(\d{12})/i) || t.match(/\b(\d{12})\b/) || [])[1] || null;
  const status = /pending|processing|in progress|awaiting/i.test(t) ? 'pending' : /fail|declined/i.test(t) ? 'failed' : /success|paid|completed|sent|debited/i.test(t) ? 'success' : null;
  const pinTrap = /(?:enter|use)\s.{0,20}pin\s.{0,30}(?:receive|get|accept)|receive.{0,30}(?:enter|with).{0,10}pin/i.test(t);
  const to = (t.match(/(?:paid to|to)\s*[:\-]?\s*([A-Z][A-Za-z .']{2,40})/) || [])[1]?.trim() || null;
  return { amount: amounts.length ? Math.max(...amounts) : null, ref, status, pinTrap, to };
}
const mins = hhmm => { if (!hhmm) return null; const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
// claim: { amount, ref, name, at, status, pinTrap } · inbox: raw SMS list · usedRefs: refs already put on the khata
export function checkPayment(claim, inbox, usedRefs = []) {
  const msgs = inbox.map(parseBankSms), credits = msgs.filter(m => m.kind === 'credit');
  const used = new Set(usedRefs);
  const R = (status, tone, title, advice, sms = null) => ({ status, tone, title, advice, sms });
  if (claim.pinTrap) return R('pin-trap', 'bad', 'Stop: nobody needs your UPI PIN to send you money', 'Entering your PIN only ever sends money out. This is a common trick. Do not enter it, and do not hand over goods.');
  const req = msgs.find(m => m.kind === 'request' && claim.amount && m.amount === claim.amount);
  if (req && !credits.some(c => c.amount === claim.amount && (!claim.ref || c.ref === claim.ref))) return R('request', 'bad', 'This is a request for YOUR money, not a payment', `${req.name || 'Someone'} has asked you to PAY ₹${req.amount}. Approving it with your PIN sends money out. Decline it and ask them to pay you by scanning your QR.`, req);
  if (claim.status === 'pending') return R('pending', 'warn', 'Payment is still pending', 'Pending payments often fail or reverse. Wait for the bank message before handing over goods or marking the udhaar paid.');
  if (claim.status === 'failed') return R('failed', 'bad', 'The screenshot itself says the payment failed', 'No money came. Ask them to pay again.');
  if (claim.ref) {
    const m = credits.find(c => c.ref === claim.ref);
    if (used.has(claim.ref)) return R('reused', 'bad', 'Old screenshot: this payment is already on the khata', `UPI ref ${claim.ref} was already counted once. The same screenshot is being shown again. No new money came.`, m);
    if (m && m.amount !== claim.amount) return R('amount', 'bad', `Amount doesn't match: the bank says ₹${m.amount}, the screenshot says ₹${claim.amount}`, 'The screenshot has probably been edited. Count only what the bank received.', m);
    if (m) return R('verified', 'ok', `Paisa aaya: ₹${m.amount} received`, `The bank message at ${m.at} has the same UPI ref and amount${m.name ? `, from ${m.name}` : ''}.`, m);
    return R('missing', 'bad', 'No such payment reached your bank', `No bank message has UPI ref ${claim.ref}. Screenshots can be made with fake-payment apps. Don't hand over goods until your bank or soundbox confirms.`);
  }
  if (claim.amount) {
    const t = mins(claim.at), near = credits.filter(c => c.amount === claim.amount && !used.has(c.ref) && (t === null || c.at === null || Math.abs(mins(c.at) - t) <= 30));
    const byName = claim.name ? near.filter(c => c.name && low(c.name).includes(low(claim.name.split(' ')[0]))) : near;
    const pick = byName[0] || near[0];
    if (pick) return R('likely', 'ok', `Likely received: ₹${pick.amount} at ${pick.at}`, `Matched by amount and time${pick.name ? `, from ${pick.name}` : ''}. Ask for the 12-digit UPI ref to be sure.`, pick);
  }
  return R('missing', 'bad', 'No matching payment in your bank messages', 'Wait for the bank message or soundbox before handing over goods. A screenshot alone is not proof.');
}

// ───────────────────────── night: galla (cash drawer) closing ─────────────────────────
export function spokenAmount(text) {
  const tk = words(text);
  let best = null;
  for (let i = 0; i < tk.length; i++) { const n = readNumber(tk, i); if (n && (!best || n.value > best)) { best = n.value; i += n.used - 1; } }
  return best;
}
export function gallaClose({ opening, events, counted = null }) {
  const sum = f => events.filter(f).reduce((s, e) => s + e.amount, 0);
  const cashSales = sum(e => e.kind === 'sale' && e.mode === 'cash'), cashPay = sum(e => e.kind === 'payment' && e.mode === 'cash');
  const supplierCash = sum(e => e.kind === 'supplier' && e.mode === 'cash'), expenses = sum(e => e.kind === 'expense' && e.mode === 'cash');
  const upi = sum(e => (e.kind === 'sale' || e.kind === 'payment') && e.mode === 'upi'), khata = sum(e => e.kind === 'sale' && e.mode === 'khata');
  const expected = opening + cashSales + cashPay - supplierCash - expenses;
  const rows = [['Opening cash', opening, '+'], ['Cash sales', cashSales, '+'], ['Udhaar paid back in cash', cashPay, '+'], ['Paid to suppliers in cash', supplierCash, '−'], ['Shop expenses from the galla', expenses, '−']];
  const res = { rows, expected, upi, khata, counted, diff: null, hints: [] };
  if (counted === null || counted === undefined) return res;
  const diff = counted - expected; res.diff = diff;
  const d = Math.abs(diff);
  if (d === 0) { res.hints.push({ tone: 'ok', text: 'Galla matches the khata exactly.' }); return res; }
  if (d <= 20) res.hints.push({ tone: 'ok', text: `Only ₹${d} ${diff < 0 ? 'short' : 'extra'}: usually loose change (chillar) given or kept.` });
  if (diff < 0) {
    events.filter(e => e.mode === 'cash' && (e.kind === 'sale' || e.kind === 'payment') && e.amount === d).forEach(e => res.hints.push({ tone: 'warn', text: `The ₹${e.amount} ${e.kind === 'sale' ? 'cash sale' : 'cash payment'} at ${e.t} may actually have been paid by UPI, or not paid yet. Check your UPI messages around ${e.t}.` }));
    if ([100, 200, 500].includes(d)) res.hints.push({ tone: 'warn', text: `Short by exactly one ₹${d} note: check under the tray and whether change was given for a bigger note twice.` });
    if (res.hints.length === 0) res.hints.push({ tone: 'warn', text: `₹${d} short. Was any cash taken out for home or an errand without saying it? Say it now ("galle se ${d} liye ghar ke liye") so tomorrow starts right.` });
  } else {
    events.filter(e => e.mode === 'upi' && (e.kind === 'sale' || e.kind === 'payment') && e.amount === d).forEach(e => res.hints.push({ tone: 'warn', text: `The ₹${e.amount} UPI ${e.kind === 'sale' ? 'sale' : 'payment'} at ${e.t} may have been cash. Check it isn't missing from your bank.` }));
    events.filter(e => e.mode === 'cash' && (e.kind === 'supplier' || e.kind === 'expense') && e.amount === d).forEach(e => res.hints.push({ tone: 'warn', text: `"${e.note}" (₹${e.amount}, ${e.t}) may not have been paid from the galla.` }));
    if (res.hints.length === 0) res.hints.push({ tone: 'warn', text: `₹${d} extra. A cash sale may not have been said, or change wasn't given back. Add it as a sale if you remember it.` });
  }
  return res;
}
export const NOTES = [500, 200, 100, 50, 20, 10, 5, 2, 1];

// ───────────────────────── supplier orders ─────────────────────────
const SUP_TEXT = {
  hi: (s, shop, area, L) => `Namaste ${s.contact}, ${shop} (${area}) se order:\n${L.map((l, i) => `${i + 1}. ${l.name} – ${l.packs} peti (${l.pack} ka)`).join('\n')}\nKal tak bhej dijiye. Bill WhatsApp par bhej dena. Dhanyavaad.`,
  mr: (s, shop, area, L) => `Namaskar ${s.contact}, ${shop} (${area}) kadun order:\n${L.map((l, i) => `${i + 1}. ${l.name} – ${l.packs} box (${l.pack} che)`).join('\n')}\nUdya paryant pathva. Bill WhatsApp var pathva. Dhanyavaad.`,
  en: (s, shop, area, L) => `Hello ${s.contact}, order from ${shop} (${area}):\n${L.map((l, i) => `${i + 1}. ${l.name} – ${l.packs} case${l.packs > 1 ? 's' : ''} of ${l.pack}`).join('\n')}\nPlease deliver by tomorrow and send the bill on WhatsApp. Thank you.`,
};
// plan: { itemId: packs }
export function supplierOrders(plan, suppliers, catalogue, shop) {
  return suppliers.map(s => {
    const lines = s.items.map(id => ({ c: catalogue.find(c => c.id === id), packs: plan[id] || 0 })).filter(x => x.c && x.packs > 0).map(x => ({ id: x.c.id, name: x.c.name, packs: x.packs, pack: x.c.pack }));
    return { supplier: s, lines, text: lines.length ? (SUP_TEXT[s.lang] || SUP_TEXT.en)(s, shop.name, shop.area.split(',')[0], lines) : '' };
  }).filter(o => o.lines.length);
}

// ───────────────────────── supplier's bill (photo → text → stock) ─────────────────────────
const SIZE_UNIT = /^(kg|kgs|g|gm|gms|ml|l|ltr|ltrs|litre)$/i;
export function parseSupplierBill(text, catalogue) {
  const rows = normDigits(text).replace(/(\d) ?\. ?(\d\d)(?!\d)/g, '$1.$2').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const out = { supplier: null, billNo: null, date: null, gstin: null, lines: [], unmatched: [], total: null };
  for (const raw of rows) {
    const l = low(raw);
    if (!out.gstin) { const g = raw.match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]\b/); if (g) { out.gstin = g[0]; continue; } }
    const bn = raw.match(/(?:bill|invoice|inv)\s*(?:no|number|#)?\s*[:.\-]?\s*([A-Z0-9\/-]{2,})/i); if (bn && !out.billNo) out.billNo = bn[1];
    const dt = raw.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})\b/); if (dt && !out.date) out.date = dt[0];
    if (bn || (dt && !/\d+\.\d\d/.test(raw))) continue;
    if (/^(grand\s*)?total|net\s*(amount|payable)|amount\s*payable/i.test(l)) { const ns = [...raw.matchAll(/[\d,]+(?:\.\d+)?/g)].map(m => num(m[0])); if (ns.length) out.total = ns[ns.length - 1]; continue; }
    if (!out.supplier && !/\d/.test(raw) && /[a-z]{3}/i.test(raw)) { out.supplier = raw.replace(/\s+/g, ' '); continue; }
    if (/^(item|description|particulars|s\.?\s*no)/i.test(l)) continue;
    const tk = raw.replace(/[()]/g, ' ').replace(/(\d)(kg|kgs|g|gm|gms|ml|l|ltr)\b/gi, '$1 $2').split(/\s+/);
    const item = findItem(tk, catalogue);
    const nums = [];
    tk.forEach((w, i) => { if (!/^[\d,]+(\.\d+)?%?$/.test(w)) return; if (w.endsWith('%')) return; if (SIZE_UNIT.test(tk[i + 1] || '')) return; nums.push({ v: num(w), dec: w.includes('.'), len: w.replace(/[,.]/g, '').length, raw: w }); });
    if (nums.length >= 4 && !nums[0].dec && nums[0].len >= 4) nums.shift(); // HSN code
    if (!nums.length) continue;
    if (!item) { if (/[a-z]{3}/i.test(raw) && nums.some(n => n.dec)) out.unmatched.push(raw); continue; }
    const qty = nums.length >= 2 ? nums[0].v : 1, amount = nums[nums.length - 1].v, rate = nums.length >= 3 ? nums[nums.length - 2].v : r2(amount / qty);
    const caseMult = /\b(case|cases|peti|box|ctn|carton)\b/i.test(raw) ? item.pack : 1;
    const gstm = raw.match(/(\d{1,2})\s*%/);
    out.lines.push({ id: item.id, name: item.name, raw, qty, units: qty * caseMult, rate, amount, gst: gstm ? +gstm[1] : item.gst ?? 0, check: Math.abs(qty * rate - amount) <= 1 });
  }
  out.linesSum = r2(out.lines.reduce((s, l) => s + l.amount, 0));
  out.totalOk = out.total === null ? null : Math.abs(out.total - out.linesSum) <= 1;
  out.margin = out.lines.map(l => { const c = catalogue.find(x => x.id === l.id); const unitCost = l.amount / l.units; return { id: l.id, cost: r2(unitCost), mrp: c.price, marginPct: Math.round((c.price - unitCost) / c.price * 100) }; });
  return out;
}
