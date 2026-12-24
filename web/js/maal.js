// Goods coming in, as pure functions (no DOM, no network): the spoken count against the supplier's bill, what to buy
// with the money in hand, whether a "free" scheme is worth it, and what needs doing first today.
import { normDigits, readNumber } from './understand.js';
const r2 = n => Math.round(n * 100) / 100, low = s => s.toLowerCase();
const CASE = /^(case|cases|peti|petiyan|box|carton|ctn|पेटी|पेटियाँ|कार्टन|बॉक्स)$/i, SKIP = /^(aur|and|the|hai|hain|packet|packets|pack|pcs|piece|pieces|nag|kilo|kg|litre|liter|bori|katta|ginti|gina|gine|aaya|aaye|mila|mile|sirf|only|है|हैं|और|पैकेट|नग|किलो|लीटर|आया|आए|मिला|मिले|गिनती|सिर्फ)$/i;

// "atta 8, cheeni atharah" or "8 atta 18 cheeni" → { counts: { atta: 8, sugar: 18 }, left: [words it could not place] }
export function readCount(text, items) {
  const tk = normDigits(String(text)).replace(/(\d)([a-z\u0900-\u097f])/gi, '$1 $2').replace(/[():=×*]/g, ' ').split(/([,;।\n]|\s+)/).map(s => s.trim()).filter(Boolean);
  const find = w => items.find(c => c.aliases.some(a => a === w || (a.length >= 4 && w.startsWith(a)))), ev = [], left = [];
  for (let i = 0; i < tk.length; i++) {
    const w = low(tk[i]); if (/^[,;।]$/.test(w)) { ev.push({ cut: true }); continue; }
    const n = /^\d+$/.test(w) ? { value: +w, used: 1 } : readNumber(tk, i);
    if (n && Number.isFinite(n.value)) { const nx = tk[i + n.used] && low(tk[i + n.used]), it = ev.at(-1)?.item; if (it && it.size > 1 && n.value === it.size && /^(kg|kilo|g|gm|gram|l|litre|ml|किलो|ग्राम)$/.test(nx || '')) { i += n.used; continue; } ev.push({ n: n.value, box: !!nx && CASE.test(nx) }); i += n.used - 1 + (nx && CASE.test(nx) ? 1 : 0); continue; }
    const c = find(w); if (c) { if (ev.at(-1)?.item !== c) ev.push({ item: c }); } else if (!SKIP.test(w) && !CASE.test(w)) left.push(tk[i]);
  }
  const counts = {}, lead = ev.find(e => !e.cut)?.n !== undefined, set = (c, e) => { counts[c.id] = e.n * (e.box ? c.pack : 1); };
  for (let i = 0; i < ev.length; i++) { const a = ev[i], b = ev[i + 1]; if (a.cut || !b || b.cut) continue; if (!lead && a.item && b.n !== undefined) { set(a.item, b); i++; } else if (lead && a.n !== undefined && b.item) { set(b.item, a); i++; } }
  // an item with no number beside it is worth a question, not a guess
  ev.forEach(e => { if (e.item && counts[e.item.id] === undefined) left.push(e.item.name); }); return { counts, left };
}

// bill: from parseSupplierBill. counts: { id: pieces }. last: { id: { rate, day } } from earlier bills.
// Every figure is arithmetic on what was printed and what was counted. A row nobody counted stays open.
export function checkDelivery(bill, counts, last = {}) {
  const rows = bill.lines.map(l => { const rate = r2(l.amount / l.units), got = counts[l.id] ?? null, was = last[l.id]?.rate ?? null, gap = got === null ? 0 : got - l.units; return { id: l.id, name: l.name, billed: l.units, got, rate, was, gap, money: r2(Math.max(0, -gap) * rate), up: was !== null && rate > was + .009 ? r2(rate - was) : 0, upMoney: was !== null && rate > was + .009 ? r2((rate - was) * (got ?? l.units)) : 0 }; });
  const base = bill.total === null || bill.totalOk === false ? bill.linesSum : bill.total, over = bill.totalOk === false && bill.total > bill.linesSum ? r2(bill.total - bill.linesSum) : 0, short = r2(rows.reduce((s, r) => s + r.money, 0));
  return { rows, open: rows.filter(r => r.got === null).length, notOnBill: Object.keys(counts).filter(id => !bill.lines.some(l => l.id === id)).map(id => ({ id, got: counts[id] })), printed: bill.total ?? bill.linesSum, over, short, rateUp: r2(rows.reduce((s, r) => s + r.upMoney, 0)), payable: Math.max(0, Math.round(base - short)) };
}
// a calm line for the supplier: what is missing, never who is to blame
export function claimText(lang, { supplier, shop, billNo, check }) {
  const miss = check.rows.filter(r => r.money > 0), up = check.rows.filter(r => r.up > 0), m = n => '₹' + n.toLocaleString('en-IN'), no = billNo ? ` ${billNo}` : '';
  if (lang === 'en') return `Hello ${supplier}, this is ${shop}. We counted bill${no} on arrival.\n${miss.map(r => `${r.name}: ${r.billed} on the bill, ${r.got} received (${m(r.money)})`).join('\n')}${check.over ? `\nThe bill total is ${m(check.over)} more than its lines.` : ''}${up.length ? `\n${up.map(r => `${r.name}: last time ${m(r.was)}, now ${m(r.rate)}. Is this right?`).join('\n')}` : ''}\nPlease check once and tell us. Thank you.`;
  if (lang === 'hi') return `नमस्ते ${supplier}, ${shop} से। बिल${no} का माल गिना।\n${miss.map(r => `${r.name}: बिल में ${r.billed}, मिला ${r.got} (${m(r.money)})`).join('\n')}${check.over ? `\nबिल का जोड़ ${m(check.over)} ज़्यादा है।` : ''}${up.length ? `\n${up.map(r => `${r.name}: पिछली बार ${m(r.was)}, इस बार ${m(r.rate)}। सही है?`).join('\n')}` : ''}\nएक बार देखकर बता दीजिए। धन्यवाद।`;
  return `Namaste ${supplier}, ${shop} se. Bill${no} ka maal gina.\n${miss.map(r => `${r.name}: bill mein ${r.billed}, mila ${r.got} (${m(r.money)})`).join('\n')}${check.over ? `\nBill ka jod ${m(check.over)} zyada hai.` : ''}${up.length ? `\n${up.map(r => `${r.name}: pichhli baar ${m(r.was)}, is baar ${m(r.rate)}. Sahi hai?`).join('\n')}` : ''}\nEk baar dekhkar bata dijiye. Dhanyavaad.`;
}

// The best whole cases to buy with the money in hand. Only goods likely to sell in the period count, so it never fills
// the shelf just to spend the money. An exact search over whole cases, not a rule of thumb.
// goods: [{ id, name, pack, cost, price, shelf, demand }]
export function planBudget(budget, goods) {
  const U = budget > 20000 ? 10 : 1, B = Math.floor(budget / U), best = new Float64Array(B + 1), pick = [];
  goods.forEach((g, gi) => {
    const c = Math.ceil(g.cost * g.pack / U), base = Math.min(g.shelf, g.demand), val = k => (Math.min(g.shelf + k * g.pack, g.demand) - base) * (g.price - g.cost), top = Math.min(Math.floor(B / c), Math.ceil(Math.max(0, g.demand - g.shelf) / g.pack)), from = new Uint16Array(B + 1), old = best.slice();
    for (let b = 0; b <= B; b++) for (let k = 1; k <= top && k * c <= b; k++) { const v = old[b - k * c] + val(k); if (v > best[b] + 1e-9) { best[b] = v; from[b] = k; } }
    pick[gi] = { c, from };
  });
  let b = B; const out = []; for (let gi = goods.length - 1; gi >= 0; gi--) { const k = pick[gi].from[b]; if (k) { const g = goods[gi]; out.unshift({ id: g.id, name: g.name, packs: k, pack: g.pack, cost: Math.round(k * g.pack * g.cost), earn: Math.round((Math.min(g.shelf + k * g.pack, g.demand) - Math.min(g.shelf, g.demand)) * (g.price - g.cost)) }); b -= k * pick[gi].c; } }
  const spent = out.reduce((s, x) => s + x.cost, 0); return { lines: out.sort((a, z) => z.earn - a.earn), spent, left: Math.round(budget - spent), earn: out.reduce((s, x) => s + x.earn, 0) };
}

// "40 par 4 free": what it really saves, and how long the lot takes to sell
export function schemeCheck({ buy, free, perDay, shelf, cost, usualDays = 9 }) {
  const lot = buy + free, days = perDay > 0 ? Math.round((shelf + lot) / perDay) : null;
  return { lot, days, off: Math.round(free / lot * 100), saves: Math.round(free * cost), pay: Math.round(buy * cost), verdict: days === null ? 'unknown' : days <= Math.max(21, usualDays * 2) ? 'take' : days <= 45 ? 'less' : 'skip' };
}
export function readScheme(text) { const t = normDigits(text), m = t.match(/(\d+)\s*(?:par|pe|ke saath|with|पर|के साथ|\+|on)\s*(\d+)\s*(?:free|muft|फ्री|मुफ्त)/i) || t.match(/buy\s*(\d+)\D+(\d+)\s*free/i); return m ? { buy: +m[1], free: +m[2] } : null; }
export function readBudget(text) { const t = normDigits(text).replace(/(\d),(?=\d)/g, '$1'), m = t.match(/(?:₹|rs\.?\s*)?(\d{3,6}|\d+\s*(?:hazaar|hazar|हज़ार|हजार|k)\b)\s*(?:rupaye|rupay|rupees|रुपये)?\s*(?:mein|me|main|में|for|ka|का|ke|के|se|से)?\s/i); if (!m || !/mang|order|khareed|kharid|\bbuy\b|मंगा|मँगा|खरीद/i.test(t)) return null; const n = parseInt(m[1], 10); return /[a-zह]/i.test(m[1].replace(/\d/g, '').trim()[0] || '') ? n * 1000 : n; }

// one list, biggest rupees first inside each urgency. sure = from the entries, otherwise an estimate
export const rankToday = list => [...list].sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || b.rupees - a.rupees);
