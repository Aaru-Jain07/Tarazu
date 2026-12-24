// Tarazu engine: the shop's logic, pure functions, no network, no AI guesses.
// Every number Tarazu shows comes from here, so the same code runs in the browser, in the tests and in Munim ji's answers.

// The sentence reader (numbers in every script, clauses, who-did-what, the calculation) lives in understand.js
import { todayIST } from './clock.js';
export { normDigits, readNumber, understand, calculate, verifyAI, parseEntry } from './understand.js';

// ───────── seeded randomness (same sample shop on every visit) ─────────
export function seeded(seed) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const quantile = (xs, q) => { const s = [...xs].sort((a, b) => a - b); const p = (s.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return s[lo] + (s[hi] - s[lo]) * (p - lo); };
export const median = xs => quantile(xs, .5);

// ───────── Stock: a likely RANGE, not one number ─────────
// Festivals that move kirana demand. Fixed ones are worked out for any year; moon-based dates are listed (Eid can move a day
// with the moon). The lift is a planning assumption the owner can change.
const FIXED = [
  { name: 'Makar Sankranti', on: '01-14', lift: { sugar: 1.6, til: 2.5, jaggery: 2.2, oil: 1.2 } },
  { name: 'Christmas', on: '12-25', lift: { maida: 1.4, sugar: 1.3, butter: 1.5 } },
];
const MOON = [
  { name: 'Holi', dates: ['2027-03-22', '2028-03-11'], lift: { sugar: 1.4, maida: 1.5, oil: 1.3, snacks: 1.5 } },
  { name: 'Eid-ul-Fitr', dates: ['2027-03-10', '2028-02-27'], lift: { sugar: 1.5, vermicelli: 2.5, milk: 1.4, oil: 1.2 } },
  { name: 'Gudi Padwa', dates: ['2027-04-07'], lift: { sugar: 1.4, jaggery: 1.5, dal: 1.3 } },
  { name: 'Raksha Bandhan', dates: ['2027-08-17', '2028-08-05'], lift: { sugar: 1.4, maida: 1.2, milk: 1.3 } },
  { name: 'Ganesh Chaturthi', dates: ['2027-09-04', '2028-08-23'], lift: { sugar: 1.5, jaggery: 2, maida: 1.4, oil: 1.3 } },
  { name: 'Dussehra', dates: ['2027-10-09'], lift: { sugar: 1.4, maida: 1.3, oil: 1.2 } },
  { name: 'Diwali', dates: ['2027-10-29', '2028-10-17'], lift: { sugar: 1.8, maida: 1.8, oil: 1.6, butter: 1.4, atta: 1.2 } },
];
export function festivals(today = todayIST()) {
  const y = +today.slice(0, 4), t0 = Date.parse(today);
  return [...FIXED.flatMap(f => [y, y + 1].map(n => ({ name: f.name, date: `${n}-${f.on}`, lift: f.lift }))), ...MOON.flatMap(f => f.dates.map(date => ({ name: f.name, date, lift: f.lift })))]
    .map(f => ({ ...f, inDays: Math.round((Date.parse(f.date) - t0) / 864e5) })).filter(f => f.inDays >= 0).sort((a, b) => a.inDays - b.inDays);
}
export const upcomingFestival = (today, days, tag) => festivals(today).find(f => f.inDays <= days && f.lift[tag]) || null;
export const festivalOn = day => festivals(day).find(f => f.inDays === 0) || null;

// sales: last N days of units (oldest first); dow factors from the history; bootstrap the residuals for the range.
export function forecastRange({ sales, horizon, today = todayIST(), tag = '', sims = 400, seed = 7 }) {
  const n = sales.length, dowOf = i => (new Date(new Date(today).getTime() - (n - 1 - i) * 864e5).getDay());
  const level = median(sales.slice(-28));
  const byDow = Array.from({ length: 7 }, () => []);
  sales.forEach((v, i) => byDow[dowOf(i)].push(v));
  const dowF = byDow.map(a => a.length ? (median(a) || level) / (level || 1) : 1);
  const resid = sales.map((v, i) => v - level * dowF[dowOf(i)]);
  const fest = upcomingFestival(today, horizon, tag);
  const weeks = []; for (let i = n - 7; i >= 0; i -= 7) weeks.push(sales.slice(i, i + 7).reduce((a, b) => a + b, 0));
  const wm = weeks.reduce((a, b) => a + b, 0) / weeks.length, cv = Math.min(.2, Math.max(.05, Math.sqrt(weeks.reduce((a, b) => a + (b - wm) ** 2, 0) / weeks.length) / wm));
  const rnd = seeded(seed), totals = [];
  for (let s = 0; s < sims; s++) {
    let tot = 0; const lm = 1 + (rnd() + rnd() + rnd() - 1.5) * 2 * cv;   // this week's level is itself uncertain
    for (let d = 1; d <= horizon; d++) {
      const dow = (new Date(new Date(today).getTime() + d * 864e5)).getDay();
      let mu = level * lm * dowF[dow];
      if (fest && Math.abs(d - fest.inDays) <= 3) mu *= fest.lift[tag];
      tot += Math.max(0, mu + resid[Math.floor(rnd() * resid.length)]);
    }
    totals.push(tot);
  }
  return { p10: Math.round(quantile(totals, .1)), p50: Math.round(quantile(totals, .5)), p90: Math.round(quantile(totals, .9)), level, festival: fest, sims };
}

// What a chosen order means against the range.
export function orderAdvice({ range, onShelf, packSize, chosenPacks }) {
  const need = p => Math.max(0, Math.ceil((p - onShelf) / packSize));
  const plan = need(range.p50), safe = need(range.p90), lean = need(range.p10);
  const units = onShelf + chosenPacks * packSize;
  const verdict = units < range.p10 ? 'sellout' : units > range.p90 ? 'leftover' : 'ok';
  return { plan, safe, lean, units, verdict };
}

// ───────── Bharosa score: how safe is more udhaar for this customer ─────────
// history: [{ type:'credit'|'payment', amount, day }] (day = days ago, positive); promises: [{ dueDay, keptDay|null }]
export function bharosa(c) {
  const credits = c.history.filter(h => h.type === 'credit'), pays = c.history.filter(h => h.type === 'payment');
  const given = credits.reduce((s, h) => s + h.amount, 0), back = pays.reduce((s, h) => s + h.amount, 0);
  const outstanding = Math.max(0, given - back);
  const repayRatio = given ? Math.min(1, back / given) : 1;
  // average days from a credit to the payment that cleared it (FIFO)
  const q = credits.map(h => ({ ...h, left: h.amount })).sort((a, b) => b.day - a.day); const lags = [];
  for (const p of [...pays].sort((a, b) => b.day - a.day)) { let amt = p.amount; while (amt > 0 && q.length) { const h = q[0]; const take = Math.min(h.left, amt); h.left -= take; amt -= take; if (h.left <= 0) { lags.push(h.day - p.day); q.shift(); } } }
  const avgLag = lags.length ? lags.reduce((a, b) => a + b, 0) / lags.length : null;
  const kept = c.promises.filter(p => p.keptDay !== null && p.keptDay <= p.dueDay + 2).length, broken = c.promises.filter(p => p.keptDay === null || p.keptDay > p.dueDay + 2).length;
  const monthlySpend = c.monthlySpend;
  const R = [];
  let score = 50;
  const add = (pts, text, good) => { score += pts; R.push({ pts: Math.round(pts), text, good }); };
  add((repayRatio - .7) * 45, `Paid back ${Math.round(repayRatio * 100)}% of all udhaar so far`, repayRatio >= .7);
  if (avgLag !== null) add(avgLag <= 10 ? 12 : avgLag <= 20 ? 4 : -12, `Usually clears udhaar in ${Math.round(avgLag)} days`, avgLag <= 20);
  if (kept + broken) add(kept * 4 - broken * 6, `Kept ${kept} of ${kept + broken} promises to pay`, broken <= kept / 3);
  add(Math.min(12, c.monthsAsCustomer * 1.2), `Customer for ${c.monthsAsCustomer} months`, true);
  const load = monthlySpend ? outstanding / monthlySpend : 0;
  add(load <= .3 ? 6 : load <= .8 ? -4 : -16, `Owes ₹${outstanding.toLocaleString('en-IN')}, ${Math.round(load * 100)}% of a usual month's shopping`, load <= .8);
  score = Math.max(0, Math.min(100, Math.round(score)));
  const band = score >= 75 ? 'trusted' : score >= 50 ? 'watch' : 'careful';
  const limit = Math.round((band === 'trusted' ? .8 : band === 'watch' ? .4 : .1) * monthlySpend / 50) * 50;
  return { score, band, outstanding, limit, avgLag: avgLag === null ? null : Math.round(avgLag), repayRatio, kept, broken, reasons: R.sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts)) };
}

// ───────── polite reminders, only when it's allowed ─────────
export function reminderAllowed({ now, lastSentDaysAgo, sentThisWeek, festivalToday = false }) {
  const h = now.getHours();
  if (h < 9 || h >= 21) return { ok: false, code: 'QUIET_HOURS', why: 'Quiet hours: reminders go out only between 9 AM and 9 PM' };
  if (festivalToday) return { ok: false, code: 'FESTIVAL', why: 'Festival day: Tarazu waits until tomorrow' };
  if (sentThisWeek >= 2) return { ok: false, code: 'WEEKLY_CAP', why: 'Already reminded twice this week' };
  if (lastSentDaysAgo !== null && lastSentDaysAgo < 3) return { ok: false, code: 'TOO_SOON', why: 'Reminded less than 3 days ago' };
  return { ok: true, code: 'OK', why: 'Allowed now' };
}
const REMIND = {
  en: (n, a, s) => `Namaste ${n} ji, this is ${s}. A gentle reminder that ₹${a} is pending in your khata. Pay whenever convenient, by UPI or at the shop. Thank you!`,
  hi: (n, a, s) => `नमस्ते ${n} जी, ${s} से। आपके खाते में ₹${a} बाकी हैं। जब सुविधा हो, UPI से या दुकान पर दे दीजिए। धन्यवाद!`,
  mr: (n, a, s) => `नमस्कार ${n}, ${s} कडून. तुमच्या खात्यात ₹${a} बाकी आहेत. सोयीनुसार UPI ने किंवा दुकानात द्या. धन्यवाद!`,
  gu: (n, a, s) => `નમસ્તે ${n}, ${s} તરફથી. તમારા ખાતામાં ₹${a} બાકી છે. અનુકૂળતાએ UPI થી અથવા દુકાને ચૂકવી દેજો. આભાર!`,
  bn: (n, a, s) => `নমস্কার ${n}, ${s} থেকে বলছি। আপনার খাতায় ₹${a} বাকি আছে। সুবিধামতো UPI-তে বা দোকানে দিয়ে দেবেন। ধন্যবাদ!`,
  ta: (n, a, s) => `வணக்கம் ${n}, ${s} இலிருந்து. உங்கள் கணக்கில் ₹${a} நிலுவையில் உள்ளது. வசதிப்படும்போது UPI அல்லது கடையில் செலுத்தவும். நன்றி!`,
  te: (n, a, s) => `నమస్కారం ${n} గారు, ${s} నుండి. మీ ఖాతాలో ₹${a} బాకీ ఉంది. వీలైనప్పుడు UPI లేదా షాపులో చెల్లించండి. ధన్యవాదాలు!`,
  kn: (n, a, s) => `ನಮಸ್ಕಾರ ${n}, ${s} ಇಂದ. ನಿಮ್ಮ ಖಾತೆಯಲ್ಲಿ ₹${a} ಬಾಕಿ ಇದೆ. ಅನುಕೂಲವಾದಾಗ UPI ಅಥವಾ ಅಂಗಡಿಯಲ್ಲಿ ಪಾವತಿಸಿ. ಧನ್ಯವಾದಗಳು!`,
  ml: (n, a, s) => `നമസ്കാരം ${n}, ${s} ൽ നിന്ന്. നിങ്ങളുടെ കണക്കിൽ ₹${a} ബാക്കിയുണ്ട്. സൗകര്യം പോലെ UPI വഴിയോ കടയിലോ നൽകൂ. നന്ദി!`,
  pa: (n, a, s) => `ਸਤ ਸ੍ਰੀ ਅਕਾਲ ${n} ਜੀ, ${s} ਵੱਲੋਂ। ਤੁਹਾਡੇ ਖਾਤੇ ਵਿੱਚ ₹${a} ਬਾਕੀ ਹਨ। ਸਹੂਲਤ ਅਨੁਸਾਰ UPI ਜਾਂ ਦੁਕਾਨ 'ਤੇ ਦੇ ਦਿਓ। ਧੰਨਵਾਦ!`,
  ur: (n, a, s) => `السلام علیکم ${n} صاحب، ${s} کی طرف سے۔ آپ کے کھاتے میں ₹${a} باقی ہیں۔ سہولت سے UPI یا دکان پر ادا کر دیں۔ شکریہ!`,
  or: (n, a, s) => `ନମସ୍କାର ${n}, ${s} ରୁ। ଆପଣଙ୍କ ଖାତାରେ ₹${a} ବାକି ଅଛି। ସୁବିଧା ଅନୁସାରେ UPI କିମ୍ବା ଦୋକାନରେ ଦିଅନ୍ତୁ। ଧନ୍ୟବାଦ!`,
  as: (n, a, s) => `নমস্কাৰ ${n}, ${s}ৰ পৰা। আপোনাৰ খাতাত ₹${a} বাকী আছে। সুবিধামতে UPI বা দোকানত দিব। ধন্যবাদ!`,
};
export const reminderText = (lang, name, amount, shop) => (REMIND[lang] || REMIND.en)(name, amount.toLocaleString('en-IN'), shop);

// ───────── Pakka khata: a hash chain, so an edited entry shows ─────────
export async function sha256(text) {
  if (globalThis.crypto?.subtle) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  const { createHash } = await import('node:crypto'); return createHash('sha256').update(text).digest('hex');
}
const body = e => JSON.stringify([e.n, e.date, e.customer, e.type, e.amount, e.note || '']);
export async function chain(entries) {
  let prev = '0'.repeat(64); const out = [];
  for (const [i, e] of entries.entries()) { const h = await sha256(prev + body({ ...e, n: i + 1 })); out.push({ ...e, n: i + 1, prev, hash: h }); prev = h; }
  return out;
}
export async function verify(chained) {
  let prev = '0'.repeat(64);
  for (const e of chained) { if (e.prev !== prev) return { ok: false, at: e.n }; const h = await sha256(prev + body(e)); if (h !== e.hash) return { ok: false, at: e.n }; prev = e.hash; }
  return { ok: true, at: null };
}

// ───────── Dukaan passbook: the shop's own credit summary for a lender ─────────
export function passbook({ months, collected, given }) {
  // months: [{ label, sales }] oldest first
  const s = months.map(m => m.sales), last3 = s.slice(-3), prev3 = s.slice(-6, -3);
  const growth = prev3.length ? (last3.reduce((a, b) => a + b, 0) / prev3.reduce((a, b) => a + b, 0) - 1) : 0;
  const mean = s.reduce((a, b) => a + b, 0) / s.length, sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / s.length), steadiness = 1 - sd / mean;
  const collection = given ? collected / given : 1;
  const R = []; let score = 500;
  const add = (pts, text, good) => { score += pts; R.push({ pts: Math.round(pts), text, good }); };
  add(growth * 600, `Sales ${growth >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(growth * 100))}% vs the 3 months before`, growth >= 0);
  add((steadiness - .8) * 600, `Monthly sales steady within ±${Math.round(sd / mean * 100)}%`, steadiness >= .8);
  add((collection - .85) * 800, `Collects ${Math.round(collection * 100)}% of the udhaar it gives`, collection >= .85);
  add(Math.min(90, s.length * 10), `${s.length} months of records in Tarazu`, true);
  score = Math.max(300, Math.min(900, Math.round(score)));
  const avg = Math.round(mean);
  return { score, avgMonthlySales: avg, suggestedWorkingCapital: Math.round(avg * .35 / 1000) * 1000, growth, collection, reasons: R };
}
