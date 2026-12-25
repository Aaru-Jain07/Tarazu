import test from 'node:test';
import assert from 'node:assert/strict';
import { gstSplit, gstBill, gstPeriod, parseOrder, parseBankSms, parseScreenshotText, checkPayment, gallaClose, spokenAmount, supplierOrders, parseSupplierBill } from '../web/js/dukaan.js';
import { CATALOGUE, CUSTOMERS, DAY, INBOX, USED_REFS, ORDERS_IN, SAMPLE_BILL, SUPPLIERS, SHOP, MONTHS, GST_SETUP, REF } from '../web/js/shop.js';

const names = CUSTOMERS.map(c => c.name);
const ctx = { catalogue: CATALOGUE, customers: names };

test('GST: split an MRP into taxable value and tax', () => {
  assert.deepEqual(gstSplit(105, 5), { taxable: 100, tax: 5, cgst: 2.5, sgst: 2.5 });
  assert.deepEqual(gstSplit(28, 0), { taxable: 28, tax: 0, cgst: 0, sgst: 0 });
  const b = gstBill([{ name: 'Sugar', amount: 92, gst: 5 }, { name: 'Milk', amount: 56, gst: 0 }, { name: 'Thums Up', amount: 90, gst: 40 }], 'regular');
  assert.equal(b.total, 238); assert.equal(b.rates.length, 3); assert.equal(b.doc, 'Tax invoice');
  assert.ok(Math.abs(b.taxInside - (92 - 92 / 1.05 + 90 - 90 / 1.4)) < .02);
  assert.match(gstBill([], 'composition').header, /not eligible to collect tax/);
});

const DEC = MONTHS.map((m, i) => ({ ...m, label: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i] })); // the same sales, pinned to a December
test('GST: composition = 1% of taxable sales, CMP-08 by the 18th after the quarter, GSTR-4 by 30 June', () => {
  const g = gstPeriod({ months: DEC, mix: GST_SETUP.mix, scheme: 'composition', today: '2026-12-23' });
  const taxable = Math.round(344000 * .79) + Math.round(344000 * .04);
  assert.ok(Math.abs(g.monthTax - Math.round(taxable * .01)) <= 1);
  assert.equal(g.quarter.rows.map(r => r.label).join(), 'Oct,Nov,Dec');
  assert.deepEqual(g.due.map(d => d.date), ['18 Jan 2027', '30 Jun 2027']);
  assert.equal(g.quarter.name, 'Q3 FY 2026-27');
  assert.equal(g.compOK, true);
  const r = gstPeriod({ months: DEC, mix: GST_SETUP.mix, scheme: 'regular', today: '2026-12-23' });
  assert.ok(r.outputTax > r.itc && r.payable === r.outputTax - r.itc);
  assert.deepEqual(r.due.map(d => d.date), ['11 Jan 2027', '20 Jan 2027']);
});

test('orders: the four sample WhatsApp orders', () => {
  const [m, j, iq, l] = ORDERS_IN.map(o => parseOrder(o.text, { ...ctx, from: o.from }));
  assert.deepEqual(m.lines.map(x => [x.id, x.packs]), [['sugar', 2], ['oil', 1], ['milk', 2]]); assert.equal(m.mode, 'khata'); assert.equal(m.delivery, true); assert.equal(m.total, 92 + 155 + 56);
  assert.deepEqual(j.lines.map(x => [x.id, x.packs]), [['atta', 1], ['butter', 3], ['biscuit', 2]]); assert.equal(j.mode, 'upi');
  assert.deepEqual(iq.lines.map(x => [x.id, x.packs]), [['dal', 1], ['soap', 2], ['tea', 1]]); assert.equal(iq.mode, 'cash');
  assert.deepEqual(l.lines.map(x => [x.id, x.packs]), [['atta', 2], ['jaggery', 1], ['colddrink', 2]]); assert.equal(l.mode, 'khata');
  assert.equal(l.questions.length, 0);
});
test('orders: grams, unknown items, missing customer and stock', () => {
  const o = parseOrder('500 gram butter aur 1 kilo kaju, cash', { ...ctx, shelf: id => id === 'butter' ? 3 : 99 });
  assert.deepEqual(o.lines.map(x => [x.id, x.packs]), [['butter', 5]]);
  assert.ok(o.questions.some(q => q.q === 'item' && /kaju/.test(q.text)));
  assert.ok(o.questions.some(q => q.q === 'customer'));
  assert.ok(o.questions.some(q => q.q === 'stock'));
  const h = parseOrder('रवि के लिए दो किलो चीनी और एक तेल, खाते में', ctx);
  assert.deepEqual(h.lines.map(x => [x.id, x.packs]), [['sugar', 2], ['oil', 1]]); assert.equal(h.mode, 'khata');
});

test('payments: bank SMS reading', () => {
  const s = parseBankSms(INBOX[0]);
  assert.deepEqual([s.kind, s.amount, s.ref, s.name, s.vpa], ['credit', 500, REF.meena, 'MEENA PATIL', 'meena.p@okaxis']);
  const rq = parseBankSms(INBOX[3]); assert.equal(rq.kind, 'request'); assert.equal(rq.amount, 1200); assert.equal(rq.name, 'IQBAL SHAIKH');
});
test('payments: real, edited, old, fake, pending, PIN trick, collect request', () => {
  assert.equal(checkPayment({ amount: 640, ref: REF.joseph }, INBOX, USED_REFS).status, 'verified');
  const ed = checkPayment({ amount: 1500, ref: REF.ravi }, INBOX, USED_REFS); assert.equal(ed.status, 'amount'); assert.match(ed.title, /₹150/);
  assert.equal(checkPayment({ amount: 800, ref: REF.old }, INBOX, USED_REFS).status, 'reused');
  assert.equal(checkPayment({ amount: 950, ref: REF.fake }, INBOX, USED_REFS).status, 'missing');
  assert.equal(checkPayment({ amount: 640, ref: REF.joseph, status: 'pending' }, INBOX, USED_REFS).status, 'pending');
  assert.equal(checkPayment({ amount: 2000, pinTrap: true }, INBOX, USED_REFS).status, 'pin-trap');
  assert.equal(checkPayment({ amount: 1200 }, INBOX, USED_REFS).status, 'request');
  assert.equal(checkPayment({ amount: 150, name: 'Ravi', at: INBOX[1].at }, INBOX, USED_REFS).status, 'likely');
  const sc = parseScreenshotText('Payment Successful\n₹ 1,500\nPaid to LAXMI KIRANA\nUPI transaction ID ' + REF.ravi);
  assert.deepEqual([sc.amount, sc.ref, sc.status], [1500, REF.ravi, 'success']);
  assert.equal(parseScreenshotText('To receive ₹2000 enter your UPI PIN').pinTrap, true);
});

test('galla closing: expected cash, a ₹200 gap traced to a sale', () => {
  const g = gallaClose({ opening: DAY.opening, events: DAY.events });
  assert.equal(g.expected, 2000 + 5850 - 3360); assert.equal(g.upi, 520 + 1340 + 500 + 280 + 960 + 150);
  assert.equal(spokenAmount('galle mein chaar hazaar do sau nabbe hai'), 4290);
  assert.equal(spokenAmount('galla 4,290'), 4290);
  const c = gallaClose({ opening: DAY.opening, events: DAY.events, counted: 4290 });
  assert.equal(c.diff, -200); assert.ok(c.hints.some(h => h.text.includes(DAY.events.find(e => e.h === '15:40').t)));
  assert.equal(gallaClose({ opening: DAY.opening, events: DAY.events, counted: 4490 }).hints[0].tone, 'ok');
  assert.ok(gallaClose({ opening: DAY.opening, events: DAY.events, counted: 4590 }).hints.some(h => /porter/.test(h.text)));
});

test('supplier orders are grouped by supplier, in their language', () => {
  const o = supplierOrders({ atta: 2, sugar: 1, butter: 3, oil: 0 }, SUPPLIERS, CATALOGUE, SHOP);
  assert.deepEqual(o.map(x => x.supplier.id), ['ganesh', 'dairy']);
  assert.match(o[0].text, /Ganesh bhai.*\n1\. Aashirvaad Atta 5 kg – 2 peti/);
  assert.match(o[1].text, /Namaskar/);
});

test('supplier bill: lines, HSN skipped, total checked, margin', () => {
  const b = parseSupplierBill(SAMPLE_BILL, CATALOGUE);
  assert.equal(b.supplier, 'SHREE GANESH TRADERS'); assert.equal(b.billNo, 'SGT/2412'); assert.equal(b.date, SHOP.today.split('-').reverse().join('/')); assert.equal(b.gstin, '27AAAAA0000A1Z5');
  assert.deepEqual(b.lines.map(l => [l.id, l.qty, l.amount]), [['atta', 8, 1904], ['sugar', 20, 820], ['dal', 10, 1520], ['maida', 10, 420], ['salt', 12, 288], ['jaggery', 5, 320]]);
  assert.equal(b.total, 5272); assert.equal(b.totalOk, true); assert.ok(b.lines.every(l => l.check));
  assert.equal(b.margin.find(m => m.id === 'atta').marginPct, 10);
  const bad = parseSupplierBill(SAMPLE_BILL.replace('5272.00', '5372.00'), CATALOGUE); assert.equal(bad.totalOk, false);
  const ocr = parseSupplierBill('Fortune Oil 1L 2 case 1,680.00\nKaju 250g 2 380.00', CATALOGUE);
  assert.equal(ocr.lines[0].units, 24); assert.equal(ocr.unmatched.length, 1);
});

test('a scanned bill with a stray gap in an amount is still read right', () => { const b = parseSupplierBill(SAMPLE_BILL.replace('288.00', '288 . 00'), CATALOGUE); assert.deepEqual(b.lines.find(l => l.id === 'salt').amount, 288); assert.equal(b.total, 5272); });
