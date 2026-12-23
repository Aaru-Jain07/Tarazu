// Tarazu engine: the shop's logic, pure functions, no network, no AI guesses.
// Every number Tarazu shows comes from here, so the same code runs in the browser, in the tests and in Munim ji's answers.

// ───────── numbers in Indian languages ─────────
const DIGITS = { '०': 0, '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9,   // Devanagari
  '০': 0, '১': 1, '২': 2, '৩': 3, '৪': 4, '৫': 5, '৬': 6, '৭': 7, '৮': 8, '৯': 9,                          // Bengali / Assamese
  '૦': 0, '૧': 1, '૨': 2, '૩': 3, '૪': 4, '૫': 5, '૬': 6, '૭': 7, '૮': 8, '૯': 9,                          // Gujarati
  '੦': 0, '੧': 1, '੨': 2, '੩': 3, '੪': 4, '੫': 5, '੬': 6, '੭': 7, '੮': 8, '੯': 9,                          // Gurmukhi
  '௦': 0, '௧': 1, '௨': 2, '௩': 3, '௪': 4, '௫': 5, '௬': 6, '௭': 7, '௮': 8, '௯': 9,                          // Tamil
  '౦': 0, '౧': 1, '౨': 2, '౩': 3, '౪': 4, '౫': 5, '౬': 6, '౭': 7, '౮': 8, '౯': 9,                          // Telugu
  '೦': 0, '೧': 1, '೨': 2, '೩': 3, '೪': 4, '೫': 5, '೬': 6, '೭': 7, '೮': 8, '೯': 9,                          // Kannada
  '୦': 0, '୧': 1, '୨': 2, '୩': 3, '୪': 4, '୫': 5, '୬': 6, '୭': 7, '୮': 8, '୯': 9,                          // Odia
  '൦': 0, '൧': 1, '൨': 2, '൩': 3, '൪': 4, '൫': 5, '൬': 6, '൭': 7, '൮': 8, '൯': 9,                          // Malayalam
  '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9 };                       // Urdu
export const normDigits = s => s.replace(/[०-९০-৯૦-૯੦-੯௦-௯౦-౯೦-೯୦-୯൦-൯۰-۹]/g, d => DIGITS[d]);

// unit words (value) and multipliers; Roman Hinglish/Marathi and native scripts
const UNITS = {
  ek: 1, ik: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, chhah: 6, saat: 7, aath: 8, nau: 9, das: 10,
  gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnis: 19, bees: 20, tees: 30, chalis: 40, chaalis: 40,
  pachas: 50, pachaas: 50, saath: 60, sattar: 70, assi: 80, nabbe: 90, pachchis: 25, pachees: 25, pachhattar: 75,
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10, 'बीस': 20, 'पच्चीस': 25, 'तीस': 30,
  'चालीस': 40, 'पचास': 50, 'साठ': 60, 'सत्तर': 70, 'पचहत्तर': 75, 'अस्सी': 80, 'नब्बे': 90,
  // Marathi
  'दोन': 2, 'पाच': 5, 'सहा': 6, 'नऊ': 9, 'वीस': 20, 'पन्नास': 50, 'शंभर': 100,
  // Bengali, Gujarati, Tamil, Telugu (common amount words)
  'এক': 1, 'দুই': 2, 'তিন': 3, 'চার': 4, 'পাঁচ': 5, 'দশ': 10, 'বিশ': 20, 'পঞ্চাশ': 50, 'একশো': 100,
  'એક': 1, 'બે': 2, 'ત્રણ': 3, 'ચાર': 4, 'પાંચ': 5, 'દસ': 10, 'વીસ': 20, 'પચાસ': 50,
  'ஒன்று': 1, 'இரண்டு': 2, 'மூன்று': 3, 'ஐந்து': 5, 'பத்து': 10, 'நூறு': 100, 'ఒకటి': 1, 'రెండు': 2, 'మూడు': 3, 'ఐదు': 5, 'పది': 10, 'వంద': 100,
  dedh: 1.5, 'डेढ़': 1.5, dhai: 2.5, dhaai: 2.5, 'ढाई': 2.5, aadha: .5, adha: .5, 'आधा': .5, sava: 1.25, 'सवा': 1.25,
};
const MULT = { sau: 100, so: 100, 'सौ': 100, 'शंभर': 100, hazaar: 1000, hazar: 1000, 'हज़ार': 1000, 'हजार': 1000, 'हज़ार': 1000, 'হাজার': 1000, 'હજાર': 1000, 'ஆயிரம்': 1000, 'వెయ్యి': 1000,
  lakh: 100000, lac: 100000, 'लाख': 100000, 'লাখ': 100000, 'લાખ': 100000 };

// Read a run of tokens as one amount: "teen sau pachas" = 350, "dedh hazaar" = 1500, "2 hazaar 300" = 2300.
export function readNumber(tokens, i) {
  let total = 0, cur = null, used = 0;
  for (let k = i; k < tokens.length; k++) {
    const w = tokens[k].toLowerCase(), n = /^\d+(\.\d+)?$/.test(w) ? parseFloat(w) : UNITS[w];
    if (n !== undefined) { cur = (cur ?? 0) + n; used = k - i + 1; continue; }
    if (MULT[w] && (cur !== null || k === i)) { total += (cur ?? 1) * MULT[w]; cur = null; used = k - i + 1; continue; }
    break;
  }
  if (!used) return null;
  return { value: total + (cur ?? 0), used };
}

// ───────── Bolo khata: one spoken line → one khata entry ─────────
const W_CREDIT = ['udhaar', 'udhar', 'udhaari', 'baaki', 'baki', 'khate', 'khata', 'credit', 'उधार', 'उधारी', 'बाकी', 'बाक़ी', 'खाते', 'ধার', 'বাকি', 'ઉધાર', 'બાકી', 'கடன்', 'అప్పు', 'ಸಾಲ', 'ਉਧਾਰ', 'ادھار', 'ବାକି', 'കടം'];
const W_PAY = ['jama', 'diye', 'diya', 'de', 'gaya', 'gayi', 'chukaye', 'chukaya', 'lautaye', 'paid', 'paise', 'wapas', 'जमा', 'दिए', 'दिया', 'दे', 'गया', 'चुकाए', 'चुकाया', 'वापस', 'दिले', 'জমা', 'দিল', 'দিয়েছে', 'જમા', 'આપ્યા', 'கொடுத்தார்', 'செலுத்தினார்', 'చెల్లించారు', 'ਜਮ੍ਹਾ', 'جمع'];
const W_RUPEE = ['rs', 'rs.', 'rupaye', 'rupaiye', 'rupay', 'rupees', 'rupee', 'rupya', '₹', 'रुपये', 'रुपए', 'रुपया', 'रु', 'টাকা', 'রুপি', 'રૂપિયા', 'ரூபாய்', 'రూపాయలు', 'ರೂಪಾಯಿ', 'ਰੁਪਏ', 'روپے', 'ଟଙ୍କା', 'രൂപ'];
const W_QTYUNIT = { kilo: 'kg', kg: 'kg', kilos: 'kg', 'किलो': 'kg', packet: 'pack', packets: 'pack', pkt: 'pack', 'पैकेट': 'pack', litre: 'L', liter: 'L', ltr: 'L', 'लीटर': 'L', dozen: 'dozen', darjan: 'dozen', 'दर्जन': 'dozen', gram: 'g', gm: 'g', 'ग्राम': 'g' };
const STOP = new Set(['ne', 'ko', 'ka', 'ki', 'ke', 'se', 'aur', 'or', 'mein', 'me', 'liya', 'li', 'le', 'lekar', 'gaye', 'hai', 'he', 'tha', 'the', 'aaj', 'kal', 'bhai', 'ji', 'ने', 'को', 'का', 'की', 'के', 'से', 'और', 'में', 'लिया', 'ली', 'है', 'था', 'आज', 'जी', 'भाई', 'ने']);

export function parseEntry(text, catalogue = []) {
  const raw = (text || '').trim();
  const clean = normDigits(raw).replace(/₹\s*/g, ' ₹ ').replace(/[,.!?।]/g, ' ');
  const tokens = clean.split(/\s+/).filter(Boolean);
  const low = tokens.map(t => t.toLowerCase());
  const has = list => low.some(t => list.includes(t));
  const reasons = [];

  // amount = the number next to a rupee word, else the last number that isn't a quantity
  let amount = null, amountAt = -1;
  const nums = [];
  for (let i = 0; i < tokens.length; i++) { const r = readNumber(tokens, i); if (r) { nums.push({ at: i, ...r }); i += r.used - 1; } }
  for (const n of nums) {
    const next = low[n.at + n.used], prev = low[n.at - 1];
    if (W_RUPEE.includes(next) || W_RUPEE.includes(prev)) { amount = n.value; amountAt = n.at; reasons.push('amount next to a rupee word'); }
  }
  const items = [];
  for (const n of nums) {
    const unit = W_QTYUNIT[low[n.at + n.used]];
    if (unit && n.at !== amountAt) {
      const name = tokens.slice(n.at + n.used + 1, n.at + n.used + 3).filter(w => !STOP.has(w.toLowerCase()) && !readNumber([w], 0) && !W_CREDIT.includes(w.toLowerCase()) && !W_RUPEE.includes(w.toLowerCase())).slice(0, 1).join(' ');
      const hit = catalogue.find(c => c.aliases.some(a => name.toLowerCase().includes(a)));
      items.push({ qty: n.value, unit, name: hit ? hit.name : name || '?' });
    }
  }
  if (amount === null) {
    const cand = nums.filter(n => !W_QTYUNIT[low[n.at + n.used]]);
    if (cand.length) { amount = cand[cand.length - 1].value; amountAt = cand[cand.length - 1].at; reasons.push('only number in the sentence that is not a quantity'); }
  }
  if (amount === null && items.length && catalogue.length) {
    const sum = items.reduce((s, it) => { const c = catalogue.find(x => x.name === it.name); return c ? s + c.price * it.qty : NaN; }, 0);
    if (Number.isFinite(sum) && sum > 0) { amount = Math.round(sum); reasons.push('worked out from the price list'); }
  }

  const type = has(W_PAY) && !has(W_CREDIT) ? 'payment' : has(W_CREDIT) ? 'credit' : has(W_PAY) ? 'payment' : 'sale';
  reasons.push(type === 'credit' ? 'heard an udhaar word' : type === 'payment' ? 'heard a payment word' : 'no udhaar or payment word, treated as a cash sale');

  // customer = words before ne/को/ने or the first non-number, non-keyword word
  let customer = null;
  const markIdx = low.findIndex(t => ['ne', 'ने', 'ko', 'को', 'नी', 'ने'].includes(t));
  const isName = w => !STOP.has(w.toLowerCase()) && !readNumber([w], 0) && !W_CREDIT.includes(w.toLowerCase()) && !W_PAY.includes(w.toLowerCase()) && !W_RUPEE.includes(w.toLowerCase()) && !W_QTYUNIT[w.toLowerCase()] && w !== '₹';
  if (markIdx > 0) customer = tokens.slice(Math.max(0, markIdx - 2), markIdx).filter(isName).join(' ');
  if (!customer) customer = tokens.find(isName) || null;
  if (customer) customer = customer.replace(/^./, c => c.toUpperCase());

  const questions = [];
  if (amount === null) questions.push('amount');
  if (!customer && type !== 'sale') questions.push('customer');
  const confidence = Math.max(0.2, Math.min(0.98, 0.55 + (amount !== null ? 0.25 : -0.3) + (customer ? 0.12 : -0.1) + (reasons[0]?.startsWith('amount next') ? 0.06 : 0)));
  return { text: raw, type, amount, customer, items, questions, confidence: Math.round(confidence * 100) / 100, reasons };
}

// ───────── seeded randomness (same sample shop on every visit) ─────────
export function seeded(seed) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const quantile = (xs, q) => { const s = [...xs].sort((a, b) => a - b); const p = (s.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return s[lo] + (s[hi] - s[lo]) * (p - lo); };
export const median = xs => quantile(xs, .5);

// ───────── Stock: a likely RANGE, not one number ─────────
// Festivals that move kirana demand (dates are the 2026–27 calendar); lift is a planning assumption the owner can change.
export const FESTIVALS = [
  { name: 'Makar Sankranti', date: '2027-01-14', lift: { sugar: 1.6, til: 2.5, jaggery: 2.2, oil: 1.2 } },
  { name: 'Holi', date: '2027-03-22', lift: { sugar: 1.4, maida: 1.5, oil: 1.3, snacks: 1.5 } },
  { name: 'Eid-ul-Fitr', date: '2027-03-10', lift: { sugar: 1.5, vermicelli: 2.5, milk: 1.4, oil: 1.2 } },
  { name: 'Christmas', date: '2026-12-25', lift: { maida: 1.4, sugar: 1.3, butter: 1.5 } },
];
export function upcomingFestival(today, days, tag) {
  const t0 = new Date(today).getTime();
  return FESTIVALS.map(f => ({ ...f, inDays: Math.round((new Date(f.date).getTime() - t0) / 864e5) }))
    .filter(f => f.inDays >= 0 && f.inDays <= days && f.lift[tag]).sort((a, b) => a.inDays - b.inDays)[0] || null;
}

// sales: last N days of units (oldest first); dow factors from the history; bootstrap the residuals for the range.
export function forecastRange({ sales, horizon, today = '2026-12-23', tag = '', sims = 400, seed = 7 }) {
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
