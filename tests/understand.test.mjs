import test from 'node:test';
import assert from 'node:assert/strict';
import { understand } from '../web/js/understand.js';
import { CATALOGUE, CUSTOMERS } from '../web/js/shop.js';

const ctx = { catalogue: CATALOGUE, customers: CUSTOMERS.map(c => c.name), outstanding: n => ({ 'Meena Patil': 450, 'Ravi Kumar': 2400, 'Iqbal Shaikh': 2100 }[n] ?? null) };
const one = (t, c = ctx) => { const r = understand(t, c); return { r, p: r.people[0] }; };

// [sentence, who, bill, paid, change (+ = udhaar added, − = udhaar reduced)]
const CASES = [
  ['mene 100 liya aur sirf 50 diya', '__speaker', 100, 50, 50],
  ['maine 100 ka saman liya lekin sirf 50 diye', '__speaker', 100, 50, 50],
  ['Ramesh ne 100 ka saman liya aur 50 diye', 'Ramesh', 100, 50, 50],
  ['Ravi ne 500 ka liya, 200 diye, baaki kal dega', 'Ravi Kumar', 500, 200, 300],
  ['Meena ne 300 ka saman liya aur aadhe paise diye', 'Meena Patil', 300, 150, 150],
  ['Iqbal ne 400 ka liya aur poore paise de diye', 'Iqbal Shaikh', 400, 400, 0],
  ['Ravi ne 250 ka liya aur kuch nahi diya', 'Ravi Kumar', 250, 0, 250],
  ['Joseph ne 600 ka saman liya aur 100 kam diye', "Joseph D'Souza", 600, 500, 100],
  ['Lakshmi ne 300 ka liya aur 200 zyada diye pichle udhaar ke liye', 'Lakshmi Iyer', 300, 500, -200],
  ['Ravi ne 1000 me se 600 diye', 'Ravi Kumar', 1000, 600, 400],
  ['Meena ne pichla saara udhaar chuka diya', 'Meena Patil', 0, 450, -450],
  ['Iqbal ne pichle udhaar ka aadha diya', 'Iqbal Shaikh', 0, 1050, -1050],
  ['Anita ne 2 kilo cheeni 46 rupaye kilo li, udhaar', 'Anita', 92, 0, 92],
  ['Anita 3 packet maggi 14 ka ek, 50 diye', 'Anita', 42, 50, -8],
  ['Ravi ne 500 ka saman liya, 100 ka wapas kiya, 300 diye', 'Ravi Kumar', 400, 300, 100],
  ['Meena ne 700 ka liya, 50 discount, 600 diye', 'Meena Patil', 650, 600, 50],
  ['रमेश ने 400 का सामान लिया और सिर्फ 150 दिए', 'रमेश', 400, 150, 250],
  ['मैंने दो सौ का सामान लिया और पचास दिए', '__speaker', 200, 50, 150],
  ['सुनीता ने साढ़े तीन सौ उधार लिए', 'सुनीता', 350, 0, 350],
  ['मीना ताईने ५०० चे सामान घेतले आणि ३०० दिले', 'मीना', 500, 300, 200],
  ['maine Ramesh ko 300 ka saman diya, usne 100 diye', 'Ramesh', 300, 100, 200],
  ['maine Ravi se 500 liye', 'Ravi Kumar', 0, 500, -500],
  ['Joseph took groceries worth 800 and paid only 300', "Joseph D'Souza", 800, 300, 500],
  ['Iqbal bhai pachpan rupaye udhaar', 'Iqbal Shaikh', 55, 0, 55],
  ['Ravi ne 300 ka liya nakad', 'Ravi Kumar', 300, 300, 0],
];
for (const [t, who, bill, paid, change] of CASES) test(`understands: ${t}`, () => {
  const { p } = one(t);
  assert.ok(p, 'no person found');
  assert.equal(p.who, who, 'who'); assert.equal(p.bill, bill, 'bill'); assert.equal(p.paid, paid, 'paid'); assert.equal(p.change, change, 'change');
});

test('two customers in one sentence', () => {
  const r = understand('Ravi ne 200 diye aur Meena ne 300 ka saman liya', ctx);
  const ravi = r.people.find(p => p.who === 'Ravi Kumar'), meena = r.people.find(p => p.who === 'Meena Patil');
  assert.equal(ravi.change, -200); assert.equal(meena.change, 300);
});
test('first person asks whose khata', () => { assert.ok(understand('mene 100 liya aur 50 diya', ctx).questions.some(q => q.q === 'customer')); });
test('never guesses a missing amount', () => { const r = understand('Ravi ne saman liya', ctx); assert.ok(r.questions.length); assert.equal(r.people.length, 0); });
test('old udhaar unknown -> asks', () => { const r = understand('Suresh ne pichla saara udhaar chuka diya', { ...ctx, outstanding: () => null }); assert.ok(r.questions.some(q => q.q === 'old')); });

const MORE = [
  ['Ravi aaya, 2 kilo atta aur 1 litre tel liya, 200 diye', 'Ravi Kumar', 261, 200, 61],
  ['Meena ka 450 baaki tha, aaj 200 diye aur 100 ka saman liya', 'Meena Patil', 100, 200, -100],
  ['kal Suresh ne 500 ka liya tha, aaj 300 de gaya', 'Suresh', 500, 300, 200],
  ['Iqbal ne 1200 ka saaman liya, 1000 UPI se diye, baaki 200 udhaar', 'Iqbal Shaikh', 1200, 1000, 200],
  ['Ramesh ne 150 ka doodh liya aur 50 ka bread, sab udhaar', 'Ramesh', 200, 0, 200],
  ['Lakshmi ne apna pura hisaab chukta kar diya', 'Lakshmi Iyer', 0, 1150, -1150],
  ['joseph 300 ka saman le gaya, paise baad mein dega', "Joseph D'Souza", 300, 0, 300],
  ['Ravi ne 500 ka liya. Usne 300 diye. Phir 50 ka aur liya', 'Ravi Kumar', 550, 300, 250],
];
const ctx2 = { ...ctx, outstanding: n => ({ 'Meena Patil': 450, 'Ravi Kumar': 2400, 'Iqbal Shaikh': 2100, 'Lakshmi Iyer': 1150 }[n] ?? null) };
for (const [t, who, bill, paid, change] of MORE) test(`real talk: ${t}`, () => {
  const r = understand(t, ctx2), p = r.people[0];
  assert.equal(p.who, who); assert.equal(p.bill, bill, 'bill'); assert.equal(p.paid, paid, 'paid'); assert.equal(p.change, change, 'change');
  assert.ok(!r.questions.length, 'no questions: ' + JSON.stringify(r.questions));
});
test('a wrong remainder is questioned, not saved silently', () => {
  const r = understand('Iqbal ne 1200 ka saaman liya, 1000 diye, baaki 300 udhaar', ctx2); assert.ok(r.questions.some(q => q.q === 'check'));
});
