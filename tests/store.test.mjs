import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
const { Books } = await import('../web/js/store.js');
const fresh = async () => { const b = new Books(); await b.create({ name: 'Test', area: '', items: [{ id: 'maida', name: 'Maida', price: 48, pack: 1, aliases: ['maida'], shelf0: 5 }], opening: 1000 }); return b; };
test('cash, udhaar and undo add up from the entries', async () => {
  const b = await fresh(), ids = await b.add([{ kind: 'sale', data: { who: 'Ravi', bill: 500, paid: 200, mode: 'cash' } }, { kind: 'expense', data: { what: 'Light bill', amount: 900, mode: 'cash' } }, { kind: 'soldout', data: { item: 'maida' } }]);
  let s = b.state(); assert.equal(s.people.Ravi.due, 300); assert.equal(s.day.cash, 300); assert.equal(s.shelf.maida, 0); assert.equal(s.day.sales, 500);
  await b.takeBack([ids[1]]); s = b.state(); assert.equal(s.day.cash, 1200); assert.equal(b.d.entries.length, 5); // nothing is deleted
});
test('UPI money is not counted in the drawer; a count resets it', async () => { const b = await fresh(); await b.add([{ kind: 'sale', data: { who: 'Meena', bill: 0, paid: 400, mode: 'upi' } }]); assert.equal(b.state().day.cash, 1000); await b.add([{ kind: 'count', data: { amount: 940 } }]); assert.equal(b.state().day.cash, 940); });
test('supplier bills: what is owed goes down with a payment', async () => { const b = await fresh(); await b.add([{ kind: 'delivery', data: { who: 'S', items: [{ id: 'maida', qty: 20 }], bill: 2500, paid: 1000, mode: 'cash', due: '2027-01-05' } }, { kind: 'suppay', data: { who: 'S', amount: 500, mode: 'upi' } }]); const s = b.state(); assert.equal(s.owe.S.due, 1000); assert.equal(s.owe.S.bills[0].left, 1000); assert.equal(s.shelf.maida, 25); });
test('a changed entry is found, and a changed backup is refused', async () => {
  const b = await fresh(); await b.add([{ kind: 'sale', data: { who: 'Ravi', bill: 500, paid: 0 } }, { kind: 'sale', data: { who: 'Ravi', bill: 100, paid: 0 } }]); assert.equal((await b.verify()).ok, true);
  const good = b.backup(); b.d.entries[1].data.bill = 50; assert.deepEqual(await b.verify(), { ok: false, at: 2 });
  await assert.rejects(b.restore(good.replace('"bill": 500', '"bill": 50'))); assert.equal(await b.restore(good), 3); await assert.rejects(b.restore('{"a":1}'));
});
