import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEntry, readNumber, normDigits, forecastRange, orderAdvice, bharosa, reminderAllowed, reminderText, chain, verify, passbook } from '../web/js/engine.js';
import { CATALOGUE, STOCK, CUSTOMERS, LEDGER, MONTHS } from '../web/js/shop.js';

test('numbers in words and scripts', () => {
  assert.equal(readNumber('teen sau pachas'.split(' '), 0).value, 350);
  assert.equal(readNumber('dedh hazaar'.split(' '), 0).value, 1500);
  assert.equal(readNumber('2 hazaar 300'.split(' '), 0).value, 2300);
  assert.equal(readNumber(['ढाई', 'सौ'], 0).value, 250);
  assert.equal(normDigits('₹४५०'), '₹450');
  assert.equal(normDigits('৩২০'), '320');
});

const cases = [
  ['Ramesh ne 2 kilo cheeni li 90 rupaye udhaar', { type: 'credit', amount: 90, customer: 'Ramesh' }],
  ['Meena ne 500 rupaye jama kiye', { type: 'payment', amount: 500, customer: 'Meena' }],
  ['रमेश ने ४५० रुपये उधार लिए', { type: 'credit', amount: 450, customer: 'रमेश' }],
  ['Iqbal bhai teen sau pachas udhaar', { type: 'credit', amount: 350, customer: 'Iqbal' }],
  ['Joseph paid 1800 rupees', { type: 'payment', amount: 1800, customer: 'Joseph' }],
  ['सुनीता ने दो सौ रुपये दिए', { type: 'payment', amount: 200, customer: 'सुनीता' }],
  ['Anita 1 kilo atta udhaar', { type: 'credit', customer: 'Anita' }],
];
for (const [text, want] of cases) test(`parse: ${text}`, () => {
  const r = parseEntry(text, CATALOGUE);
  for (const [k, v] of Object.entries(want)) assert.equal(r[k], v, `${k} in ${JSON.stringify(r)}`);
});
test('missing amount asks instead of guessing', () => {
  const r = parseEntry('Ramesh udhaar', []);
  assert.equal(r.amount, null); assert.ok(r.questions.includes('amount'));
});
test('amount from the price list only when every item is known', () => {
  const r = parseEntry('Anita 2 kilo cheeni udhaar', CATALOGUE);
  assert.equal(r.amount, 92); assert.equal(r.items[0].name, 'Sugar 1 kg');
});

test('forecast range is ordered and deterministic', () => {
  const s = STOCK[0], a = forecastRange({ sales: s.sales, horizon: 9, tag: 'sugar' }), b = forecastRange({ sales: s.sales, horizon: 9, tag: 'sugar' });
  assert.ok(a.p10 <= a.p50 && a.p50 <= a.p90); assert.deepEqual(a, b);
});
test('festival lifts the range', () => {
  const s = STOCK[0].sales;
  const near = forecastRange({ sales: s, horizon: 25, tag: 'sugar', today: '2026-12-23' });
  const none = forecastRange({ sales: s, horizon: 25, tag: 'nothing', today: '2026-12-23' });
  assert.ok(near.festival && near.p50 > none.p50);
});
test('order advice flags sell-out and leftover', () => {
  const range = { p10: 60, p50: 80, p90: 100 };
  assert.equal(orderAdvice({ range, onShelf: 10, packSize: 25, chosenPacks: 1 }).verdict, 'sellout');
  assert.equal(orderAdvice({ range, onShelf: 10, packSize: 25, chosenPacks: 3 }).verdict, 'ok');
  assert.equal(orderAdvice({ range, onShelf: 10, packSize: 25, chosenPacks: 5 }).verdict, 'leftover');
});

test('bharosa ranks the reliable customer above the risky one', () => {
  const joseph = bharosa(CUSTOMERS.find(c => c.id === 'joseph')), ravi = bharosa(CUSTOMERS.find(c => c.id === 'ravi'));
  assert.ok(joseph.score > ravi.score); assert.equal(joseph.band, 'trusted'); assert.equal(ravi.band, 'careful');
  assert.ok(ravi.reasons.length >= 4 && ravi.reasons.every(r => typeof r.text === 'string'));
});
test('reminders respect quiet hours and caps', () => {
  assert.equal(reminderAllowed({ now: new Date('2026-12-23T22:30:00'), lastSentDaysAgo: null, sentThisWeek: 0 }).code, 'QUIET_HOURS');
  assert.equal(reminderAllowed({ now: new Date('2026-12-23T11:00:00'), lastSentDaysAgo: 1, sentThisWeek: 1 }).code, 'TOO_SOON');
  assert.equal(reminderAllowed({ now: new Date('2026-12-23T11:00:00'), lastSentDaysAgo: null, sentThisWeek: 2 }).code, 'WEEKLY_CAP');
  assert.equal(reminderAllowed({ now: new Date('2026-12-23T11:00:00'), lastSentDaysAgo: null, sentThisWeek: 0 }).ok, true);
  assert.match(reminderText('hi', 'मीना', 450, 'लक्ष्मी किराना'), /₹450/);
});

test('hash chain catches an edited entry', async () => {
  const c = await chain(LEDGER);
  assert.deepEqual(await verify(c), { ok: true, at: null });
  const bad = c.map(e => ({ ...e })); bad[1].amount = 50;
  assert.deepEqual(await verify(bad), { ok: false, at: 2 });
});

test('passbook score is bounded and explained', () => {
  const p = passbook({ months: MONTHS, collected: 9240, given: 10690 });
  assert.ok(p.score >= 300 && p.score <= 900); assert.equal(p.reasons.length, 4); assert.ok(p.suggestedWorkingCapital > 0);
});
