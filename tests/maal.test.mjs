import test from 'node:test';
import assert from 'node:assert/strict';
import { readCount, checkDelivery, claimText, planBudget, schemeCheck, readScheme, readBudget, rankToday } from '../web/js/maal.js';
import { parseSupplierBill } from '../web/js/dukaan.js';
import { CATALOGUE, SAMPLE_BILL } from '../web/js/shop.js';
globalThis.localStorage ??= { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; }, removeItem(k) { delete this.m[k]; } };
const { Books } = await import('../web/js/store.js');
const c = t => readCount(t, CATALOGUE).counts, bill = parseSupplierBill(SAMPLE_BILL, CATALOGUE), all = { atta: 8, sugar: 20, dal: 10, maida: 10, salt: 12, jaggery: 5 };

test('a spoken count, either way round, in words, Hindi and cases', () => {
  assert.deepEqual(c('atta 8, cheeni 18, dal 10'), { atta: 8, sugar: 18, dal: 10 }); assert.deepEqual(c('8 atta 18 cheeni aur 10 dal'), { atta: 8, sugar: 18, dal: 10 });
  assert.deepEqual(c('aata aath cheeni atharah dal das'), { atta: 8, sugar: 18, dal: 10 }); assert.deepEqual(c('आटा आठ, चीनी अठारह'), { atta: 8, sugar: 18 });
  assert.deepEqual(c('2 peti atta aur 3 sabun'), { atta: 8, soap: 3 }); assert.deepEqual(c('atta 5 kilo 8 packet'), { atta: 8 }, 'the pack size is not the count');
  const r = readCount('atta 8, cheeni', CATALOGUE); assert.equal(r.counts.sugar, undefined); assert.equal(r.left.length, 1, 'no number means a question');
});
test('count against bill: missing goods, a rate rise, and what to pay', () => {
  const r = checkDelivery(bill, { ...all, sugar: 18 }, { dal: { rate: 146 }, sugar: { rate: 41 } });
  assert.equal(r.short, 82); assert.equal(r.payable, 5190); assert.equal(r.rateUp, 60); assert.equal(r.open, 0); assert.equal(r.rows.find(x => x.id === 'dal').up, 6);
  assert.equal(checkDelivery(bill, all).payable, 5272); assert.equal(checkDelivery(bill, { atta: 8 }).open, 5, 'what was not counted stays open');
  assert.equal(checkDelivery(bill, { ...all, sugar: 22 }).payable, 5272, 'extra goods never raise the bill by themselves'); assert.deepEqual(checkDelivery(bill, { ...all, soap: 2 }).notOnBill, [{ id: 'soap', got: 2 }]);
  const wrong = parseSupplierBill(SAMPLE_BILL.replace(/5272.00/, '5472.00'), CATALOGUE), w = checkDelivery(wrong, all); assert.equal(w.over, 200); assert.equal(w.payable, 5272);
});
test('the supplier message states the count and blames no one', () => { for (const l of ['ro', 'hi', 'en']) { const m = claimText(l, { supplier: 'Shree Ganesh Traders', shop: 'Laxmi Kirana', billNo: 'SGT/2412', check: checkDelivery(bill, { ...all, sugar: 18 }, { dal: { rate: 146 } }) }); assert.match(m, /18/); assert.match(m, /₹82/); assert.match(m, /₹146/); assert.doesNotMatch(m, /chor|cheat|fraud|चोर/i); } });
test('best use of a budget beats every other mix, and never overspends', () => {
  const G = [{ id: 'a', pack: 4, cost: 238, price: 265, shelf: 9, demand: 30 }, { id: 'b', pack: 12, cost: 140, price: 155, shelf: 14, demand: 42 }, { id: 'c', pack: 30, cost: 51, price: 58, shelf: 20, demand: 60 }, { id: 'd', pack: 20, cost: 42, price: 48, shelf: 60, demand: 30 }];
  for (const B of [900, 2500, 5000, 9000]) { let best = 0; for (let a = 0; a < 8; a++) for (let b = 0; b < 5; b++) for (let k = 0; k < 4; k++) { const q = [a, b, k, 0], cost = q.reduce((s, n, i) => s + n * G[i].pack * G[i].cost, 0); if (cost <= B) best = Math.max(best, q.reduce((s, n, i) => s + (Math.min(G[i].shelf + n * G[i].pack, G[i].demand) - Math.min(G[i].shelf, G[i].demand)) * (G[i].price - G[i].cost), 0)); }
    const p = planBudget(B, G); assert.ok(p.spent <= B); assert.ok(Math.abs(p.earn - best) <= 1, `${B}: ${p.earn} vs ${best}`); assert.ok(!p.lines.some(l => l.id === 'd'), 'already enough on the shelf'); }
});
test('schemes and budgets are heard', () => {
  assert.deepEqual(readScheme('maida 40 par 4 free lena chahiye?'), { buy: 40, free: 4 }); assert.equal(readScheme('Ravi ko 40 udhaar'), null); assert.equal(readBudget('5 hazaar mein kya order karun'), 5000); assert.equal(readBudget('Ravi ne 500 ka saman liya'), null);
  assert.equal(schemeCheck({ buy: 40, free: 4, perDay: 3.5, shelf: 18, cost: 42 }).verdict, 'take'); assert.equal(schemeCheck({ buy: 100, free: 10, perDay: 1.6, shelf: 6, cost: 64 }).verdict, 'skip'); assert.equal(schemeCheck({ buy: 10, free: 1, perDay: 0, shelf: 0, cost: 5 }).verdict, 'unknown');
  assert.deepEqual(rankToday([{ rupees: 9 }, { rupees: 5, urgent: true }, { rupees: 99 }]).map(x => x.rupees), [5, 99, 9]);
});
test('the books remember rates and claims, and forget them when taken back', async () => {
  const B = new Books(); await B.open('sample'); assert.equal(B.state().rates.dal.rate, 146);
  const ids = await B.add([{ kind: 'delivery', data: { who: 'Shree Ganesh Traders', items: [{ id: 'dal', name: 'Dal', qty: 10, rate: 152 }], bill: 1520, paid: 0 } }, { kind: 'claim', data: { who: 'Shree Ganesh Traders', amount: 82, what: 'Sugar × 2' } }]);
  assert.equal(B.state().rates.dal.rate, 152); assert.equal(B.state().claims.length, 1); await B.add([{ kind: 'done', data: { of: ids[1] } }]); assert.equal(B.state().claims.length, 0); await B.takeBack([ids[0]]); assert.equal(B.state().rates.dal.rate, 146);
});
