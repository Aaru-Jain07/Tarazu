// The shop's ear. One breath can hold a whole day: cash in the galla, two udhaars, something that ran out, a bill, the helper's advance.
// This file cuts what was said into separate events, works out what each one is, and asks when the words leave it open.
// Rules only: no model, no network. Sums about customers are done by understand.js, everything else here.
import { understand, readNumber, normDigits } from './understand.js';
import { parseOrder } from './dukaan.js';
import { askShop, QW } from './ask.js';

// ───────── words, in Roman letters and Devanagari ─────────
const W = (...s) => new Set(s.join(' ').split(' '));
const V = {
  galla: W('galla galle gulla gulle gallay cashbox drawer गल्ला गल्ले गल्ल्यात'), sale: W('sale sales bikri bikree dhanda vikri बिक्री सेल धंधा विक्री'),
  out: W('khatam khatm khtm finish finished over sampla sampli sample sampale khallas खत्म ख़त्म संपला संपली संपले'), bad: W('phat phata phate fat gir gira gire kharab toot tuta toota tute toote phoot phuta expire expired expiry sad sada sadi sade phenk phenka phenke damaged broken broke stale खराब टूट टूटे टूटी टूटा एक्सपायर फेंक फेंके सड़'),
  came: W('aaya aaye aayi aya aye ayi utra utre utri delivered delivery came arrived aala aali aale आया आये आए आई उतरा आला आली आले'), got: W('mile mila mili received recieved milale milala मिले मिला मिली मिळाले मिलाले'),
  give: W('diya diye di de dia dila dile dili gave given paid pay chukaya chukaye दिया दिये दिए दी दिला दिले चुकाया'), took: W('liya liye li le lia took taken ghetla ghetle ghetli nikala nikale nikaale withdrew लिया लिये लिए ली घेतला घेतले घेतली निकाला निकाले'),
  credit: W('udhaar udhar udhari udhaari khata khate credit baaki baki उधार उधारी खाते खाता बाकी क्रेडिट'), later: W('baad later बाद nantar नंतर'), neg: W('nahi nahin nai not nahee नहीं नही नाही didnt'),
  yday: W('kal yesterday काल कल'), parso: W('parso parson परसों परवा'), today: W('aaj today आज'), ne: W('ne ने'), ko: W('ko ला को la'), se: W('se from से कडून kadun'), q: W('kaunsa kaunsi konsa kitna kitni kitne kya kaun kon kisne kiska kiski kab kaise kaha kahan kidhar how what who which when where much many kiti kay kon कितना कितनी कितने क्या कौन किसने किसका किसकी कब कहाँ कहां किती काय कोण'),
  remind: W('yaad yad remind reminder याद आठवण athvan'), home: W('ghar home घर घरी'), staff: W('helper ladka ladke chhotu naukar staff salary tankhwah pagaar pagar advance हेल्पर नौकर एडवांस पगार तनख्वाह'),
};
const HALF = W('aadha adha aadhe adhe half आधा आधे अर्धा अर्धे');
const EXPENSE = [['Light bill', /\b(light|bijli|electric(ity)?|current)\b|बिजली|लाइट|वीज/], ['Phone and internet', /\b(phone|mobile|internet|wifi|recharge)\b|फोन|रिचार्ज/], ['Transport', /\b(petrol|diesel|auto|tempo|rickshaw|bhaada|hamaal|hamal|hamali|porter|transport)\b|पेट्रोल|टेम्पो|हमाल|रिक्शा/], ['Rent', /\b(kiraya|kiraaya|rent|bhada|bhaada)\b|किराया|भाडे|भाड़ा/], ['Water', /\b(paani|pani|water)\s*(ka|bill|tanker)|पानी (का|बिल)/], ['Chai and snacks', /\b(chai|nashta|naashta|snacks)\b|चाय|नाश्ता|चहा/], ['Cleaning', /\b(safai|jhadu|kachra|cleaning)\b|सफाई|कचरा/], ['Repairs', /\b(repair|repairing|marammat|mistri|plumber|electrician)\b|मरम्मत|मिस्त्री/], ['Bags and packing', /\b(thaili|carry ?bags?|packing|polythene)\b|थैली|पैकिंग/], ['Shop expense', /\b(kharcha|kharch|expense)\b|खर्च/]];
const TITLE = W('ji jee bhai bhaiya aunty auntie uncle didi bhabhi sir madam saab sahab seth kaka kaki mausi tai chacha chachi mummy papa wale wala wali जी भाई भैया आंटी अंकल दीदी भाभी साहब सेठ काका काकी मौसी ताई चाचा वाले वाला वाली');
const STOP = new Set([...Object.values(V).flatMap(s => [...s]), ...TITLE, ...'hafta hafte haftey week mahina mahine month हफ्ता हफ्ते हफ़्ते सप्ताह महीना महीने aur and or phir then ani आणि और फिर ka ki ke का की के cha chi che चा ची चे hai hain tha thi the हैं है था थी थे ho gaya gaye gayi हो गया गए गई mein me main में maine mene मैंने मैने mi मी hum humne हमने usne उसने wo woh vo वो sab सब poora pura पूरा aadha adha आधा ne ko se सामान saman saamaan samaan maal माल rupaye rupees rs rupaya रुपये रुपए sirf only सिर्फ फक्त phakt total टोटल bill बिल kilo kg gram litre packet pkt peti box dozen darjan piece pcs bottle किलो पैकेट पेटी दर्जन tarikh tareekh तारीख तक tak liye लिए ke wapas return वापस bhi भी do ek teen cash upi gpay phonepe online paytm कैश नकद nakad ab abhi अभी raha rahe rahi sirf likh likho likhna lena dena लिख लिखो लेना देना the a of for to on in is was i he she from with his her me my gave took goods worth bought rest hua hue hui dijiye हुआ bacha bachi bache left stock order mangana mangwana mangao mangwao kamaya kamai profit munafa fayda chahiye bhej bhejo chutta khulla chillar chota bada naya purana purane purani pehle subah shaam raat dopahar already bola boli kaha karo kar karna diye'.split(' ')]);

const lc = s => s.toLowerCase();
export const tok = s => normDigits(s).replace(/(\d),(?=\d{2,3}\b)/g, '$1').replace(/₹|\brs\.?(?=\s*\d)/gi, ' ').replace(/(\d)(kg|kgs|kilo|g|gm|ml|l|ltr|k)\b/gi, '$1 $2').replace(/[?!"“”()।|:]/g, ' ').replace(/([^\d\s])\.(?=\s|$)/g, '$1').split(/\s+/).filter(Boolean);
const has = (ws, set) => ws.some(w => set.has(w));
// spelling by sound, so "Sharma", "sharmaa" and "Sarma" meet
const DEV = { 'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ए': 'e', 'ऐ': 'e', 'ओ': 'o', 'औ': 'o', 'क': 'k', 'ख': 'k', 'ग': 'g', 'घ': 'g', 'च': 'c', 'छ': 'c', 'ज': 'j', 'झ': 'j', 'ट': 't', 'ठ': 't', 'ड': 'd', 'ढ': 'd', 'ण': 'n', 'त': 't', 'थ': 't', 'द': 'd', 'ध': 'd', 'न': 'n', 'प': 'p', 'फ': 'p', 'ब': 'b', 'भ': 'b', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'ळ': 'l', 'व': 'v', 'श': 's', 'ष': 's', 'स': 's', 'ह': 'h', 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'े': 'e', 'ै': 'e', 'ो': 'o', 'ौ': 'o', 'ं': 'n', 'ँ': 'n', 'ृ': 'r', '्': '', '़': '' };
const snd = w => [...lc(w)].map(c => DEV[c] ?? c).join('').replace(/[^a-z0-9]/g, '').replace(/sh|ss/g, 's').replace(/ph|f/g, 'p').replace(/w/g, 'v').replace(/q|ck/g, 'k').replace(/z/g, 'j').replace(/([kgcjtdpb])h/g, '$1').replace(/[aeiouy]+/g, m => m[0]).replace(/(.)\1+/g, '$1');
const bone = w => snd(w).replace(/[aeiouyh]/g, '');
const same = (a, b) => { const x = snd(a), y = snd(b); if (x === y) return true; if (/[\u0900-\u097f]/.test(a) !== /[\u0900-\u097f]/.test(b)) { const p = bone(a), q = bone(b); return p.length > 1 && p === q; } if (x.length < 4 || y.length < 4) return false; const p = bone(a), q = bone(b); return p.length > 1 && p === q && x[0] === y[0]; };

// ───────── people and goods in a list of words ─────────
function findKnown(ws, names) { // names: [{name, key}] → every name that could be meant, with where it was said
  let best = [];
  for (const n of names) { const parts = n.split(/\s+/).filter(p => !TITLE.has(lc(p))); let score = 0, at = -1, end = -1;
    ws.forEach((w, i) => { if ((STOP.has(w) && !parts.some(p => lc(p) === w)) || /^\d/.test(w)) return; const k = parts.findIndex(p => same(p, w)); if (k >= 0) { score += k === 0 ? 1.2 : 1; if (at < 0) at = i; end = i; } });
    if (score) best.push({ name: n, score, at, end }); }
  if (!best.length) return []; const top = Math.max(...best.map(b => b.score)); return best.filter(b => b.score >= top - .3);
}
function newName(ws, goods) { // a name the shop has not met: "302 wale", "Pinky ki mummy", "Sharma ji", or the word before ne / ko
  const j = ws.join(' ');
  let m = j.match(/(?:^|\s)([a-z]?-?\d{2,4}\s(?:wale|wala|wali|वाले|वाली|वाला))(?=\s|$)/); if (m) return m[1];
  m = j.match(/(?:^|\s)(\S+\s(?:ki|ke|की|के)\s(?:mummy|papa|mammi|didi|aunty|मम्मी|पापा))(?=\s|$)/); if (m) return m[1];
  for (let i = 1; i < ws.length; i++) if (TITLE.has(ws[i]) && !STOP.has(ws[i - 1]) && !/^\d/.test(ws[i - 1])) return `${ws[i - 1]} ${ws[i]}`;
  for (let i = 1; i < ws.length; i++) if ((V.ne.has(ws[i]) || V.ko.has(ws[i])) && !STOP.has(ws[i - 1]) && !/^\d/.test(ws[i - 1]) && !readNumber([ws[i - 1]], 0) && !goods([ws[i - 1]])) return i > 1 && !STOP.has(ws[i - 2]) && !/^\d/.test(ws[i - 2]) && !readNumber([ws[i - 2]], 0) && !goods([ws[i - 2]]) ? `${ws[i - 2]} ${ws[i - 1]}` : ws[i - 1];
  for (const w of ws) { const d = w.match(/^([\u0900-\u097f]{2,})(ने|ला)$/); if (d && !STOP.has(w)) return d[1]; }
  if (ws.length > 1 && /^\p{L}{3,}$/u.test(ws[0]) && !STOP.has(ws[0]) && !readNumber([ws[0]], 0) && !goods([ws[0]]) && ws.some(w => /^\d/.test(w) || readNumber([w], 0)) && (has(ws, V.credit) || has(ws, V.give) || has(ws, V.took))) return ws[0];
  return null;
}
const goodsIn = catalogue => ws => { for (const w of ws) { if (/^\d/.test(w)) continue; for (const c of catalogue) if (c.aliases.some(a => lc(a) === w || (a.length > 3 && !STOP.has(w) && same(a, w)))) return c; } return null; };
const numbers = ws => { const out = []; for (let i = 0; i < ws.length; i++) { const n = readNumber(ws, i); if (n && !(ws[i] === 'do' && (i === ws.length - 1 || /^(likh|bhej|de|kar)$/.test(ws[i - 1] || '')))) { let v = n.value, used = n.used; if (/^(k|hazaar|hazar|हजार)$/.test(ws[i + used] || '') && v < 1000 && used === 1) { v *= 1000; used++; } out.push({ v, i, end: i + used - 1 }); i += used - 1; } } return out; };
const PAYWORD = ws => ws.some(w => /^(upi|gpay|phonepe|paytm|online|qr|यूपीआई|ऑनलाइन)$/.test(w)) ? 'upi' : 'cash';

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const shift = (day, n) => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
function dueDay(ws, today) { const i = ws.findIndex(w => /^(tarikh|tareekh|तारीख|tarkhela|th|date)$/.test(w)), n = i > 0 ? +ws[i - 1] : +(ws.join(' ').match(/\b(\d{1,2})(?:st|nd|rd|th)\b/) || [])[1]; if (n >= 1 && n <= 31) { const d = new Date(today + 'T12:00:00'); if (n <= d.getDate()) d.setMonth(d.getMonth() + 1, 1); d.setDate(n); return iso(d); } if (has(ws, V.parso)) return shift(today, 2); if (has(ws, V.yday)) return shift(today, 1); if (has(ws, V.today)) return today; return null; }

// ───────── questions about the shop ─────────
function question(ws, raw, ctx) {
  const j = ws.join(' '), goods = goodsIn(ctx.catalogue), asks = /\?/.test(raw) || has(ws, V.q) || /^(batao|dikhao|show|tell)\b|\b(batao|dikhao|bata do)\b|बताओ|दिखाओ|सांग/.test(j);
  if (!asks && (numbers(ws).length || !QW.test(lc(raw)))) return null; const R = (kind, x = {}) => ({ kind, ...x });
  const money = numbers(ws).length > 0 && (has(ws, V.give) || has(ws, V.credit)) && !/\?/.test(raw) && !has(ws, V.q); if (money) return null;
  const sup = findKnown(ws, ctx.suppliers.map(s => s.name))[0], who = findKnown(ws, ctx.customers), item = goods(ws);
  if (/mangana|mangwana|mangao|order|restock|kharidna|मंगाना|मंगवाना|मागव/.test(j)) return R('restock');
  if (/galle|galla|gulle|cash (hona|kitna|should)|गल्ले|गल्ल्यात/.test(j)) return R('cash');
  if (/kama|profit|munafa|fayda|earn|कमाया|कमाई|मुनाफा|फायदा|नफा/.test(j)) return R('profit');
  if (sup || (/(supplier|distributor|wholesaler|stockist|kisko|किसको)/.test(j) && /dena|dene|owe|pay|देना|देने|द्याय/.test(j))) return R('payable', { who: sup?.name });
  if (who.length) return R('balance', { who: who[0].name, others: who.slice(1).map(w => w.name) });
  if (/\b(kaun|kon|who|kis|kisne|kiska|sabse|sab)\b|कौन|किस|कोण/.test(j) && /pais|पैस|udhaar|udhar|baaki|baki|owe|dena|उधार|बाकी/.test(j)) return R('owers');
  if (/udhaar|udhar|baaki|baki|owe|उधार|बाकी/.test(j)) return R('owers');
  if (/yaad|remind|याद|aaj kya karna|kya karna/.test(j)) return R('todo');
  if (item && (!numbers(ws).length || /bach|stock|left|बच/.test(j)) && !/bik|sold|sale/.test(j)) return R('stock', { item: item.id });
  if (/kharcha|kharch|expense|खर्च/.test(j)) return R('expenses');
  if (/sale|bikri|bika|biki|bike|sold|dhanda|बिक्री|बिका|विक्री|धंधा/.test(j)) return R(item ? 'stock' : 'sales', { item: item?.id, day: has(ws, V.yday) ? 'yesterday' : 'today' });
  if (/gst|tax|जीएसटी/.test(j)) return R('gst');
  if (/khatam|\bkam\b|low|खत्म/.test(j)) return R('low');
  return R('unknown');
}

// ───────── cutting one breath into pieces ─────────
function pieces(text) { return normDigits(text).replace(/(\d),(?=\d{2,3}(\D|$))/g, '$1').split(/[,;।\n]+|\.(?=\s|$)|\s(?:phir|then|uske baad|फिर|नंतर)\s/i).map(s => s.trim()).filter(Boolean); }
const complete = (ws, ctx) => { const n = numbers(ws).length > 0; return (n && (has(ws, V.give) || has(ws, V.took) || has(ws, V.credit) || has(ws, V.came) || has(ws, V.got) || has(ws, V.galla) || has(ws, V.sale) || has(ws, V.bad) || has(ws, V.staff) || EXPENSE.some(e => e[1].test(ws.join(' '))))) || (has(ws, V.out) && !!goodsIn(ctx.catalogue)(ws)); };
function breath(ws, ctx) { // speech has no commas: start a new piece when a finished one is followed by a new subject
  const goods = goodsIn(ctx.catalogue), out = []; let cur = [];
  for (let i = 0; i < ws.length; i++) {
    const rest = ws.slice(i), w = ws[i], joined = /^(aur|and|ani|और|आणि|or)$/.test(w), nx = joined ? ws.slice(i + 1) : rest;
    if (complete(cur, ctx) && nx.length > 1) {
      const h = nx.slice(0, 3), person = findKnown(nx.slice(0, 2), [...ctx.customers, ...ctx.suppliers.map(s => s.name)]).some(p => p.at === 0) || (TITLE.has(nx[1]) && !STOP.has(nx[0])), tail = /^(ne|ko|se|ने|को|से)$/.test(nx[1] || '') && nx.length <= 2;
      const thing = goods(nx.slice(0, 1)) && nx.slice(0, 5).some(x => V.out.has(x)) || (numbers(nx).length > 0 && EXPENSE.some(e => e[1].test(h.join(' ')) && e[1].test(nx.slice(0, 2).join(' ')))) || V.galla.has(nx[0]) || V.staff.has(nx[0]) || (V.home.has(nx[0]) && nx.length > 2);
      const own = joined && complete(nx, ctx) && newName(nx.slice(0, 3), goods);
      if ((person && !tail) || thing || own) { out.push(cur); cur = []; if (joined) continue; }
    }
    cur.push(w);
  }
  if (cur.length) out.push(cur); return out;
}

// ───────── what one piece is ─────────
const TOKEN = 'Zorawar';
function classify(ws, ctx) {
  const j = ws.join(' '), goods = goodsIn(ctx.catalogue), ns = numbers(ws), amt = ns.length ? Math.max(...ns.map(n => n.v)) : null, item = goods(ws);
  const sup = findKnown(ws, ctx.suppliers.map(s => s.name)), cust = findKnown(ws, ctx.customers), mode = PAYWORD(ws);
  const base = { ws, amt, mode, ns, item };
  if (has(ws, V.remind)) return { ...base, kind: 'remind' };
  if (has(ws, V.galla) && amt !== null && !has(ws, V.took) && !cust.length) return { ...base, kind: 'count' };
  if (has(ws, V.out) && item && !cust.length) return { ...base, kind: 'soldout' };
  if (has(ws, V.bad) && item) return { ...base, kind: 'spoiled' };
  if (has(ws, V.home) && amt !== null && !cust.length && !/bhej|deliver|भेज/.test(j)) return { ...base, kind: 'home' };
  if (sup.length && (!cust.length || sup[0].score >= cust[0].score) && (amt !== null)) return { ...base, kind: item && (has(ws, V.came) || !has(ws, V.ko)) ? 'delivery' : has(ws, V.ko) || (has(ws, V.give) && !has(ws, V.se)) ? 'suppay' : 'delivery', sup: sup[0].name };
  if (item && has(ws, V.came) && amt !== null && !cust.length) return { ...base, kind: 'delivery', sup: null };
  if (amt !== null && !cust.length) { const e = EXPENSE.find(x => x[1].test(j)); const itemOnly = item && !/bill|बिल|kharch|खर्च/.test(j) && !/^(Light|Phone|Rent|Transport|Shop|Repairs|Cleaning)/.test(e?.[0] || ''); if (e && !itemOnly && !newName(ws, goods)?.match(/ji|जी/)) return { ...base, kind: 'expense', what: e[0] }; }
  if (has(ws, V.staff) && amt !== null && !cust.length) return { ...base, kind: 'staff', who: newName(ws.filter(w => !V.staff.has(w)), goods) };
  if (has(ws, V.sale) && amt !== null) return { ...base, kind: 'daysale' };
  const nn = cust.length ? null : newName(ws, goods);
  if (!cust.length && !nn && ns.length === 2 && /\b(hua|hue|ka bill|bill|total)\b|हुआ|हुए|झाले/.test(j) && has(ws, V.give) && ns[1].v >= ns[0].v) return { ...base, kind: 'change' };
  if (cust.length || nn) return { ...base, kind: 'person', cust, nn };
  if (amt !== null && (has(ws, V.got) || has(ws, V.came)) && !item) return { ...base, kind: 'moneyin' };
  return { ...base, kind: 'loose' };
}
const cap = s => s.replace(/(^|\s)([a-z])/g, (m, a, b) => a + b.toUpperCase());
let uid = 0; const line = x => ({ id: 'l' + (++uid), ask: null, ...x });

function person(p, ctx, words, speaker) {
  const name = p.cust.length ? p.cust[0].name : null, nn = p.nn, rest = [...words];
  // the name is swapped for one fixed word, so "302 wale" is never read as ₹302
  let ws;
  if (name) { const parts = name.split(/\s+/); let put = false; ws = rest.filter((w, i) => { const hit = !/^\d/.test(w) && (parts.some(q => same(q, w)) && (!STOP.has(w) || parts.some(q => lc(q) === w)) || (TITLE.has(w) && i > 0 && parts.some(q => same(q, rest[i - 1])))); if (hit && !put) { put = true; return true; } return !hit; }); const at = ws.findIndex(w => parts.some(q => same(q, w)) && !/^\d/.test(w)); if (at >= 0) ws[at] = TOKEN; }
  else { const j = rest.join(' '), k = j.indexOf(nn); ws = (k >= 0 ? j.slice(0, k) + TOKEN + j.slice(k + nn.length) : j).replace(new RegExp(TOKEN + '(ने|ला)'), TOKEN + ' $1').split(/\s+/).filter(Boolean); }
  let t = ws.join(' ').replace(/\b(kal|parso|aaj|yesterday|today)\b|कल|परसों|आज|काल/g, ' ').replace(/\s+/g, ' ').trim();
  // "X ko 200 (udhaar) diya": the shop gave, so it goes on X's khata
  const gaveTo = new RegExp(TOKEN + '\\s+(ko|को|ला|la)\\b').test(t) || new RegExp(TOKEN + '\\s+(को|ला)').test(t), ns = numbers(tok(t));
  if (gaveTo && ns.length === 1 && has(ws, V.give)) t = `${TOKEN} ${ns[0].v} udhaar`;
  // goods without a price: "teen kilo cheeni aur ek tel Meena ke khate mein" is priced from the shop's own list
  const who0 = name || cap(nn), goods = goodsIn(ctx.catalogue), tw = tok(t), nt = numbers(tw), unit = /^(kilo|kg|g|gram|ml|l|litre|packet|pkt|peti|piece|pcs|dozen|darjan|किलो|ग्राम|पैकेट|दर्जन)$/;
  const role = nt.map(n => { let k = n.end + 1; const u = unit.test(tw[k] || ''); if (u) k++; if (/^(ka|ke|ki|का|के|की|rupaye|rs|cha|che|चा|चे)$/.test(tw[k] || '')) return 'money'; const g = goods([tw[k] || '', tw[k + 1] && !STOP.has(tw[k + 1]) && !/^\d/.test(tw[k + 1]) ? tw[k + 1] : '']); return g ? 'goods' : (u || (tw[k] && !STOP.has(tw[k]) && tw[k] !== TOKEN && tw[k] !== lc(TOKEN) && /^\p{L}{3,}/u.test(tw[k]))) ? 'other' : 'money'; });
  if (nt.length && !role.includes('money') && (has(tw, V.took) || has(tw, V.credit) || has(tw, V.give) || role.includes('goods'))) {
    const o = parseOrder(t.replace(new RegExp(TOKEN, 'gi'), ' '), { catalogue: ctx.catalogue, customers: [] }), un = nt.filter((n, i) => role[i] === 'other').map(n => tw.slice(n.i, n.end + (unit.test(tw[n.end + 1] || '') ? 3 : 2)).join(' '));
    return line({ kind: 'sale', who: who0, isNew: !name, bill: o.total, paid: 0, mode: p.mode, items: o.lines.map(l => ({ id: l.id, name: l.name, qty: l.packs, amount: l.amount })), unpriced: un, ask: p.cust.length > 1 ? 'which' : un.length ? 'price' : has(tw, V.credit) || gaveTo ? null : 'settle', options: p.cust.map(c => c.name) });
  }
  const r = understand(t, { catalogue: ctx.catalogue, customers: [TOKEN], outstanding: () => ctx.balance?.(name) ?? 0 });
  const q = r.people.find(x => x.name === TOKEN || x.who === TOKEN) || r.people[0], who = name || cap(nn);
  if (!q || (!q.bill && !q.paid)) { const n = ns[0]?.v; return n ? line({ kind: 'sale', who, isNew: !name, bill: 0, paid: 0, amt: n, ask: 'direction' }) : null; }
  // "60 ka doodh aur 50 ka biscuit liya, cash diya": every amount is the price of something taken
  const worth = nt.length > 1 && has(ws, V.took) && nt.every(n => /^(ka|ke|ki|का|के|की)$/.test(tw[n.end + 1] || '') && goods([tw[n.end + 2] || '']));
  if (worth) { q.bill = nt.reduce((s, n) => s + n.v, 0); q.paid = has(ws, V.give) && !has(ws, V.credit) ? q.bill : 0; q.steps = null; }
  if (q.bill && !q.paid && has(ws, HALF) && has(ws, V.give)) q.paid = q.bill / 2;
  const said = has(ws, V.credit) || has(ws, V.give) || has(ws, V.took) || has(ws, V.ne) || has(ws, V.got) || r.people.length > 0 && (q.bill > 0 && q.paid > 0);
  const l = line({ kind: 'sale', who, isNew: !name, bill: Math.round(q.bill), paid: Math.round(q.paid), mode: p.mode, items: (q.items || []).filter(x => x.id), steps: q.steps });
  if (!said) { l.amt = l.bill || l.paid; l.bill = l.paid = 0; l.ask = 'direction'; }
  // "liya" with nothing about payment: was it paid, or on the khata?
  else if (l.bill && !l.paid && !has(ws, V.credit) && !has(ws, V.neg) && !gaveTo && !has(ws, V.later)) l.ask = 'settle';
  if (p.cust.length > 1) { l.ask = 'which'; l.options = p.cust.map(c => c.name); l.next = l.ask === 'which' ? null : l.ask; }
  return l;
}
function delivery(p, ctx, words, today) {
  const ns = numbers(words), ids = [], goods = goodsIn(ctx.catalogue); let bill = 0, paid = null;
  const due = dueDay(words, today), dueN = +(words.join(' ').match(/(\d{1,2})\s(?:tarikh|tareekh|तारीख)/) || [])[1];
  ns.forEach(n => { const nx = words.slice(n.end + 1, n.end + 4), g = goods(nx.slice(0, 2)), next = nx[0] || ''; if (n.v === dueN && /tarikh|tareekh|तारीख/.test(next)) return;
    if (g && !/^(ka|ke|ki|का|के|की|rupaye|rs)$/.test(next)) { ids.push({ id: g.id, name: g.name, qty: n.v, per: /^(peti|box|case|bora|bori|पेटी)$/.test(next) ? g.pack : 1 }); return; }
    if (/^(ka|ke|ki|का|के|की|rupaye|rupees|bill|worth|for)$/.test(next) || /^(for|worth|bill)$/.test(words[n.i - 1] || '')) { bill = n.v; return; }
    if (nx.slice(0, 2).some(w => V.give.has(w)) || /^(paid|gave)$/.test(words[n.i - 1] || '')) { paid = n.v; return; }
    if (!bill && ids.length) bill = n.v; else if (paid === null && bill) paid = n.v; else if (!bill) bill = n.v; });
  const j = words.join(' '), none = (has(words, V.neg) && has(words, V.give)) || (paid === null && (has(words, V.credit) || has(words, V.later))), all = /(poora|pura|sab|full|पूरा).{0,8}(diya|diye|de|paid|दिया|दिए)|cash (diya|de|mein)|paid full/.test(j);
  if (none) paid = 0; if (all) paid = bill;
  const l = line({ kind: 'delivery', who: p.sup, items: ids.map(x => ({ id: x.id, name: x.name, qty: x.qty * x.per })), bill, paid, due, mode: p.mode });
  if (!l.who && ids.length) { const c = ctx.suppliers.filter(s => s.items.includes(ids[0].id)); if (c.length === 1) l.who = c[0].name; }
  if (!bill) l.ask = 'cost'; else if (paid === null) l.ask = 'settle'; return l;
}

// ───────── the whole thing ─────────
// ctx: { today, customers: [names], suppliers: [{name, items}], catalogue, balance(name) }
export function hear(text, ctx) {
  const raw = String(text).trim().replace(/\b(likh|bhej|de|kar|bata|chadha|jod) do\b/gi, '$1 dijiye').replace(/([\u0900-\u097f]{2,})(ने|ला)(?=\s|$)/g, (m, a, b) => ctx.customers.some(c => c.split(' ').some(q => same(q, a))) ? `${a} ${b}` : m), all = tok(lc(raw)), j = all.join(' '), today = ctx.today;
  if (!raw) return { type: 'empty' };
  if (/^(haan|han|ha|yes|ok|okay|theek hai|thik hai|likh do|sab likh do|save|sahi hai|ho|हाँ|हां|लिख दो|ठीक है|हो)( .{0,14})?$/.test(j) && !numbers(all).length) return { type: 'yes' };
  if (/^(nahi|nahin|no|cancel|rehne do|chhodo|mat likho|नहीं|रहने दो|नको)$/.test(j)) return { type: 'no' };
  if (/\b(undo|galat likh|galat ho gaya|wapas lo|mita do|hata do)\b|मिटा दो|गलत/.test(j) && !numbers(all).length) return { type: 'undo' };
  if (/\b(pin|otp)\b|पिन|ओटीपी/.test(j)) return { type: 'warn', why: 'pin' };
  if (/galti se|by mistake|गलती से|चुकून|chukun/.test(j) && /wapas|vapas|return|refund|back|वापस|परत/.test(j)) return { type: 'warn', why: 'mistake' };
  if (/\b(request|collect)\b.*\b(accept|approve|bheji|aayi)\b|scan karke paise|qr scan.*(milega|paise aayenge)/.test(j)) return { type: 'warn', why: 'request' };
  { const g = goodsIn(ctx.catalogue), who = findKnown(all, ctx.customers)[0]?.name || null, sup = findKnown(all, ctx.suppliers.map(s => s.name))[0]?.name || null, a = askShop(String(text).trim(), ctx, { goods: g, person: who, supplier: sup }); if (a) return { type: 'ask', q: a }; }
  const q = question(all, raw, ctx); if (q) return { type: 'ask', q };

  { const n = numbers(all); if (n.length === 2 && /\b(hua|hue|bill)\b|हुआ|हुए|झाले/.test(j) && has(all, V.give) && n[1].v >= n[0].v && !has(all, V.took) && !has(all, V.credit) && !findKnown(all, [...ctx.customers, ...ctx.suppliers.map(x => x.name)]).length && !newName(all, goodsIn(ctx.catalogue)) && !EXPENSE.some(e => e[1].test(j))) return { type: 'change', bill: n[0].v, given: n[1].v, back: n[1].v - n[0].v }; }

  // cut, then put the loose ends back with the person or delivery they belong to
  const segs = []; for (const p of pieces(lc(raw))) for (const b of breath(tok(p), ctx)) segs.push(classify(b.filter((w, i) => !(i === 0 && /^(aur|and|ani|और|आणि)$/.test(w))), ctx));
  const stories = [];
  for (const s of segs) {
    const prev = stories[stories.length - 1];
    if (s.kind === 'loose' && prev && (prev.kind === 'person' || prev.kind === 'delivery' || (prev.kind === 'loose' && prev.amt !== null))) { prev.words.push(...(prev.kind !== 'delivery' ? [','] : []), ...s.ws); continue; }
    if (s.kind === 'moneyin' && prev?.kind === 'person') { prev.words.push(',', ...s.ws); continue; }
    if (prev?.kind === 'person' && s.kind === 'person' && s.cust[0] && prev.cust[0]?.name === s.cust[0].name) { prev.words.push(',', ...s.ws); continue; }
    stories.push({ ...s, words: [...s.ws] });
  }
  const lines = [], left = [];
  for (const s of stories) {
    const w = s.words, fut = /dena hai|dene hai|karna hai|देना है/.test(w.join(' ')), day = !fut && has(w, V.parso) ? shift(today, -2) : !fut && has(w, V.yday) && s.kind !== 'remind' && s.kind !== 'delivery' ? shift(today, -1) : today, L = x => lines.push(line({ day, mode: s.mode, ...x }));
    if (s.kind === 'person') { const l = person(s, ctx, w.filter(x => x), 0); if (l) { l.day = day; lines.push(l); } else left.push(w.join(' ')); }
    else if (s.kind === 'delivery') { const l = delivery(s, ctx, w, today); l.day = today; lines.push(l); }
    else if (s.kind === 'suppay') L({ kind: 'suppay', who: s.sup, amount: s.amt });
    else if (s.kind === 'count') L({ kind: 'count', amount: s.amt });
    else if (s.kind === 'soldout') { const seen = new Set(); for (const x of w) { const g = goodsIn(ctx.catalogue)([x]); if (g && !seen.has(g.id)) { seen.add(g.id); L({ kind: 'soldout', item: g.id, name: g.name }); } } }
    else if (s.kind === 'spoiled') L({ kind: 'spoiled', item: s.item.id, name: s.item.name, qty: s.ns[0]?.v || 1 });
    else if (s.kind === 'home') L({ kind: 'home', amount: s.amt });
    else if (s.kind === 'expense') L({ kind: 'expense', what: s.what, amount: s.amt });
    else if (s.kind === 'staff') L({ kind: 'staff', who: s.who ? cap(s.who) : 'Helper', amount: s.amt });
    else if (s.kind === 'daysale') L({ kind: 'daysale', amount: s.amt });
    else if (s.kind === 'change') return { type: 'change', bill: s.ns[0].v, given: s.ns[1].v, back: s.ns[1].v - s.ns[0].v };
    else if (s.kind === 'moneyin') L({ kind: 'moneyin', amt: s.amt, ask: 'from' });
    else if (s.kind === 'remind') L({ kind: 'remind', due: dueDay(w, today) || shift(today, 1), what: raw.replace(/\b(mujhe|yaad|yad|dilana|dila|dena|do|remind|me|to|karna|kal|parso|aaj|tomorrow)\b|याद|दिलाना|मुझे|कल|आज/gi, ' ').replace(/\s+/g, ' ').trim() });
    else if (s.amt !== null || w.length > 1) { if (s.amt !== null && has(w, V.credit) || s.amt !== null && (has(w, V.took) || has(w, V.give))) { // a sale with no name: the sums are the same, only the khata is missing
      const l = person({ ...s, cust: [{ name: TOKEN }], nn: null }, ctx, [TOKEN, 'ne', ...w.filter(x => !/^(maine|mene|mainne|main|humne|मैंने|मैने|मी)$/.test(x))], 0);
      if (l) { const nx = l.ask; lines.push({ ...l, who: null, day, ask: 'who', next: nx && nx !== 'who' ? nx : null }); } else left.push(w.join(' ')); } else left.push(w.join(' ')); }
  }
  return lines.length ? { type: 'write', lines, left } : { type: 'lost', left };
}
