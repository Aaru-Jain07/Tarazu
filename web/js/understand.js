// Tarazu's sentence reader: turns a spoken khata line, in any of the main Indian languages, into events
// (who took goods, who paid, returns, discounts), then CALCULATES the khata change itself.
// It understands clauses ("aur", "lekin", "phir", "and", "आणि"…), first/third person ("maine", "usne"),
// relative amounts ("sirf 50", "aadha", "poora", "50 kam", "100 me se 50"), negation ("nahi diya"),
// rates ("46 rupaye kilo", "14 ka ek"), old balances ("pichla udhaar") and numbers in words (pachpan, saadhe teen sau).
// The rules never guess: anything unclear becomes a question. An optional AI reader can propose events,
// but verifyAI() drops any event whose number or evidence isn't in what was said, and the maths is always done here.

// ───────── numbers ─────────
const DIGITS = { '०': 0, '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9, '০': 0, '১': 1, '২': 2, '৩': 3, '৪': 4, '৫': 5, '৬': 6, '৭': 7, '৮': 8, '৯': 9,
  '૦': 0, '૧': 1, '૨': 2, '૩': 3, '૪': 4, '૫': 5, '૬': 6, '૭': 7, '૮': 8, '૯': 9, '੦': 0, '੧': 1, '੨': 2, '੩': 3, '੪': 4, '੫': 5, '੬': 6, '੭': 7, '੮': 8, '੯': 9,
  '௦': 0, '௧': 1, '௨': 2, '௩': 3, '௪': 4, '௫': 5, '௬': 6, '௭': 7, '௮': 8, '௯': 9, '౦': 0, '౧': 1, '౨': 2, '౩': 3, '౪': 4, '౫': 5, '౬': 6, '౭': 7, '౮': 8, '౯': 9,
  '೦': 0, '೧': 1, '೨': 2, '೩': 3, '೪': 4, '೫': 5, '೬': 6, '೭': 7, '೮': 8, '೯': 9, '୦': 0, '୧': 1, '୨': 2, '୩': 3, '୪': 4, '୫': 5, '୬': 6, '୭': 7, '୮': 8, '୯': 9,
  '൦': 0, '൧': 1, '൨': 2, '൩': 3, '൪': 4, '൫': 5, '൬': 6, '൭': 7, '൮': 8, '൯': 9, '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9 };
export const normDigits = s => s.replace(/[०-९০-৯૦-૯੦-੯௦-௯౦-౯೦-೯୦-୯൦-൯۰-۹]/g, d => DIGITS[d]);

const ROMAN = 'ek do teen char paanch chhah saat aath nau das gyarah barah terah chaudah pandrah solah satrah atharah unnis bees ikkis baais teis chaubis pachchis chhabbis sattais atthais untis tees ikattis battis taintis chautis paintis chhattis saintis adtis untalis chalis iktalis bayalis taintalis chavalis paintalis chhiyalis saintalis adtalis unchas pachas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath saath iksath basath tirsath chaunsath painsath chhiyasath sadsath adsath unhattar sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar satattar athattar unasi assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi sattasi athasi nawasi nabbe ikyanve banve tiranve chauranve pachanve chhiyanve sattanve atthanve ninyanve'.split(' ');
const DEVA = 'एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्यासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानबे बानबे तिरानबे चौरानबे पचानबे छियानबे सत्तानबे अट्ठानबे निन्यानबे'.split(' ');
const UNITS = {};
ROMAN.forEach((w, i) => UNITS[w] = i + 1); DEVA.forEach((w, i) => UNITS[w] = i + 1);
Object.assign(UNITS, { tin: 3, chaar: 4, panch: 5, che: 6, chhe: 6, chha: 6, sat: 7, ath: 8, nav: 9, gyara: 11, bara: 12, pandra: 15, sola: 16, unnees: 19, pachees: 25, pacchis: 25, chaalis: 40, pachaas: 50, pachpan: 55, sath: 60, assee: 80,
  'पांच': 5, 'छः': 6, 'दोन': 2, 'पाच': 5, 'सहा': 6, 'नऊ': 9, 'वीस': 20, 'तीस': 30, 'चाळीस': 40, 'पन्नास': 50, 'साठ': 60, 'सत्तर': 70, 'ऐंशी': 80, 'नव्वद': 90,
  'এক': 1, 'দুই': 2, 'তিন': 3, 'চার': 4, 'পাঁচ': 5, 'ছয়': 6, 'দশ': 10, 'বিশ': 20, 'তিরিশ': 30, 'চল্লিশ': 40, 'পঞ্চাশ': 50, 'ষাট': 60, 'সত্তর': 70, 'আশি': 80, 'নব্বই': 90,
  'એક': 1, 'બે': 2, 'ત્રણ': 3, 'ચાર': 4, 'પાંચ': 5, 'દસ': 10, 'વીસ': 20, 'ત્રીસ': 30, 'ચાલીસ': 40, 'પચાસ': 50, 'સાઠ': 60, 'સિત્તેર': 70, 'એંસી': 80, 'નેવું': 90,
  'ஒன்று': 1, 'இரண்டு': 2, 'மூன்று': 3, 'நான்கு': 4, 'ஐந்து': 5, 'பத்து': 10, 'இருபது': 20, 'ஐம்பது': 50, 'ఒకటి': 1, 'రెండు': 2, 'మూడు': 3, 'ఐదు': 5, 'పది': 10, 'ఇరవై': 20, 'యాభై': 50,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  dedh: 1.5, 'डेढ़': 1.5, 'डेढ': 1.5, dhai: 2.5, dhaai: 2.5, 'ढाई': 2.5, sava: 1.25, 'सवा': 1.25, aadha: .5, adha: .5, 'आधा': .5 });
const MULT = { sau: 100, so: 100, saw: 100, 'सौ': 100, 'शंभर': 100, 'শো': 100, hundred: 100, 'நூறு': 100, 'వంద': 100,
  hazaar: 1000, hazar: 1000, hajar: 1000, 'हज़ार': 1000, 'हजार': 1000, 'হাজার': 1000, 'હજાર': 1000, 'ஆயிரம்': 1000, 'వెయ్యి': 1000, thousand: 1000, k: 1000,
  lakh: 100000, lac: 100000, 'लाख': 100000, 'লাখ': 100000, 'લાખ': 100000 };
const SAADHE = new Set(['saadhe', 'sadhe', 'sade', 'साढ़े', 'साढे', 'साडे']), PAUNE = new Set(['paune', 'pone', 'पौने']);
// Read a run of tokens as one amount: "teen sau pachas" = 350, "saadhe teen sau" = 350, "dedh hazaar" = 1500, "2 hazaar 300" = 2300
export function readNumber(tokens, i) {
  let total = 0, cur = null, used = 0, adj = 0;
  for (let k = i; k < tokens.length; k++) {
    const w = tokens[k].toLowerCase();
    if (k === i && (SAADHE.has(w) || PAUNE.has(w))) { adj = SAADHE.has(w) ? .5 : -.25; continue; }
    const n = /^\d+(\.\d+)?$/.test(w) ? parseFloat(w) : UNITS[w];
    if (n !== undefined && !(w === 'do' && /^(diya|diye|de|dena)$/.test(tokens[k + 1] || '') )) { cur = (cur ?? 0) + n + (adj && cur === null ? adj : 0); adj = 0; used = k - i + 1; continue; }
    if (MULT[w] !== undefined && (cur !== null || k === i)) { total += (cur ?? 1) * MULT[w]; cur = null; used = k - i + 1; continue; }
    break;
  }
  if (!used) return null;
  return { value: Math.round((total + (cur ?? 0)) * 100) / 100, used };
}

// ───────── words (lower-case; Roman Hinglish + native scripts) ─────────
const S = a => new Set(a);
const TAKE = S(['liya', 'liye', 'li', 'lia', 'lie', 'le', 'lena', 'kharida', 'kharide', 'kharidi', 'khareeda', 'khareede', 'mangaya', 'mangwaya', 'uthaya', 'leliya', 'took', 'take', 'taken', 'bought', 'buy', 'purchased',
  'लिया', 'लिए', 'ली', 'ले', 'खरीदा', 'खरीदे', 'खरीदी', 'मंगाया', 'मँगाया', 'उठाया', 'घेतले', 'घेतला', 'घेतली', 'ghetla', 'ghetle', 'लीधु', 'લીધું', 'લીધા', 'લીધી', 'lidhu', 'lidha', 'নিল', 'নিয়েছে', 'নিলো', 'nilo', 'kinlo', 'কিনল', 'வாங்கினார்', 'வாங்கினேன்', 'vaangi', 'తీసుకున్నారు', 'ತೆಗೆದುಕೊಂಡರು', 'ਲਿਆ', 'ਲਏ', 'لیا', 'لیے']);
const PAY = S(['diya', 'diye', 'di', 'dia', 'die', 'de', 'diyа', 'chukaya', 'chukaye', 'chukayi', 'chukta', 'bhara', 'bhare', 'bhari', 'jama', 'lautaye', 'lautaya', 'paid', 'pay', 'pays', 'gave', 'give', 'given', 'settled', 'cleared', 'returned',
  'दिया', 'दिए', 'दिये', 'दी', 'दे', 'चुकाया', 'चुकाए', 'चुकाई', 'भरा', 'भरे', 'जमा', 'लौटाए', 'लौटाया', 'दिले', 'दिला', 'दिली', 'भरले', 'dile', 'dila', 'આપ્યા', 'આપ્યું', 'આપી', 'aapya', 'apya', 'chukavya', 'দিল', 'দিয়েছে', 'দিলো', 'dilo', 'diyeche', 'জমা', 'கொடுத்தார்', 'கொடுத்தேன்', 'செலுத்தினார்', 'koduthaar', 'ఇచ్చారు', 'ఇచ్చాను', 'చెల్లించారు', 'ಕೊಟ್ಟರು', 'ਦਿੱਤੇ', 'ਦਿੱਤਾ', 'دیا', 'دیے', 'جمع']);
const CREDIT = S(['udhaar', 'udhar', 'udhari', 'udhaari', 'baaki', 'baki', 'baakee', 'khate', 'khata', 'likh', 'likho', 'likhdo', 'likhna', 'credit', 'outstanding', 'उधार', 'उधारी', 'बाकी', 'बाक़ी', 'खाते', 'खाता', 'लिख', 'लिखो', 'लिखिए',
  'ধার', 'বাকি', 'ઉધાર', 'બાકી', 'கடன்', 'అప్పు', 'ಸಾಲ', 'ਉਧਾਰ', 'ادھار', 'باقی', 'ବାକି', 'കടം']);
const NEG = S(['nahi', 'nahin', 'nai', 'na', 'not', "didn't", 'didnt', 'never', 'nothing', 'no', 'नहीं', 'नही', 'ना', 'न', 'नको', 'नाही', 'nathi', 'નથી', 'না', 'নি', 'இல்லை', 'లేదు', 'ਨਹੀਂ', 'نہیں']);
const FULL = S(['poora', 'pura', 'poore', 'pure', 'puri', 'poori', 'saara', 'sara', 'saare', 'sare', 'full', 'all', 'entire', 'whole', 'पूरा', 'पूरे', 'पूरी', 'सारा', 'सारे', 'पूर्ण', 'सगळे', 'puro', 'પૂરા', 'পুরো', 'সব']);
const HALF = S(['aadha', 'adha', 'aadhe', 'adhe', 'aadhi', 'half', 'आधा', 'आधे', 'आधी', 'अर्धा', 'अर्धे', 'અડધા', 'অর্ধেক']);
const LESS = S(['kam', 'less', 'short', 'कम', 'ochha', 'ઓછા', 'কম']), MORE = S(['zyada', 'jyada', 'jada', 'extra', 'more', 'ज़्यादा', 'ज्यादा', 'अधिक', 'वधारे', 'বেশি']);
const OLD = S(['pichla', 'pichhla', 'pichle', 'pichhle', 'purana', 'purane', 'old', 'previous', 'last', 'पिछला', 'पिछले', 'पुराना', 'पुराने', 'जुना', 'जुने', 'juna', 'જૂનું', 'পুরনো', 'আগের']);
const BAAKI = S(['baaki', 'baki', 'baakee', 'remaining', 'rest', 'balance', 'बाकी', 'बाक़ी', 'বাকি', 'બાકી', 'باقی']), PAST = S(['tha', 'thi', 'the', 'was', 'were', 'था', 'थी', 'थे', 'होता', 'होते', 'होती', 'હતા', 'ছিল']);
const HISAAB = S(['hisaab', 'hisab', 'account', 'khata', 'हिसाब', 'खाता', 'হিসাব', 'હિસાબ']);
const RETURN = S(['wapas', 'vapas', 'wapis', 'return', 'returned', 'वापस', 'वापिस', 'परत', 'parat', 'પાછા', 'ফেরত']);
const DISCOUNT = S(['discount', 'chhoot', 'chhut', 'chut', 'off', 'छूट', 'छुट', 'सूट', 'ছাড়']);
const GOODS = S(['saman', 'samaan', 'saamaan', 'maal', 'mal', 'ration', 'rashan', 'goods', 'items', 'stuff', 'grocery', 'सामान', 'माल', 'राशन', 'किराना', 'सामान', 'माल', 'সামান', 'સામાન']);
const MONEY = S(['paise', 'paisa', 'paisey', 'rupaye', 'rupaiye', 'rupay', 'rupees', 'rupee', 'rs', 'rs.', '₹', 'cash', 'nakad', 'naqad', 'upi', 'gpay', 'phonepe', 'paytm', 'online', 'पैसे', 'पैसा', 'रुपये', 'रुपए', 'रुपया', 'रु', 'नकद', 'নগদ', 'টাকা', 'રૂપિયા', 'ரூபாய்', 'రూపాయలు', 'ರೂಪಾಯಿ', 'ਰੁਪਏ', 'روپے', 'ଟଙ୍କା', 'രൂപ']);
const CASHNOW = S(['cash', 'nakad', 'naqad', 'upi', 'gpay', 'phonepe', 'paytm', 'online', 'नकद', 'নগদ']);
const RUPEE = S(['rs', 'rs.', 'rupaye', 'rupaiye', 'rupay', 'rupees', 'rupee', 'rupya', '₹', 'रुपये', 'रुपए', 'रुपया', 'रु', 'टका', 'টাকা', 'রুপি', 'રૂપિયા', 'ரூபாய்', 'రూపాయలు', 'ರೂಪಾಯಿ', 'ਰੁਪਏ', 'روپے', 'ଟଙ୍କା', 'രൂപ']);
const FIRST = S(['maine', 'mene', 'mainne', 'mainey', 'maine', 'hamne', 'humne', 'i', 'we', "i've", 'मैंने', 'मैने', 'हमने', 'मी', 'आम्ही', 'mi', 'મેં', 'me', 'আমি', 'நான்', 'నేను']);
const THIRD = S(['usne', 'usane', 'unhone', 'unhon', 'wo', 'woh', 'vo', 'voh', 'he', 'she', 'they', 'उसने', 'उन्होंने', 'वो', 'वह', 'त्याने', 'तिने', 'त्यांनी', 'teni', 'તેણે', 'সে', 'ও', 'அவர்', 'అతను']);
const TOWARD = S(['ko', 'को', 'la', 'ला', 'ne', 'ને', 'কে', 'ku']), FROM = S(['se', 'से', 'kadun', 'कडून', 'thi', 'થી', 'theke', 'থেকে', 'from']);
const OUTOF = S(['mein', 'me', 'में', 'mai']);
const PRICEOF = S(['ka', 'ki', 'ke', 'का', 'की', 'के', 'cha', 'chi', 'che', 'चा', 'ची', 'चे', 'nu', 'ना', 'নু', 'er', 'এর', 'worth', 'of']);
const EACH = S(['ek', 'each', 'per', 'har', 'prati', 'प्रति', 'हर', 'एक', 'piece', 'pc', 'nag', 'नग']);
const QUNIT = { kilo: 'kg', kg: 'kg', kgs: 'kg', kilos: 'kg', 'किलो': 'kg', 'কেজি': 'kg', 'કિલો': 'kg', packet: 'pack', packets: 'pack', pkt: 'pack', pack: 'pack', 'पैकेट': 'pack', 'प्याकेट': 'pack', litre: 'L', liter: 'L', ltr: 'L', l: 'L', 'लीटर': 'L', 'লিটার': 'L',
  dozen: 'dozen', darjan: 'dozen', 'दर्जन': 'dozen', gram: 'g', grams: 'g', gm: 'g', 'ग्राम': 'g', bottle: 'bottle', 'बोतल': 'bottle', piece: 'pc', pieces: 'pc', nag: 'pc', 'नग': 'pc', bag: 'bag', bori: 'bag', 'बोरी': 'bag' };
const SPLIT = S(['aur', 'or', 'and', 'lekin', 'par', 'but', 'phir', 'fir', 'then', 'tatha', 'magar', 'baad', 'और', 'लेकिन', 'पर', 'परंतु', 'फिर', 'मगर', 'तथा', 'आणि', 'पण', 'नंतर', 'ani', 'pan', 'ane', 'અને', 'પણ', 'પછી', 'এবং', 'আর', 'কিন্তু', 'তারপর', 'மற்றும்', 'ஆனால்', 'మరియు', 'కానీ', 'ਅਤੇ', 'ਪਰ', 'اور', 'لیکن']);
const FILL = S(['ne', 'ko', 'se', 'hai', 'he', 'tha', 'thi', 'the', 'hain', 'kiya', 'kiye', 'kar', 'diya', 'gaya', 'gayi', 'gaye', 'raha', 'rahi', 'aaj', 'kal', 'bhai', 'ji', 'didi', 'tai', 'saab', 'sahab', 'bhaiya', 'aunty', 'uncle',
  'sirf', 'keval', 'bas', 'only', 'just', 'abhi', 'now', 'bhi', 'to', 'toh', 'ab', 'the', 'a', 'an', 'is', 'was', 'his', 'her', 'my', 'apna', 'apne', 'uska', 'uske', 'mera', 'mere', 'jo', 'ki', 'ke', 'ka', 'mein', 'me',
  'ने', 'को', 'से', 'है', 'था', 'थी', 'थे', 'हैं', 'किया', 'किए', 'कर', 'गया', 'गई', 'गए', 'आज', 'कल', 'भाई', 'जी', 'दीदी', 'ताई', 'सिर्फ', 'सिर्फ़', 'केवल', 'बस', 'अभी', 'भी', 'तो', 'अब', 'का', 'की', 'के', 'में', 'उसका', 'उसके', 'मेरा',
  'ने', 'नी', 'चे', 'ची', 'चा', 'आहे', 'होते', 'आणि', 'ने', 'છે', 'હતા', 'কাল', 'আজ', 'টা', 'টি', 'நேற்று', 'இன்று']);
const SHOPWORDS = new Set([...TAKE, ...PAY, ...CREDIT, ...NEG, ...FULL, ...HALF, ...LESS, ...MORE, ...OLD, ...RETURN, ...DISCOUNT, ...GOODS, ...MONEY, ...FIRST, ...THIRD, ...SPLIT, ...FILL, ...Object.keys(QUNIT), ...Object.keys(UNITS), ...Object.keys(MULT), ...SAADHE, ...PAUNE, ...EACH]);

// ───────── tokenise + clauses ─────────
function tokenize(text) {
  const t = normDigits(text).replace(/([\u0900-\u097F]{2,}?)(ने)(?=\s|$)/g, (m, a, b) => (SHOPWORDS.has(m) || SHOPWORDS.has(m.toLowerCase())) ? m : a + ' ' + b);
  return t.replace(/₹\s*/g, ' ₹ ').replace(/(\d)(k|kg|rs)\b/gi, '$1 $2').replace(/[,;:!?।|()"“”]/g, ' , ').replace(/\.(?!\d)/g, ' , ').split(/\s+/).filter(Boolean);
}
const low = w => w.toLowerCase();
function isNameWord(w, catalogue) {
  const l = low(w);
  if (SHOPWORDS.has(l) || l === ',' || /^\d/.test(l) || readNumber([w], 0)) return false;
  if (catalogue.some(c => c.aliases.some(a => a === l))) return false;
  return /^[\p{L}][\p{L}\p{M}'’.-]*$/u.test(w);
}

// ───────── understand: text → events → calculation ─────────
export function understand(text, ctx = {}) {
  const catalogue = ctx.catalogue || [], known = (ctx.customers || []).map(c => typeof c === 'string' ? c : c.name);
  const raw = (text || '').trim(), toks = tokenize(raw), L = toks.map(low);
  // 1) numbers with their role: quantity (before a unit), rate (… per unit / "ka ek"), money
  const nums = [];
  for (let i = 0; i < toks.length; i++) { const r = readNumber(toks, i); if (r) { if (r.value < 1 && r.used === 1 && !QUNIT[L[i + 1]] && MULT[L[i + 1]] === undefined) continue; nums.push({ at: i, end: i + r.used, value: r.value }); i += r.used - 1; } }
  const at = new Map(nums.map(n => [n.at, n]));
  // 2) split into clauses at conjunctions/commas, and after a verb when another number follows
  const clauses = []; let cur = [];
  const push = () => { if (cur.length) clauses.push(cur); cur = []; };
  for (let i = 0; i < toks.length; i++) {
    const w = L[i];
    if ((SPLIT.has(w) && !((w === 'aur' || w === 'और') && (TAKE.has(L[i + 1]) || PAY.has(L[i + 1])))) || w === ',') { push(); continue; }
    cur.push(i);
    const isVerb = (TAKE.has(w) || PAY.has(w)) && !['ke', 'के', 'ki', 'की', 'kay'].includes(L[i - 1]);
    if (isVerb && cur.some(j => at.has(j) || nums.some(n => n.at < j && n.end > j))) { let j = i + 1; while (j < toks.length && FILL.has(L[j]) && !at.has(j)) { cur.push(j); j++; } i = j - 1; const rest = toks.slice(j); if (rest.some((_, k) => at.has(j + k))) push(); }
  }
  push();
  // 3) read each clause
  const people = []; let lastWho = null, lastPurchase = 0;
  const events = [], questions = [], notes = [];
  const findCustomer = name => known.find(k => low(k).split(' ')[0] === low(name).split(' ')[0]) || name;
  for (const idx of clauses) {
    const ws = idx.map(i => L[i]), has = set => ws.some(w => set.has(w)), word = k => L[k];
    // actor
    let who = null, viaSpeaker = false, recipient = null, source = null;
    for (let k = 0; k < idx.length; k++) {
      const i = idx[k], w = L[i], next = L[i + 1];
      if (FIRST.has(w) && !(w === 'me' && (at.has(i - 1) || at.has(i + 1)))) { viaSpeaker = true; continue; }
      if (THIRD.has(w)) { who = lastWho; continue; }
      if (isNameWord(toks[i], catalogue) && (known.some(n => low(n).startsWith(w)) || /^\p{Lu}/u.test(toks[i]) || ['ne', 'ने', 'ko', 'को', 'se', 'से', 'ka', 'ki', 'ke', 'का', 'की', 'के', 'bhai', 'ji', 'जी', 'भाई', 'didi', 'tai', 'ताई', 'ने'].includes(next))) {
        const nm = toks[i].replace(/^./, c => c.toUpperCase()), full = findCustomer(nm);
        if (TOWARD.has(next) && next !== 'ne') recipient = full; else if (FROM.has(next)) source = full; else who = full;
      }
    }
    // verb (last verb word wins in a clause); credit/negation/modifiers
    let verb = null; idx.forEach(i => { const w = L[i]; if (['ke', 'के', 'ki', 'की'].includes(L[i - 1]) && (TAKE.has(w))) return; if (TAKE.has(w)) verb = 'take'; else if (PAY.has(w)) verb = 'pay'; });
    const neg = has(NEG), credit = has(CREDIT), full = has(FULL), half = has(HALF), less = has(LESS), more = has(MORE), old = has(OLD), ret = has(RETURN), disc = has(DISCOUNT), goods = has(GOODS), money = has(MONEY), cashNow = has(CASHNOW);
    // who is the customer? Shopkeeper's view: "maine Ramesh ko 100 ka saman diya" = Ramesh took; "maine Ramesh se 50 liye" = Ramesh paid
    if (viaSpeaker && recipient && verb === 'pay') { who = recipient; verb = (money && !goods) && !credit ? 'pay-out' : 'take'; }
    else if (viaSpeaker && source && verb === 'take') { who = source; verb = 'pay'; }
    else if (viaSpeaker && !who) { who = lastWho || '__speaker'; }
    if (!who) who = recipient || source || lastWho;
    if (who && who !== '__speaker') lastWho = who;
    if (who === '__speaker' && !lastWho) lastWho = '__speaker';
    // amounts in this clause
    const cn = nums.filter(n => idx.includes(n.at));
    const items = []; let rate = null, money$ = [];
    for (const n of cn) {
      const after = L[n.end], after2 = L[n.end + 1], before = L[n.at - 1];
      const unit = QUNIT[after];
      if (unit && !RUPEE.has(before)) {   // quantity, maybe with an item name and a per-unit rate later
        const nameW = toks.slice(n.end + 1, n.end + 3).filter(w => !SHOPWORDS.has(low(w)) && !readNumber([w], 0) && low(w) !== ',');
        const hit = catalogue.find(c => c.aliases.some(a => nameW.some(w => low(w).includes(a)) || toks.slice(n.end, n.end + 3).some(w => low(w) === a)));
        const per = hit ? (hit.unit === unit && hit.size ? hit.price / hit.size : (unit === 'pack' || unit === 'pc' || !hit.unit ? hit.price : null)) : null;
        items.push({ qty: n.value, unit, name: hit ? hit.name : (nameW[0] || ''), price: per, at: n.at }); continue;
      }
      // rate: "46 rupaye kilo", "46 ka kilo", "14 ka ek", "per kilo 46", "har ek 20"
      const tail = [after, after2, L[n.end + 2]].filter(Boolean);
      if ((RUPEE.has(after) && QUNIT[after2]) || (PRICEOF.has(after) && (QUNIT[after2] || EACH.has(after2))) || (EACH.has(before) && !RUPEE.has(after2)) || (QUNIT[before] && RUPEE.has(after)) || tail[0] === 'per') { rate = n.value; continue; }
      money$.push(n.value);
    }
    let amount = null, basis = '';
    if (items.length && rate !== null && items.length === 1) { amount = Math.round(items[0].qty * rate); basis = `${items[0].qty} ${items[0].unit} × ₹${rate}`; }
    // "100 me se 50 diye" / "out of 100, paid 50": the first number is what was bought
    const outOf = cn.length >= 2 && ws.some((w, k) => OUTOF.has(w) && L[idx[k] + 1] === 'se') || ws.join(' ').includes('out of');
    if (outOf && money$.length >= 2 && verb === 'pay') { events.push({ who, kind: 'take', amount: money$[0], basis: 'the bill', clause: idx.map(i => toks[i]).join(' ') }); lastPurchase = money$[0]; money$ = money$.slice(1); }
    if (amount === null && money$.length) { amount = money$.reduce((a, b) => a + b, 0); basis = money$.length > 1 ? money$.join(' + ') : 'said'; }
    const prevTake = events[events.length - 1];
    if (verb === null && money$.length && !items.length && prevTake && prevTake.kind === 'take' && prevTake.who === who && /price list/.test(prevTake.basis || '') && !has(PAY)) {
      prevTake.amount = money$.reduce((a, b) => a + b, 0); prevTake.basis = 'said (the bill)'; if (credit) prevTake.credit = true; lastPurchase = prevTake.amount; continue; }
    if (amount === null && items.length && items.every(it => it.price)) { amount = Math.round(items.reduce((s, it) => s + it.qty * it.price, 0)); basis = items.map(it => `${it.qty} ${it.unit} ${it.name} × ₹${it.price}`).join(' + ') + ' (price list)'; }
    const clauseText = idx.map(i => toks[i]).join(' ');
    // classify the clause
    const past = has(PAST), baaki = has(BAAKI);
    if (verb === null && credit && past && amount !== null) { events.push({ who, kind: 'said-old', amount, basis: 'said the old udhaar', clause: clauseText }); continue; }
    if (verb === null && baaki && amount !== null && events.some(e => e.who === who && e.kind === 'take')) { events.push({ who, kind: 'check', amount, basis: 'said the remainder', clause: clauseText }); continue; }
    if (verb === null && amount === null && (credit || full)) { const t = [...events].reverse().find(e => e.who === who && e.kind === 'take'); if (t) t.credit = true; continue; }
    if (disc && amount !== null) { events.push({ who, kind: 'discount', amount, basis, clause: clauseText }); continue; }
    if (ret && (goods || items.length || !money) && verb !== 'pay') { events.push({ who, kind: 'return', amount, basis, clause: clauseText }); if (amount === null) questions.push({ q: 'return-amount', text: 'How much were the returned goods worth?' }); continue; }
    if (verb === 'pay-out') { notes.push(`Paying money out to ${who} isn't a khata entry; skipped.`); continue; }
    if (verb === 'pay' || (verb === null && (ret && money))) {
      let pay = amount, how = basis;
      if (neg && amount === null) { pay = 0; how = 'said nothing was paid'; }
      else if (neg && amount !== null && !less) { pay = 0; how = `said ₹${amount} was not paid`; }
      else if (half && amount === null) { const o = old || !events.some(e => e.who === who && e.kind === 'take'); pay = o ? { half: 'outstanding' } : { half: 'purchase' }; how = o ? 'half the old udhaar' : 'half the bill'; }
      else if ((full || (has(HISAAB) && !events.some(e => e.who === who && e.kind === 'take'))) && amount === null) { const o = old || !events.some(e => e.who === who && e.kind === 'take'); pay = o ? { full: 'outstanding' } : { full: 'purchase' }; how = o ? 'all the old udhaar' : 'the full bill'; }
      else if (less && amount !== null) { pay = { minus: amount }; how = `₹${amount} less than the bill`; }
      else if (more && amount !== null) { pay = { plus: amount }; how = `₹${amount} more than the bill`; }
      if (pay === null) { questions.push({ q: 'pay-amount', text: 'How much was paid?' }); continue; }
      events.push({ who, kind: 'pay', amount: pay, basis: how, toOld: old, clause: clauseText });
      continue;
    }
    if (verb === 'take' || credit || goods || items.length || (verb === null && amount !== null && !money)) {
      if (neg && verb === 'take') { notes.push(`"${clauseText}": nothing taken.`); continue; }
      if (amount === null && credit && full && old) continue;   // "pichla saara udhaar" as a subject: handled by the pay clause
      if (amount === null) { questions.push({ q: 'take-amount', text: items.length ? `What did the ${items.map(i => i.name || i.unit).join(', ')} cost?` : 'How much were the goods?' }); continue; }
      if (old && credit && verb !== 'take') { events.push({ who, kind: 'note-old', amount, basis, clause: clauseText }); continue; }
      events.push({ who, kind: 'take', amount, basis, items, cashNow, credit, clause: clauseText }); lastPurchase = amount;
      continue;
    }
    if (amount !== null) { events.push({ who, kind: credit ? 'take' : 'unknown', amount, basis, clause: clauseText }); if (!credit) questions.push({ q: 'meaning', text: `Was ₹${amount} taken on udhaar or paid?` }); }
  }
  return calculate(raw, events, questions, notes, ctx);
}

// ───────── the calculator (rules and AI share it) ─────────
export function calculate(raw, events, questions, notes, ctx = {}) {
  const outstandingOf = ctx.outstanding || (() => null);
  const by = new Map();
  for (const e of events) { const k = e.who || '__unknown'; if (!by.has(k)) by.set(k, []); by.get(k).push(e); }
  const people = [];
  for (const [who, evs] of by) {
    const steps = [];
    const bought = evs.filter(e => e.kind === 'take'), returns = evs.filter(e => e.kind === 'return' && e.amount !== null), discs = evs.filter(e => e.kind === 'discount');
    let bill = bought.reduce((s, e) => s + e.amount, 0);
    bought.forEach(e => steps.push({ op: '+', label: `Took goods${e.items?.length ? ': ' + e.items.map(i => `${i.qty} ${i.unit} ${i.name}`.trim()).join(', ') : ''}`, amount: e.amount, why: e.basis }));
    returns.forEach(e => { bill -= e.amount; steps.push({ op: '−', label: 'Returned goods', amount: e.amount, why: e.basis }); });
    discs.forEach(e => { bill -= e.amount; steps.push({ op: '−', label: 'Discount', amount: e.amount, why: e.basis }); });
    const old = who === '__unknown' || who === '__speaker' ? null : outstandingOf(who);
    let paid = 0, paidToOld = 0;
    for (const e of evs.filter(e => e.kind === 'pay')) {
      let a = e.amount;
      if (typeof a === 'object') {
        if (a.minus !== undefined) a = Math.max(0, bill - a.minus);
        else if (a.plus !== undefined) a = bill + a.plus;
        else if (a.half === 'purchase') a = bill / 2;
        else if (a.full === 'purchase') a = bill;
        else if (a.half === 'outstanding' || a.full === 'outstanding') { if (old === null) { questions.push({ q: 'old', text: `How much udhaar did ${who.startsWith('__') ? 'they' : who} have before?` }); continue; } a = a.half ? old / 2 : old; }
      }
      a = Math.round(a * 100) / 100;
      if (e.toOld) paidToOld += a; else paid += a;
      steps.push({ op: 'paid', label: e.toOld ? 'Paid toward old udhaar' : 'Paid', amount: a, why: e.basis });
    }
    // cash words with no stated payment = paid in full
    if (bill > 0 && paid === 0 && !evs.some(e => e.kind === 'pay') && bought.some(e => e.cashNow && !e.credit)) { paid = bill; steps.push({ op: 'paid', label: 'Paid in cash/UPI', amount: bill, why: 'cash or UPI was mentioned' }); }
    for (const e of evs.filter(e => e.kind === 'said-old')) steps.push({ op: 'info', label: old === null ? `Said the old udhaar was ₹${e.amount}` : (old === e.amount ? `Old udhaar ₹${e.amount} matches the khata` : `Said old udhaar ₹${e.amount}, khata shows ₹${old}: check`), amount: e.amount, why: e.basis });
    const newUdhaar = Math.max(0, bill - paid), extra = Math.max(0, paid - bill);
    for (const e of evs.filter(e => e.kind === 'check')) { const ok = Math.abs(e.amount - newUdhaar) < .5; steps.push({ op: 'info', label: ok ? `Remainder ₹${e.amount} matches` : `Said remainder ₹${e.amount}, but ₹${bill} − ₹${paid} = ₹${newUdhaar}`, amount: e.amount, why: e.basis }); if (!ok) questions.push({ q: 'check', text: `You said ₹${e.amount} is left, but the bill minus the payment is ₹${newUdhaar}. Which is right?` }); }
    const change = Math.round((bill - paid - paidToOld) * 100) / 100;
    people.push({ who, bill: Math.max(0, bill), paid: paid + paidToOld, newUdhaar, extraToOld: extra + paidToOld, change, steps, before: old, after: old === null ? null : Math.max(0, old + change) });
  }
  // what to ask
  if (people.some(p => p.who === '__speaker' || p.who === '__unknown')) questions.push({ q: 'customer', text: 'Whose khata is this?' });
  if (!events.length && !questions.length) questions.push({ q: 'nothing', text: 'Tarazu could not find an amount. Say how much was taken or paid.' });
  const conf = Math.max(.2, Math.min(.98, .5 + (events.length ? .3 : -.2) - questions.length * .12 + (people.every(p => !p.who.startsWith('__')) ? .12 : -.05)));
  return { text: raw, people, events, questions: dedupe(questions), notes, confidence: Math.round(conf * 100) / 100, engine: 'rules' };
}
const dedupe = qs => qs.filter((q, i) => qs.findIndex(x => x.q === q.q) === i);

// ───────── AI events, checked before use ─────────
// An event's number must be in the sentence (as digits or words), or be qty × rate of numbers that are, or come from the price list.
export function verifyAI(text, aiEvents, ctx = {}) {
  const toks = tokenize(text), said = new Set(); const low2 = normDigits(text).toLowerCase();
  for (let i = 0; i < toks.length; i++) { const r = readNumber(toks, i); if (r) { said.add(r.value); i += r.used - 1; } }
  const prices = new Set((ctx.catalogue || []).map(c => c.price));
  const kept = [], dropped = [];
  for (const e of aiEvents || []) {
    const ev = { who: e.who || null, kind: e.kind, basis: 'AI read, numbers checked', clause: e.evidence || '' };
    const okEvidence = !e.evidence || low2.includes(normDigits(String(e.evidence)).toLowerCase().trim());
    let amt = null;
    if (typeof e.amount === 'number') amt = said.has(e.amount) ? e.amount : null;
    if (amt === null && e.qty && e.rate && said.has(e.qty) && (said.has(e.rate) || prices.has(e.rate))) amt = Math.round(e.qty * e.rate);
    if (e.relative) { if (['half', 'full'].includes(e.relative.type)) ev.amount = { [e.relative.type]: e.relative.of === 'outstanding' ? 'outstanding' : 'purchase' }; else if (['minus', 'plus'].includes(e.relative.type) && said.has(e.relative.by)) ev.amount = { [e.relative.type]: e.relative.by }; }
    else ev.amount = amt;
    if (e.kind === 'pay' && e.nothing) ev.amount = 0;
    ev.toOld = !!e.toOld;
    if (!['take', 'pay', 'return', 'discount'].includes(e.kind) || ev.amount === null || ev.amount === undefined || !okEvidence) { dropped.push(e); continue; }
    if (ev.who && ctx.customers) { const k = ctx.customers.map(c => typeof c === 'string' ? c : c.name).find(n => n.toLowerCase().split(' ')[0] === String(ev.who).toLowerCase().split(' ')[0]); if (k) ev.who = k; }
    kept.push(ev);
  }
  const r = calculate(text.trim(), kept, [], dropped.length ? [`${dropped.length} AI reading(s) dropped: a number wasn't in what was said.`] : [], ctx);
  r.engine = 'ai-checked'; r.dropped = dropped.length; return r;
}

// ───────── backwards-compatible single-entry view (used by Munim ji and older tests) ─────────
export function parseEntry(text, catalogue = []) {
  const r = understand(text, { catalogue });
  const p = r.people.find(x => !x.who.startsWith('__')) || r.people[0];
  const customer = p && !p.who.startsWith('__') ? p.who : null;
  let type = 'sale', amount = null;
  if (p) { if (p.change > 0) { type = 'credit'; amount = p.change; } else if (p.paid > 0 && p.bill === 0) { type = 'payment'; amount = p.paid; } else if (p.change < 0) { type = 'payment'; amount = -p.change; } else { type = p.bill ? 'sale' : 'credit'; amount = p.bill || null; } }
  const items = r.events.flatMap(e => e.items || []);
  return { text: r.text, type, amount, customer, items, questions: r.questions.map(q => ({ amount: 'amount', customer: 'customer' }[q.q === 'customer' ? 'customer' : 'amount'])), confidence: r.confidence, reasons: (p?.steps || []).map(s => `${s.label}: ₹${s.amount} (${s.why})`), full: r };
}
