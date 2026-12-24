// Munim ji: the shop's robot munim. Answers only from the engine's numbers; if a question isn't about the shop, he says so.
import { todayIST } from './clock.js';
import { t, lang, SPEECH, onLang } from './i18n.js';
import { bharosa, forecastRange, orderAdvice, parseEntry } from './engine.js';
import { CATALOGUE, STOCK } from './shop.js';
import { state } from './demo.js';
import { unlock, SFX } from './audio.js';

const $ = s => document.querySelector(s);
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const H = () => lang() === 'hi' || lang() === 'mr';

const intents = [
  { k: 'udhaar', test: /udhaar|udhar|baaki|owe|pending|उधार|बाकी|ادھار|বাকি|கடன்|అప్పు|ઉધાર/i, run() {
    const r = state().customers.map(c => ({ c, b: bharosa(c) })).filter(x => x.b.outstanding > 0).sort((a, b) => b.b.outstanding - a.b.outstanding);
    const top = r[0], total = r.reduce((s, x) => s + x.b.outstanding, 0);
    return H() ? `कुल ${inr(total)} उधार बाकी है, ${r.length} ग्राहकों पर। सबसे ज़्यादा ${top.c.name} पर ${inr(top.b.outstanding)} (भरोसा ${top.b.score})। ${top.b.band === 'careful' ? 'इन्हें और उधार देने से पहले सोचिए।' : ''}`
      : `${inr(total)} is pending across ${r.length} customers. The most is ${top.c.name}: ${inr(top.b.outstanding)} (Bharosa ${top.b.score}, ${top.b.band}). ${top.b.band === 'careful' ? 'Think before giving more udhaar here.' : ''}`; } },
  { k: 'stock', test: /stock|order|mangw|restock|maal|स्टॉक|मँगव|मंगव|माल|اسٹاک|স্টক|சரக்கு|స్టాక్|સ્ટોક/i, run() {
    const rows = STOCK.map(s => { const c = CATALOGUE.find(x => x.id === s.id), r = forecastRange({ sales: s.sales, horizon: s.daysToSupplier + s.cycle, tag: c.tag }), a = orderAdvice({ range: r, onShelf: s.onShelf, packSize: c.pack, chosenPacks: 0 }); return { c, r, a }; }).filter(x => x.a.plan > 0).sort((a, b) => b.a.plan - a.a.plan);
    const list = rows.slice(0, 4).map(x => `${x.c.name} × ${x.a.plan}${x.r.festival ? ` (${x.r.festival.name})` : ''}`).join(', ');
    return H() ? `इस बार मँगवाइए: ${list}। हर एक की पूरी रेंज स्टॉक टैब में है।` : `This time, order: ${list}. Each one's full range is in the Stock tab.`; } },
  { k: 'today', test: /aaj|today|hisaab|summary|आज|हिसाब|آج|আজ|இன்று|ఈరోజు|આજે/i, run() {
    const s = state(), today = s.ledger.filter(e => e.date === todayIST()), given = today.filter(e => e.type === 'credit').reduce((a, e) => a + e.amount, 0), got = today.filter(e => e.type === 'payment').reduce((a, e) => a + e.amount, 0);
    return H() ? `आज ${today.length} एंट्री: ${inr(got)} जमा हुए, ${inr(given)} उधार गया। खाता पूरा सही है।` : `Today: ${today.length} entries, ${inr(got)} received, ${inr(given)} given on udhaar. The khata checks out.`; } },
  { k: 'score', test: /score|bharosa|भरोसा|trust/i, run(q) {
    const c = state().customers.find(c => q.toLowerCase().includes(c.name.split(' ')[0].toLowerCase()));
    if (!c) return H() ? 'किसका भरोसा स्कोर? नाम बताइए, जैसे "Meena ka score".' : 'Whose score? Say a name, like "Meena\'s score".';
    const b = bharosa(c); return `${c.name}: ${b.score} (${b.band}). ${b.reasons.slice(0, 2).map(r => r.text).join('; ')}.`; } },
];

export function initMunim({ toast }) {
  const chat = $('#chat'), body = $('#chatB');
  const say = (txt, who = 'bot') => { const d = document.createElement('div'); d.className = 'm ' + who; d.textContent = txt; body.appendChild(d); body.scrollTop = body.scrollHeight; };
  const speak = txt => { if (!('speechSynthesis' in window) || !voiceOn) return; const u = new SpeechSynthesisUtterance(txt); u.lang = SPEECH[lang()] || 'en-IN'; speechSynthesis.cancel(); speechSynthesis.speak(u); };
  let voiceOn = false, greeted = false;
  const chips = () => { $('#chatQ').innerHTML = [['udhaar', H() ? 'किसका उधार बाकी है?' : 'Whose udhaar is pending?'], ['stock', H() ? 'आज क्या मँगवाना है?' : 'What should I restock?'], ['today', H() ? 'आज का हिसाब' : "Today's hisaab"]].map(([k, l]) => `<button class="ex" data-q="${l}">${l}</button>`).join(''); };
  const answer = q => {
    const hit = intents.find(i => i.test.test(q));
    let a;
    if (hit) a = hit.run(q);
    else { const e = parseEntry(q, CATALOGUE); a = e.amount !== null && e.customer ? (H() ? `यह खाते की एंट्री लगती है: ${e.customer}, ${inr(e.amount)} ${e.type === 'credit' ? 'उधार' : 'जमा'}। ऊपर "बोलो खाता" में सहेजिए।` : `That sounds like a khata entry: ${e.customer}, ${inr(e.amount)} ${e.type}. Save it in "Bolo khata" above.`)
      : (H() ? 'मैं सिर्फ़ इस दुकान के हिसाब की बात करता हूँ: उधार, स्टॉक, आज का हिसाब, या किसी का भरोसा स्कोर।' : 'I only talk about this shop: udhaar, stock, today\'s hisaab, or someone\'s Bharosa score.'); }
    setTimeout(() => { say(a); speak(a); SFX.tick(); }, 280);
  };
  const open = () => { chat.classList.add('on'); $('#munimBubble').classList.remove('on'); unlock(); voiceOn = true; if (!greeted) { greeted = true; say(t('munim_hi')); chips(); } $('#chatIn').focus(); };
  $('#robot').onclick = () => chat.classList.contains('on') ? chat.classList.remove('on') : open();
  $('#chatX').onclick = () => chat.classList.remove('on');
  $('#chatQ').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) { say(b.dataset.q, 'me'); answer(b.dataset.q); } });
  $('#chatF').addEventListener('submit', e => { e.preventDefault(); const q = $('#chatIn').value.trim(); if (!q) return; $('#chatIn').value = ''; say(q, 'me'); answer(q); });
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  $('#chatMic').onclick = () => {
    if (!SR) { toast('Voice needs Chrome or Edge'); return; }
    const r = new SR(); r.lang = SPEECH[lang()] || 'hi-IN'; $('#chatMic').classList.add('rec');
    r.onresult = ev => { const q = ev.results[0][0].transcript; say(q, 'me'); answer(q); };
    r.onend = () => $('#chatMic').classList.remove('rec'); r.onerror = () => toast('Could not hear clearly'); r.start();
  };
  onLang(() => { if (greeted) chips(); });
  // the robot asks first, once the visitor has looked around
  setTimeout(() => { if (!chat.classList.contains('on')) { const b = $('#munimBubble'); b.textContent = t('munim_hi'); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 7000); } }, 14000);
}
