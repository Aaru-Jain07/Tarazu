// Questions a shopkeeper asks, in Hindi, Hinglish and English: price sums, plain maths, rates, dates, how-to and small talk.
// Rules only. It returns what was asked and, for sums, the answer with its working. It returns null when the question is not its own.
// Every line for the owner is [Hinglish, Hindi, English].
import { normDigits, readNumber } from './understand.js';
import { festivals } from './engine.js';

const R2 = n => Math.round(n * 100) / 100, inr = n => (n < 0 ? '−' : '') + '₹' + Math.abs(R2(n)).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const UNIT = {}; const unit = (dim, f, words) => words.split(' ').forEach(w => UNIT[w] = { dim, f });
unit('kg', 1, 'kg kgs kilo kilos kilogram kilograms किलो किग्रा'); unit('kg', .001, 'g gm gms gram grams graam ग्राम');
unit('L', 1, 'l ltr litre litres liter liters leetar लीटर लिटर'); unit('L', .001, 'ml एमएल');
unit('pc', 1, 'piece pieces pcs pc nag peace पीस नग'); unit('pc', 12, 'dozen darjan darzan दर्जन');
unit('packet', 1, 'packet packets pkt pack packs thaili पैकेट थैली'); unit('box', 1, 'peti petiyan box boxes carton case bora bori पेटी बोरी डिब्बा');
unit('bottle', 1, 'bottle bottles botal bottal बोतल');
const MONEY = /^(rupaye|rupaya|rupay|rupees?|rupiya|rupaiya|rupye|rupe|rs|inr|रुपये|रुपए|रुपया|रुपयों|रुपे)$/;
export const QW = /\b(kitn[aeiy]*|kitta|kitte|kya|kyaa|kaun|kon|kaunsa|kaunsi|kis|kisne|kiska|kiske|kisko|kab|kais[aei]|kese|kahan|kaha|kyun|kyu|kyon|how|what|whats|which|who|whom|when|where|why|is there|do (we|i|you) have|can (you|i)|batao|bata|bolo|calculate|tell)\b|कितन|क्या|कौन|किस|कब|कैसे|कहाँ|कहां|क्यों|बताओ|बता|\?/;
const COST = /\b(kitne (ka|ki|ke|me|mein|rupaye|rupees|paise|hue|hua)|kitna (hua|hoga|padega|banega|ban|lagega|paisa|rupaya|rs)|kitni (hui|hogi|padegi)|ka kitna|ke kitne|ki kitni|price|prices|cost|costs|rate|rates|daam|dam|bhav|bhaav|mrp|worth|how much|total|amount|padega|padegi)\b|कितने (का|की|के|में|रुप|पैस|हुए|हुआ)|कितना (हुआ|होगा|पड़ेगा|बनेगा|लगेगा)|का कितना|के कितने|दाम|भाव|रेट|कीमत|क़ीमत|टोटल/;
const STOCKW = /\b(bach[aeiy]*|stock|left|available|shelf|remaining|pada|padi|have|there|rakha|maujood)\b|बच|स्टॉक|पड़[ाीे]|रखा/;

function read(text) { // words, with every number sorted into weight/count, money, or just a number
  let s = normDigits(text.toLowerCase()).replace(/(\d),(?=\d{2,3}(\D|$))/g, '$1').replace(/₹|\brs\.?(?=\s*\d)/g, ' ₹ ').replace(/(\d)\s*(%|percent\b|pratishat\b|परसेंट|प्रतिशत|फीसदी|taka\b)/g, '$1 % ').replace(/\b(paav|pav|pao|पाव)( kilo| kg| किलो)?(?=\s|$)|पाव( किलो)?/g, ' 250 gram ').replace(/(\d)([a-z]+)\b/g, '$1 $2').replace(/\bdo (we|i|you|they)\b/g, '$1');
  s = s.replace(/([^\d\s])\.(?=\s|$)/g, '$1').replace(/(\d)\.(?=\s|$)/g, '$1').replace(/["“”:;,!|।]/g, ' ').replace(/\?/g, ' ? ');
  const ws = s.split(/\s+/).filter(Boolean), nums = [];
  for (let i = 0; i < ws.length; i++) {
    if (/^(so|saw|k)$/.test(ws[i]) || (ws[i] === 'che' && !UNIT[ws[i + 1]]) || (ws[i] === 'sat' && !UNIT[ws[i + 1]])) continue;
    const n = readNumber(ws, i); if (!n) continue; const e = i + n.used, u = UNIT[ws[e]], nx = ws[e] || '';
    const x = { v: n.value, i, end: e - 1 };
    if (nx === '%') Object.assign(x, { t: 'pct', end: e }); else if (ws[i - 1] === '₹' || MONEY.test(nx)) Object.assign(x, { t: 'money', end: MONEY.test(nx) ? e : e - 1 });
    else if (u) Object.assign(x, { t: 'qty', dim: u.dim, q: n.value * u.f, end: e, said: `${n.value} ${ws[e]}` }); else x.t = 'num';
    nums.push(x); i = x.end;
  }
  // "10 ande 70 ke, 30 ande": two numbers in front of the same word are counts of that thing
  const noun = n => { const w = ws[n.t === 'qty' ? n.end + 1 : n.end + 1] || ''; return /^[\p{L}\p{M}]{3,}/u.test(w) && !/^(aur|and|the|for|hai|mein|main|par|say|was|per|from|with|into|times|guna|wale|wala|diy[ae]|liy[ae]|gay[ae]|hua|hue|udhaa?r|baa?ki|kitn\S*|और|तो|में|मैं|पर|से|दिए|दिया|लिया|हुआ|गए|उधार|बाकी|कितन\S*)$/.test(w) ? w : null; };
  if (!nums.some(n => n.t === 'money') || nums.length >= 3) nums.forEach(n => { const w = noun(n); if (n.t === 'num' && w && nums.some(m => m !== n && noun(m) === w && (m.t === 'num' || m.dim === 'pc'))) n.same = true; });
  nums.filter(n => n.same).forEach(n => Object.assign(n, { t: 'qty', dim: 'pc', q: n.v, said: `${n.v}` }));
  return { ws, nums, j: ws.join(' ') };
}
const size = (dim, q) => dim === 'kg' && q < 1 ? `${R2(q * 1000)} g` : dim === 'L' && q < 1 ? `${R2(q * 1000)} ml` : `${R2(q)} ${dim === 'pc' ? 'piece' : dim}`;
const short = c => c.name.replace(/\s*\(.*?\)/g, '').replace(/\s\d.*$/, '');
const sum = (label, value, how, x = {}) => ({ kind: 'math', label, value: typeof value === 'number' ? R2(value) : undefined, big: typeof value === 'number' ? inr(value) : value, how: Array.isArray(how) ? how : [how, how, how], ...x });

function expression(s) { // 450+320, (12*45)/2
  const t = s.replace(/[×x✕]/g, '*').replace(/÷/g, '/').replace(/\s/g, ''); if (!/^[\d.()+\-*/]+$/.test(t) || !/\d[+\-*/(]+\d/.test(t)) return null; let i = 0;
  const f = () => { if (t[i] === '(') { i++; const v = a(); if (t[i++] !== ')') throw 0; return v; } if (t[i] === '-') { i++; return -f(); } const m = t.slice(i).match(/^\d+(\.\d+)?|^\.\d+/); if (!m) throw 0; i += m[0].length; return +m[0]; };
  const m = () => { let v = f(); while (t[i] === '*' || t[i] === '/') { const o = t[i++], b = f(); v = o === '*' ? v * b : v / b; } return v; }, a = () => { let v = m(); while (t[i] === '+' || t[i] === '-') { const o = t[i++], b = m(); v = o === '+' ? v + b : v - b; } return v; };
  try { const v = a(); return i === t.length && Number.isFinite(v) ? { v, t } : null; } catch { return null; }
}
const plain = (v, how) => sum(['Jawaab', 'जवाब', 'Answer'], R2(v).toLocaleString('en-IN', { maximumFractionDigits: 2 }), how, { value: R2(v) });

function maths(r, raw, { goods, catalogue, person }) {
  const { ws, nums, j } = r, qs = nums.filter(n => n.t === 'qty'), ps = nums.filter(n => n.t === 'pct'); let ms = nums.filter(n => n.t === 'money'), pl = nums.filter(n => n.t === 'num');
  const asks = QW.test(j) || COST.test(j), item = goods(ws), khata = /\b(udhaa?r|baa?ki|khat[ae]|owes?|liya|liye|diy[ae]|took|paid|gave)\b|उधार|बाकी|खात|लिया|लिए|दिया|दिए/.test(j);
  // a bare sum: 450 + 320
  const ex = expression(normDigits(raw).toLowerCase().replace(/(\d),(?=\d{2,3}(\D|$))/g, '$1').replace(/₹|\brs\.?\b|rupaye|rupees?/g, '').replace(/\b(kitna|kitne|hua|hota|hai|hoga|what|whats|is|ka|total|batao|calculate|equals?)\b|कितना|हुआ|होगा|होता|है|बताओ|[?=]/g, '').replace(/(\d)\s*x\s*(?=\d)/g, '$1*'));
  if (ex) return plain(ex.v, ex.t.replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/\+/g, ' + ').replace(/-/g, ' − '));
  if (!asks && !(ps.length === 1 && !person) && !/\b(jodo|jod do|ghatao|guna karo|add|minus|plus|multiply|divide|divided|times)\b|जोड़ो|घटाओ|गुणा/.test(j)) return null;
  if (person && khata) return null;
  // percent: a part, a discount, or tax on top
  if (ps.length === 1 && ms.length + pl.length === 1) { const x = (ms[0] || pl[0]).v, p = ps[0].v, part = x * p / 100;
    if (/\b(discount|off|chhoot|chhut|choot|kam|less|minus)\b|छूट|कम|डिस्काउंट/.test(j)) return sum([`${p}% chhoot ke baad`, `${p}% छूट के बाद`, `After ${p}% off`], x - part, `${inr(x)} − ${inr(part)}`);
    if (/\b(jod|jodo|jodke|add|plus|upar|badha|extra|with gst|gst ke saath|including|margin|munafa)\b|जोड़|ऊपर|बढ़ा/.test(j)) return sum([`${p}% jodkar`, `${p}% जोड़कर`, `With ${p}% added`], x + part, `${inr(x)} + ${inr(part)}`);
    return sum([`${inr(x)} ka ${p}%`, `${inr(x)} का ${p}%`, `${p}% of ${inr(x)}`], part, `${inr(x)} × ${p} ÷ 100`); }
  // bought at, sold at
  if (/\b(bech|becha|beche|bechu|bechun|bechna|sold|sell|selling)\b|बेच/.test(j) && ms.length + pl.length === 2 && !qs.length) { const two = [...ms, ...pl].sort((a, b) => a.i - b.i), sb = ws.findIndex(w => /^(bech\S*|sold|sell|selling)$|^बेच/.test(w)), after = two.find(x => x.i > sb), before = [...two].reverse().find(x => x.i < sb), near = /^(for|at)$/.test(ws[sb + 1] || '') || (/^s/.test(ws[sb]) && after) ? after || before : before || after, sell = near.v, buy = two.find(x => x !== near).v, d = sell - buy;
    return sum(d < 0 ? ['Nuksaan', 'नुकसान', 'Loss'] : ['Munafa', 'मुनाफा', 'Profit'], Math.abs(d), [`${inr(sell)} − ${inr(buy)}. Khareed par ${R2(Math.abs(d) / buy * 100)}%`, `${inr(sell)} − ${inr(buy)}। खरीद पर ${R2(Math.abs(d) / buy * 100)}%`, `${inr(sell)} − ${inr(buy)}. That is ${R2(Math.abs(d) / buy * 100)}% on cost`]); }
  // so much costs this, what will that much cost
  if (qs.length === 1 && ms.length === 1 && pl.length === 1) { const p = pl[0]; Object.assign(p, { t: 'qty', dim: qs[0].dim, q: p.v * (qs[0].q / qs[0].v), said: `${p.v}` }); qs.push(p); qs.sort((a, b) => a.i - b.i); pl = []; }
  if (!ms.length && pl.length === 1 && qs.length && !goods([ws[pl[0].end + 1] || ''])) { ms = pl; pl = []; }
  const nm = item ? short(item) + ' ' : '';
  if (qs.length === 2 && ms.length === 1 && !pl.length && qs[0].dim === qs[1].dim) {
    const at = ws.findIndex(w => /^(kitn\S*|how|what|कितन\S*)$/.test(w)), gap = q => at < 0 ? 0 : Math.min(Math.abs(q.i - at), Math.abs(q.end - at)), side = at < 0 ? null : /^(how|what)$/.test(ws[at]) ? qs.find(q => q.i > at) : [...qs].reverse().find(q => q.i < at), want = side || (gap(qs[0]) < gap(qs[1]) ? qs[0] : qs[1]), given = want === qs[0] ? qs[1] : qs[0], one = ms[0].v / given.q;
    return sum([`${nm}${size(want.dim, want.q)}`, `${nm}${size(want.dim, want.q)}`, `${nm}${size(want.dim, want.q)}`], one * want.q, [`${size(given.dim, given.q)} ka ${inr(ms[0].v)}, yaani 1 ${want.dim === 'pc' ? 'piece' : want.dim} ka ${inr(one)}. ${inr(one)} × ${R2(want.q)}`, `${size(given.dim, given.q)} का ${inr(ms[0].v)}, यानी 1 ${want.dim === 'pc' ? 'पीस' : want.dim} का ${inr(one)}। ${inr(one)} × ${R2(want.q)}`, `${size(given.dim, given.q)} is ${inr(ms[0].v)}, so 1 ${want.dim === 'pc' ? 'piece' : want.dim} is ${inr(one)}. ${inr(one)} × ${R2(want.q)}`]);
  }
  if (qs.length === 1 && ms.length === 1 && !pl.length) { const q = qs[0], m = ms[0].v, d = q.dim === 'pc' ? 'piece' : q.dim;
    // "2 kilo 100 ka, to 1 kilo?" with the second amount left unsaid
    if (/\b(per|ek|1|one|each|prati)\b.{0,8}(kitn|how|rate|price)|\b(rate|bhav|per (kg|kilo|piece|litre))\b.{0,6}(kya|kitn|\?|$)|एक.{0,8}कितन/.test(j.slice(j.indexOf(ws[q.end]))) || (q.i < ms[0].i && /\b(per (kg|kilo|piece|litre)|ek kilo|1 kilo)\b/.test(j))) return sum([`${nm}1 ${d} ka`, `${nm}1 ${d} का`, `${nm}1 ${d}`], m / q.q, `${inr(m)} ÷ ${R2(q.q)}`);
    const pack = item && item.size !== 1 && item.unit === q.dim ? { q: item.size, v: m / item.size * q.q } : null;
    return sum([`${nm}${size(q.dim, q.q)}`, `${nm}${size(q.dim, q.q)}`, `${nm}${size(q.dim, q.q)}`], m * q.q, [`${inr(m)} ko 1 ${d} ka daam maana. ${inr(m)} × ${R2(q.q)}`, `${inr(m)} को 1 ${d} का दाम माना। ${inr(m)} × ${R2(q.q)}`, `Taking ${inr(m)} as the price of 1 ${d}. ${inr(m)} × ${R2(q.q)}`], pack ? { open: true, also: [`Agar ${inr(m)} poore ${pack.q} ${d} ke packet ka hai, to ${size(q.dim, q.q)} ka ${inr(pack.v)}.`, `अगर ${inr(m)} पूरे ${pack.q} ${d} के पैकेट का है, तो ${size(q.dim, q.q)} का ${inr(pack.v)}।`, `If ${inr(m)} is for the full ${pack.q} ${d} pack, then ${size(q.dim, q.q)} is ${inr(pack.v)}.`] } : { open: true }); }
  // priced from the shop's own list: "2 kilo cheeni aur 3 butter kitne ka"
  if (item && !ms.length && nums.length && !ps.length && !(STOCKW.test(j) && !COST.test(j))) {
    const L = []; let miss = false;
    nums.forEach((n, k) => { const stop = nums[k + 1]?.i ?? ws.length, g = goods(ws.slice(n.end + 1, stop)) || (k === 0 ? goods(ws.slice(0, n.i)) : null); if (!g) { miss = true; return; } const per = n.t === 'qty' && n.dim === g.unit && ['kg', 'L'].includes(n.dim) ? g.price / g.size * (g.unit === 'g' ? .001 : 1) : n.t === 'qty' && n.dim === 'kg' && g.unit === 'g' ? g.price / g.size * 1000 : n.dim === 'box' ? g.price * g.pack : g.price; const q = n.t === 'qty' ? n.q : n.v; L.push({ g, q, amt: per * q, per, said: n.said || `${n.v}` }); });
    if (L.length && !miss) { const t = L.reduce((s, x) => s + x.amt, 0); return sum([L.map(x => `${short(x.g)} ${x.said}`).join(', ')].flatMap(x => [x, x, x]), t, [`Aapki price list se: ${L.map(x => `${x.g.name} ${inr(x.g.price)}`).join(', ')}`, `आपकी प्राइस लिस्ट से: ${L.map(x => `${x.g.name} ${inr(x.g.price)}`).join(', ')}`, `From your price list: ${L.map(x => `${x.g.name} ${inr(x.g.price)}`).join(', ')}`], { open: true }); }
  }
  // so many rupees, how much of it
  if (item && ms.length + pl.length === 1 && !qs.length && /\b(kitn[aiey]\S*|how (much|many))\b|कितन/.test(j)) { const m = (ms[0] || pl[0]).v, n = Math.floor(m / item.price + 1e-9), w = item.unit === 'g' ? 'kg' : item.unit, q = m / item.price * item.size * (item.unit === 'g' ? .001 : 1), left = m - n * item.price;
    return sum([`${inr(m)} mein ${short(item)}`, `${inr(m)} में ${short(item)}`, `${short(item)} for ${inr(m)}`], ['kg', 'L'].includes(w) ? size(w, q) : `${n}`, [`${item.name} ${inr(item.price)} ka hai. Poore packet: ${n}, bachenge ${inr(left)}`, `${item.name} ${inr(item.price)} का है। पूरे पैकेट: ${n}, बचेंगे ${inr(left)}`, `${item.name} is ${inr(item.price)}. Full packs: ${n}, with ${inr(left)} left`], { open: true }); }
  // plain maths said in words
  const all = [...ms, ...pl].sort((a, b) => a.i - b.i), v = all.map(x => x.v), rup = ms.length > 0 || /\b(paise|paisa|note|change|wapas|bill|hua|hue)\b|पैस|वापस|हुआ|हुए/.test(j), out = (n, how) => rup ? sum(['Jawaab', 'जवाब', 'Answer'], n, how) : plain(n, how);
  if (qs.length || ps.length || v.length < 2) return null; const show = o => v.map(x => rup ? inr(x) : R2(x)).join(o);
  if (/\b(guna|gunaa|times|multiply|multiplied|into)\b|गुना|गुणा/.test(j)) return plain(v.reduce((a, b) => a * b), v.join(' × '));
  if (/\b(divide|divided|baant\S*|bant\S*|bhaag|batwara|split|logon mein|each)\b|बाँट|बांट|भाग/.test(j) && v[1]) return out(v[0] / v[1], `${rup ? inr(v[0]) : v[0]} ÷ ${v[1]}`);
  if (/\b(minus|ghata\S*|se kam|mein se|me se|bach\S*|baaki|baki|remaining|left|wapas|vapas|change|return|gaye|farak|fark|difference|subtract)\b|घटा|बच|बाकी|वापस|में से|फर्क/.test(j) || (khata && v.length === 2 && /diy|paid|gave|दि/.test(j))) { const a = Math.max(v[0], v.length === 2 ? v[1] : v[0]), rest = v.length === 2 ? Math.min(v[0], v[1]) : v.slice(1).reduce((x, y) => x + y, 0); return out(a - rest, v.length === 2 ? `${rup ? inr(a) : a} − ${rup ? inr(rest) : rest}` : show(' − ')); }
  if (/\b(plus|aur|jod\S*|total|and|add|sum|milakar|milake|mila ke|kul|hua|hue)\b|और|जोड़|टोटल|कुल|मिलाकर|हुआ|हुए/.test(j)) return out(v.reduce((a, b) => a + b), show(' + '));
  return null;
}

// ───────── things that are not sums ─────────
const HELP = [
  [/\b(udhaa?r|khata)\b.*(likh|write|add|note|daal)|(likh|write|add).*(udhaa?r|khata)|उधार.*लिख|खात.*लिख/, ['Bas bol do: naam, saman aur kitna diya. Main padhkar sunaunga, aap "haan" bolo, tab likhunga.', 'बस बोल दो: नाम, सामान और कितना दिया। मैं पढ़कर सुनाऊँगा, आप "हाँ" बोलो, तब लिखूँगा।', 'Just say the name, what they took and what they paid. I read it back, and write it when you say yes.'], ['Ravi ne 500 ka saman liya, 200 diye']],
  [/galat|wrong|delete|hata|undo|mistake|sudhar|edit|correct|गलत|हटा|सुधार/, ['"Wapas lo" dabao ya "undo" bolo, aakhri entry wapas ho jayegi. Purani entry mitati nahi, uski ulti entry lagti hai, isliye khata saaf rehta hai.', '"वापस लो" दबाओ या "undo" बोलो, आखिरी एंट्री वापस हो जाएगी। पुरानी एंट्री मिटती नहीं, उसकी उलटी एंट्री लगती है, इसलिए खाता साफ रहता है।', 'Press "Undo" or say "undo" to take back the last entry. Nothing is erased; the taking back is written too, so the khata stays honest.'], []],
  [/photo|camera|scan|bill (kaise|padh|read)|फोटो|स्कैन/, ['Box ke paas camera dabao aur bill ya payment screenshot ki photo do. Bill ho to maal ki ginti bhi milaunga.', 'बॉक्स के पास कैमरा दबाओ और बिल या पेमेंट स्क्रीनशॉट की फोटो दो। बिल हो तो माल की गिनती भी मिलाऊँगा।', 'Press the camera next to the box and give me a photo of a bill or a payment screenshot. For a bill, I also check the count.'], ['ginti']],
  [/remind|yaad dila|taqaza|takaza|vasool|wasool|recover|याद दिला|तकाज़ा|वसूल/, ['Khata kholo, grahak chuno, "Yaad dilao" dabao. Message likha hua milega, bhejna aapke haath mein hai. Sirf subah 9 se raat 9 tak, hafte mein do baar.', 'खाता खोलो, ग्राहक चुनो, "याद दिलाओ" दबाओ। मैसेज लिखा हुआ मिलेगा, भेजना आपके हाथ में है। सिर्फ सुबह 9 से रात 9 तक, हफ्ते में दो बार।', 'Open Khata, pick the customer and press the reminder button. The message is written for you; you send it. Only between 9 AM and 9 PM, twice a week at most.'], ['kaun kaun udhaar pe hai']],
  [/backup|safe|data|phone (kho|badal|change)|new phone|बैकअप|सुरक्षित|डेटा/, ['Khata isi phone ke browser mein rehta hai. Hisaab mein "Backup" se file nikaal lo, naye phone mein wahi file khol do.', 'खाता इसी फोन के ब्राउज़र में रहता है। हिसाब में "बैकअप" से फाइल निकाल लो, नए फोन में वही फाइल खोल दो।', 'The khata is kept in this browser. Take a backup file from Hisaab, and open that file on a new phone.'], []],
  [/(naya|new|add).*(item|saman|product|maal)|(item|saman|product).*(add|daal|jod)|नया.*(सामान|आइटम)/, ['Stock kholo aur "Naya saman" mein naam aur daam daalo.', 'स्टॉक खोलो और "नया सामान" में नाम और दाम डालो।', 'Open Stock and add the name and price of the new item.'], []],
  [/(language|bhasha|hindi|english|भाषा).*(change|badal|kaise|mein|बदल)|(change|badal).*(language|bhasha|भाषा)/, ['Upar bhasha ka button hai: Hinglish, Hindi ya English.', 'ऊपर भाषा का बटन है: हिंग्लिश, हिंदी या अंग्रेज़ी।', 'The language button is at the top: Hinglish, Hindi or English.'], []],
];
const CAN = ['Yeh sab kar sakta hoon: udhaar likhna, maal milana, daam ka hisaab, stock batana, galla milana aur din ka hisaab. Aise poocho:', 'यह सब कर सकता हूँ: उधार लिखना, माल मिलाना, दाम का हिसाब, स्टॉक बताना, गल्ला मिलाना और दिन का हिसाब। ऐसे पूछो:', 'I can write udhaar, check deliveries, work out prices, tell you the stock, match the galla and close the day. Try asking:'];
const TRY = ['3 kilo aata 200 ka to 6 kilo kitne ka?', 'cheeni ka rate kya hai?', 'Ravi ka kitna baaki hai?', 'is hafte ki bikri kitni hui?'];

export function askShop(raw, ctx, { goods, person = null, supplier = null }) {
  const r = read(raw), { ws, nums, j } = r, asks = QW.test(j) || QW.test(raw.toLowerCase()), item = goods(ws), say = (label, chips = []) => ({ kind: 'say', label, chips });
  if (/^(hi|hello|hey|hii+|namaste|namaskar|namaskaar|ram ram|salaam|good (morning|evening|afternoon)|नमस्ते|नमस्कार|राम राम|हेलो)( (ji|bhai|tarazu|जी|भाई))?$/.test(j)) return say(['Namaste! Boliye, kya likhna hai ya kya poochna hai?', 'नमस्ते! बोलिए, क्या लिखना है या क्या पूछना है?', 'Hello! What should I write, or what would you like to know?'], TRY.slice(1));
  if (/^(thanks?|thank you|thankyou|shukriya|dhanyavaad|dhanyawad|धन्यवाद|शुक्रिया)( .{0,12})?$/.test(j)) return say(['Khushi hui. Aur kuch?', 'खुशी हुई। और कुछ?', 'Glad to help. Anything else?']);
  if (/\b(kaise ho|how are you|kya haal)\b|कैसे हो|क्या हाल/.test(j)) return say(['Main theek hoon, khata taiyaar hai. Aap boliye.', 'मैं ठीक हूँ, खाता तैयार है। आप बोलिए।', 'All well, and the khata is ready. Go ahead.']);
  if (/\b(tum|aap|tu) (kaun|kon|kya) (ho|hai|kar)|\bwho are you\b|what (are you|can you do|is tarazu)|kya kya kar (sak|le)|kya kar sakt|^help( \?)?$|madad|(तुम|आप) (कौन|क्या)|क्या कर सकते|मदद/.test(j)) return say(CAN, TRY);
  if (/\b(aaj|today|kya|what|kaunsi|which).*(tarikh|tareekh|date|din hai|day is)\b|\b(date|tarikh) (kya|today|aaj)|(आज|क्या|कौन).*(तारीख|दिन है)/.test(j) && !/\d/.test(j)) return { kind: 'date' };
  if (/\b(time|samay|kitne baje|kitna baja)\b.*(kya|hua|hai|what|is|\?)|what time|कितने बजे|कितना बजा|समय/.test(j) && !nums.length) return { kind: 'time' };
  if (/tyoha?ar|tyohaar|festival|त्योहार|त्यौहार/.test(j) && asks) { const nxt = /\b(agla|agli|next)\b|अगल/.test(j), f = festivals(ctx.today).find(x => x.inDays >= (nxt ? 1 : 0)); return { kind: 'festival', name: f.name, inDays: f.inDays }; }
  if (asks) { const f = festivals(ctx.today).find(x => x.name.toLowerCase().split(/[\s-]+/).some(w => w.length > 3 && ws.includes(w))); if (f && /\b(kab|when|din|days?)\b|कब/.test(j)) return { kind: 'festival', name: f.name, inDays: f.inDays }; }
  if (/\b(kaise|kese|how (do|to|can)|tarika)\b|कैसे|तरीका/i.test(raw) && !nums.length) { for (const [re, a, c] of HELP) if (re.test(j)) return say(a, c); }
  const m = !supplier && maths(r, raw, { goods, catalogue: ctx.catalogue, person }); if (m) return m;
  if (item && !nums.length) {
    if (/\b(margin|munafa|profit|kamai|kitna bachta|fayda)\b|मार्जिन|मुनाफा|फायदा/.test(j)) return { kind: 'margin', item: item.id };
    if (/\b(khareed|kharid|kharida|kharidi|cost price|purchase|supplier rate|kitne mein (aat|aay|mil)\w*|laya|laye|bought)\b|खरीद|कितने में (आ|मिल)/.test(j)) return { kind: 'margin', item: item.id };
    if (/\b(rate|rates|price|daam|dam|bhav|bhaav|mrp|cost|kitne (ka|ki|ke|mein|me)|kimat|keemat|how much (is|does|for|are))\b|दाम|भाव|रेट|कीमत|क़ीमत|कितने (का|की|के|में)/.test(j)) return { kind: 'price', item: item.id };
    if (/\b(bik[aeiy]*|sold|bechi|becha)\b|बिक[ाीे]|बिकी/.test(j) && asks) return { kind: 'itemsold', item: item.id };
    if (/\b(kaun|kon|kis|kisse|kahan se|who|supplier|which supplier)\b.*\b(deta|dete|laata|lata|supply|supplies|supplier|aata|aati|from)\b|कौन.*देता|किससे/.test(j)) return { kind: 'whosupplies', item: item.id };
  }
  if (item && !nums.length && asks && STOCKW.test(j) && !person && !supplier) return { kind: 'stock', item: item.id };
  if (!nums.length && !item && !person && /^(aaj|kal|today|yesterday|आज|कल)( ki| ka| की|'?s)? (total )?(bikri|sales?|dhanda|बिक्री|धंधा)( .{0,8})?$/.test(j)) return { kind: 'sales', day: /^(kal|yest|कल)/.test(j) ? 'yesterday' : 'today' };
  if (asks && !nums.length && !person && !supplier && /\b(bill|bijli|light|kiraya|rent|petrol|transport)\b.*\b(diya|gaya|laga|paid|kitna)\b|(बिल|किराया).*(दिया|कितना)/.test(j)) return { kind: 'expenses' };
  if (person && asks) {
    if (/\b(kab|when|last|aakhri|akhri|pichl\w*)\b|कब|आखिरी|पिछल/.test(j)) return { kind: 'personlast', who: person };
    if (/\b(bharosa|trust|safe|dena chahiye|de du|de doon|du kya|doon kya|should i give|can i give|dun)\b|भरोसा|देना चाहिए|दे दूँ|दूं/.test(j)) return { kind: 'trust', who: person };
    if (/\bkya (kya )?(liya|kharida|le gaya)|what did .*(take|buy)|क्या.*(लिया|खरीदा)/.test(j)) return { kind: 'personlast', who: person };
  }
  if (asks || /\b(hafta|hafte|week|month|mahina|mahine)\b.*\b(bikri|sale|sales)\b/.test(j)) {
    const span = /\b(hafte|hafta|week|weekly|7 din|saat din)\b|हफ्ते|हफ़्ते|सप्ताह/.test(j) ? 7 : /\b(mahine|mahina|month|monthly|30 din)\b|महीने|महीना/.test(j) ? 30 : 0;
    if (span && !person && !supplier && !item && /\b(bikri|sales?|sells?|sold|bika|kama\w*|dhanda|business)\b|बिक्री|बिका|कमा|धंधा/.test(j)) return { kind: 'span', days: span };
    if (/\b(kitne|how many)\b.*\b(customers?|grahak|log|entry|entries|bill|bills)\b|कितने (ग्राहक|लोग|बिल)/.test(j) && !nums.length) return { kind: 'counts' };
    if (/\b(upi|gpay|phonepe|paytm|online|cash)\b.*\b(kitn\w*|how much)\b|\b(kitn\w*|how much)\b.*\b(upi|gpay|phonepe|paytm|online)\b|यूपीआई.*कितन/.test(j) && !person && !nums.length && !/gall/.test(j)) return { kind: 'sales', day: 'today' };
    if (/\baaj\b.*\b(udhaa?r)\b.*\b(diya|gaya|kitna)|udhaar given today|आज.*उधार.*(दिया|गया|कितना)/.test(j) && !person && !nums.length) return { kind: 'todaycredit' };
    if (!item && /\b(sabse|most|highest|best|top)\b|सबसे/.test(j)) { if (/meh[ae]?ng|costl|expensive|महंग|महँग/.test(j)) return { kind: 'rank', by: 'dear' }; if (/sast|cheap|सस्त/.test(j)) return { kind: 'rank', by: 'cheap' }; if (/munafa|margin|profit|kama|मुनाफा|मार्जिन|कमा/.test(j) && !/din|day|दिन/.test(j)) return { kind: 'rank', by: 'margin' }; if (/bik|sell|sold|बिक/.test(j) && !/din|day|दिन/.test(j)) return { kind: 'rank', by: 'sold' }; if (/din|day|दिन/.test(j) && /bik|sale|kama|बिक|कमा/.test(j)) return { kind: 'rank', by: 'day' }; }
    // a price sum for something the shop does not list
    if (!item && nums.some(n => n.t === 'qty') && COST.test(j) && !person && !supplier) return { kind: 'norate' };
  }
  return null;
}
