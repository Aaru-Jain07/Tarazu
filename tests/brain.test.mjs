import test from 'node:test';
import assert from 'node:assert/strict';
import { hear } from '../web/js/brain.js';
import { CATALOGUE, CUSTOMERS, SUPPLIERS } from '../web/js/shop.js';
const ctx = { today: '2026-12-24', catalogue: CATALOGUE, suppliers: SUPPLIERS, customers: [...CUSTOMERS.map(c => c.name), 'Ravi Verma'], balance: () => 300 };
const one = { ...ctx, customers: CUSTOMERS.map(c => c.name) };
// short form of a result, so a whole day fits on one line
export const brief = r => r.type !== 'write' ? r.type + (r.q ? ':' + r.q.kind + (r.q.who ? ':' + r.q.who.split(' ')[0] : '') + (r.q.item ? ':' + r.q.item : '') : '') + (r.why ? ':' + r.why : '') + (r.back !== undefined ? ':' + r.back : '')
  : r.lines.map(l => [l.kind, l.kind === 'sale' ? `${l.who ?? '?'} ${l.bill}/${l.paid}` : l.kind === 'delivery' ? `${l.who ?? '?'} ${l.items.map(i => i.qty + i.id)} ${l.bill}/${l.paid}` : l.kind === 'suppay' ? `${l.who} ${l.amount}` : l.item ? `${l.qty ?? ''}${l.item}` : l.kind === 'expense' ? `${l.what} ${l.amount}` : l.amount ?? l.amt ?? '', l.day && l.day !== '2026-12-24' ? '@' + l.day.slice(8) : '', l.ask ? '?' + l.ask : ''].filter(Boolean).join(' ')).join(' | ');
const CASES = [
  ['Aaj galle mein 8400 hai, Ravi 250 udhaar, atta khatam, light bill 900 diya', 'count 8400 | sale Ravi Kumar 250/0 | soldout atta | expense Light bill 900'],
  ['aaj galle mein 8400 hai ravi 250 udhaar atta khatam light bill 900 diya', 'count 8400 | sale Ravi Kumar 250/0 | soldout atta | expense Light bill 900'],
  ['Ravi ne 500 ka saamaan liya, 200 diye, baaki udhaar', 'sale Ravi Kumar 500/200'],
  ['kal Ravi ko 200 udhaar diya tha', 'sale Ravi Kumar 200/0 @23'],
  ['500 mile', 'moneyin 500 ?from'],
  ['Shree Ganesh se 20 atta aaye 2500 ke, 1000 diye baaki 5 tarikh ko', 'delivery Shree Ganesh Traders 20atta 2500/1000'],
  ['20 butter aaye 1100 ke, paise abhi nahi diye', 'delivery Parle Dairy Agency 20butter 1100/0'],
  ['Shree Ganesh ko 5000 diye', 'suppay Shree Ganesh Traders 5000'],
  ['helper ko 500 advance diya', 'staff 500'], ['ghar ke liye 2000 nikale', 'home 2000'], ['6 butter kharab ho gaye', 'spoiled 6butter'],
  ['302 wale ko 120', 'sale 302 Wale 0/0 ?direction'], ['Pinky ki mummy ne 200 diye', 'sale Pinky Ki Mummy 0/200'],
  ['Ravi ka kitna baaki hai?', 'ask:balance:Ravi'], ['aaj ki bikri kitni hui', 'ask:sales'], ['kal kya mangana hai?', 'ask:restock'], ['aaj kitna kamaya?', 'ask:profit'], ['kaun kaun udhaar pe hai', 'ask:owers'], ['Shree Ganesh ko kitna dena hai?', 'ask:payable:Shree'], ['butter kitna bacha hai', 'ask:stock:butter'],
  ['usne galti se 5000 bheja, wapas maang raha hai', 'warn:mistake'], ['paise lene ke liye pin daalo bol raha hai', 'warn:pin'], ['372 hua 500 diye', 'change:128'],
  ['रवि ने 500 का सामान लिया, 200 दिए', 'sale Ravi Kumar 500/200'], ['आटा खत्म, बिजली बिल 900 दिया', 'soldout atta | expense Light bill 900'],
  ['Meena ne 300 diye', 'sale Meena Patil 0/300'], ['Ravi 250', 'sale Ravi Kumar 0/0 ?direction'], ['haan', 'yes'], ['undo', 'undo'], ['aaj ki sale 8400', 'daysale 8400'],
  ['maine 100 ka liya aur sirf 50 diya', 'sale ? 100/50 ?who'], ['500 ka saman liya, 200 diye', 'sale ? 500/200 ?who'], ['Ravi ne 500 ka saman liya aur poora paisa diya', 'sale Ravi Kumar 500/500'], ['Meena ne 300 ka liya, 100 ka wapas kiya, 50 diye', 'sale Meena Patil 200/50'],
  ['Ravi ne 500 ka liya 200 diye, maida khatam, light bill 900 diya', 'sale Ravi Kumar 500/200 | soldout maida | expense Light bill 900'],
];
for (const [say, want] of CASES) test(say, () => assert.equal(brief(hear(say, one)), want));
test('two Ravis: asks which one', () => { const r = hear('Ravi 250 udhaar', ctx); assert.equal(r.lines[0].ask, 'which'); assert.equal(r.lines[0].options.length, 2); });
test('a light bill is never put on a customer', () => { for (const s of ['Ravi 250 udhaar light bill 900 diya', 'Meena ne 300 diye aur light bill 900 diya', 'light bill 900 diya, Ravi 250 udhaar']) { const r = hear(s, one), x = r.lines.find(l => l.kind === 'sale'), e = r.lines.find(l => l.kind === 'expense'); assert.ok(e && e.amount === 900, s); assert.ok(x.paid !== 900, s); } });

test('sentences from the unseen sets stay understood', async () => { const { FRESH, FRESH2 } = await import('./fresh.mjs'); for (const [say, want] of [...FRESH, ...FRESH2]) { const got = brief(hear(say, one)); assert.ok(got === want || (want === 'remind' && got.startsWith('remind')), `${say}: ${got}`); } });
