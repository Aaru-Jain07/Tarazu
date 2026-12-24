// The sample shop. Every name, number and entry here is made up to show how Tarazu works, and the site says so.
import { seeded } from './engine.js';
import { todayIST, addDays, soFar, upiRef } from './clock.js';

export const SHOP = { name: 'Laxmi Kirana', area: 'Vile Parle East, Mumbai', owner: 'Suresh Gupta', get today() { return todayIST(); } };
const T0 = SHOP.today, ago = n => addDays(T0, -n), dmy = (d, s, y = 4) => [d.slice(8), d.slice(5, 7), d.slice(4 - y, 4)].join(s), sms = dmy(T0, '-', 2);
// the sample UPI refs, stamped with today's date the way real ones are
export const REF = { meena: upiRef(T0, '12409983'), ravi: upiRef(T0, '15520187'), joseph: upiRef(T0, '16671204'), iqbal: upiRef(T0, '17003311'), fake: upiRef(T0, '99990001'), pending: upiRef(T0, '18804410'), old: upiRef(ago(1), '02118764') };

// price = MRP the customer pays (GST already inside it). gst = rate after the GST 2.0 slabs of 22 Sep 2025; hsn = tariff heading.
// shelf = units on the shelf for items the Stock tab doesn't forecast.
export const CATALOGUE = [
  { id: 'sugar', name: 'Sugar 1 kg', price: 46, size: 1, unit: 'kg', pack: 25, tag: 'sugar', gst: 5, hsn: '1701', aliases: ['cheeni', 'chini', 'sugar', 'shakkar', 'शक्कर', 'चीनी', 'साखर'] },
  { id: 'atta', name: 'Aashirvaad Atta 5 kg', price: 265, size: 5, unit: 'kg', pack: 4, tag: 'atta', gst: 5, hsn: '1101', aliases: ['atta', 'aata', 'aashirvaad', 'आटा', 'कणिक'] },
  { id: 'oil', name: 'Fortune Oil 1 L', price: 155, size: 1, unit: 'L', pack: 12, tag: 'oil', gst: 5, hsn: '1512', aliases: ['tel', 'oil', 'fortune', 'तेल'] },
  { id: 'maida', name: 'Maida 1 kg', price: 48, size: 1, unit: 'kg', pack: 20, tag: 'maida', gst: 5, hsn: '1101', aliases: ['maida', 'मैदा'] },
  { id: 'butter', name: 'Amul Butter 100 g', price: 58, size: 100, unit: 'g', pack: 30, tag: 'butter', gst: 5, hsn: '0405', aliases: ['butter', 'makhan', 'मक्खन', 'बटर'] },
  { id: 'dal', name: 'Toor Dal 1 kg', price: 168, size: 1, unit: 'kg', pack: 10, tag: 'dal', gst: 5, hsn: '0713', shelf: 12, aliases: ['dal', 'daal', 'toor', 'tur', 'दाल', 'तूर'] },
  { id: 'milk', name: 'Amul Taaza 500 ml', price: 28, size: .5, unit: 'L', pack: 24, tag: 'milk', gst: 0, hsn: '0401', shelf: 30, aliases: ['doodh', 'dudh', 'milk', 'taaza', 'दूध'] },
  { id: 'jaggery', name: 'Jaggery (loose) 1 kg', price: 72, size: 1, unit: 'kg', pack: 10, tag: 'jaggery', gst: 0, hsn: '1701', aliases: ['gud', 'gur', 'jaggery', 'गुड़', 'गुड', 'गूळ'] },
  { id: 'salt', name: 'Tata Salt 1 kg', price: 28, size: 1, unit: 'kg', pack: 20, tag: 'salt', gst: 0, hsn: '2501', shelf: 20, aliases: ['namak', 'salt', 'नमक', 'मीठ'] },
  { id: 'biscuit', name: 'Parle-G 250 g', price: 25, size: 1, unit: 'pc', pack: 48, tag: 'biscuit', gst: 5, hsn: '1905', shelf: 48, aliases: ['parle-g', 'parle', 'parleg', 'biscuit', 'biscuits', 'biskut', 'बिस्कुट'] },
  { id: 'soap', name: 'Lux Soap 100 g', price: 38, size: 1, unit: 'pc', pack: 24, tag: 'soap', gst: 5, hsn: '3401', shelf: 24, aliases: ['sabun', 'saabun', 'soap', 'lux', 'साबुन'] },
  { id: 'tea', name: 'Tata Tea Premium 250 g', price: 145, size: 1, unit: 'pc', pack: 12, tag: 'tea', gst: 5, hsn: '0902', shelf: 10, aliases: ['chaipatti', 'chai-patti', 'patti', 'tea', 'chai', 'चायपत्ती', 'चाय', 'चहा'] },
  { id: 'colddrink', name: 'Thums Up 750 ml', price: 45, size: 1, unit: 'pc', pack: 24, tag: 'colddrink', gst: 40, hsn: '2202', shelf: 18, aliases: ['thumsup', 'thums', 'colddrink', 'cold-drink', 'coke', 'कोल्डड्रिंक'] },
];

// 56 days of daily sales per item: weekday rhythm + noise (seeded), oldest first
function history(base, seed, weekend = 1.25) {
  const r = seeded(seed), out = [], t0 = Date.parse(T0);
  for (let i = 55; i >= 0; i--) { const d = new Date(t0 - i * 864e5).getUTCDay(); const w = d === 0 || d === 6 ? weekend : d === 1 ? .85 : 1; out.push(Math.max(0, Math.round(base * w * (0.7 + r() * 0.6)))); }
  return out;
}
export const STOCK = [
  { id: 'sugar', onShelf: 22, daysToSupplier: 2, cycle: 7, sales: history(9, 11) },
  { id: 'atta', onShelf: 9, daysToSupplier: 2, cycle: 7, sales: history(3.2, 12) },
  { id: 'oil', onShelf: 14, daysToSupplier: 3, cycle: 7, sales: history(4.1, 13) },
  { id: 'maida', onShelf: 18, daysToSupplier: 2, cycle: 7, sales: history(3.5, 14) },
  { id: 'butter', onShelf: 20, daysToSupplier: 1, cycle: 3, sales: history(6.5, 15, 1.4) },
  { id: 'jaggery', onShelf: 6, daysToSupplier: 2, cycle: 7, sales: history(1.6, 16) },
];

// customers: udhaar history (day = days ago), promises to pay, months as customer, usual monthly spend
export const CUSTOMERS = [
  { id: 'meena', name: 'Meena Patil', phone: '9198XXXXX121', lang: 'mr', monthsAsCustomer: 38, monthlySpend: 6200,
    history: [{ type: 'credit', amount: 840, day: 52 }, { type: 'payment', amount: 840, day: 46 }, { type: 'credit', amount: 1200, day: 33 }, { type: 'payment', amount: 1200, day: 27 }, { type: 'credit', amount: 950, day: 12 }, { type: 'payment', amount: 500, day: 6 }],
    promises: [{ dueDay: 47, keptDay: 46 }, { dueDay: 26, keptDay: 27 }, { dueDay: 4, keptDay: null }], lastReminderDaysAgo: null, remindersThisWeek: 0 },
  { id: 'iqbal', name: 'Iqbal Shaikh', phone: '9198XXXXX348', lang: 'ur', monthsAsCustomer: 14, monthlySpend: 4800,
    history: [{ type: 'credit', amount: 1500, day: 50 }, { type: 'credit', amount: 900, day: 38 }, { type: 'payment', amount: 1000, day: 30 }, { type: 'credit', amount: 1300, day: 18 }, { type: 'payment', amount: 600, day: 9 }],
    promises: [{ dueDay: 40, keptDay: 30 }, { dueDay: 20, keptDay: null }, { dueDay: 10, keptDay: 9 }], lastReminderDaysAgo: 5, remindersThisWeek: 1 },
  { id: 'joseph', name: "Joseph D'Souza", phone: '9198XXXXX907', lang: 'en', monthsAsCustomer: 60, monthlySpend: 7500,
    history: [{ type: 'credit', amount: 2100, day: 40 }, { type: 'payment', amount: 2100, day: 35 }, { type: 'credit', amount: 1800, day: 15 }, { type: 'payment', amount: 1800, day: 11 }],
    promises: [{ dueDay: 35, keptDay: 35 }, { dueDay: 12, keptDay: 11 }], lastReminderDaysAgo: null, remindersThisWeek: 0 },
  { id: 'ravi', name: 'Ravi Kumar', phone: '9198XXXXX553', lang: 'hi', monthsAsCustomer: 5, monthlySpend: 3600,
    history: [{ type: 'credit', amount: 1100, day: 44 }, { type: 'credit', amount: 950, day: 29 }, { type: 'payment', amount: 400, day: 20 }, { type: 'payment', amount: 500, day: 14 }, { type: 'credit', amount: 1250, day: 10 }],
    promises: [{ dueDay: 30, keptDay: null }, { dueDay: 15, keptDay: 14 }, { dueDay: 5, keptDay: null }], lastReminderDaysAgo: 2, remindersThisWeek: 2 },
  { id: 'lakshmi', name: 'Lakshmi Iyer', phone: '9198XXXXX276', lang: 'ta', monthsAsCustomer: 22, monthlySpend: 5400,
    history: [{ type: 'credit', amount: 700, day: 36 }, { type: 'payment', amount: 700, day: 22 }, { type: 'credit', amount: 1150, day: 14 }],
    promises: [{ dueDay: 20, keptDay: 22 }, { dueDay: 2, keptDay: null }], lastReminderDaysAgo: null, remindersThisWeek: 0 },
];

// last 9 months of shop sales (₹) for the passbook; the last one is the current month at its usual pace
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS = [312000, 298000, 305000, 289000, 318000, 326000, 371000, 352000, 344000].map((sales, i) => ({ label: MON[(+T0.slice(5, 7) - 1 - 8 + i + 12) % 12], sales }));
// the same for GST, where the current month only counts the days that have happened
export const MONTHS_SO_FAR = MONTHS.map((m, i) => i < 8 ? m : { ...m, sales: Math.round(m.sales * +T0.slice(8) / new Date(+T0.slice(0, 4), +T0.slice(5, 7), 0).getDate()) });

// the whole shop's udhaar over the last 90 days (all customers, not just the five shown)
export const SHOP_UDHAAR_90D = { given: 106900, collected: 92400 };

// the khata so far (feeds the hash chain); the demo appends spoken entries to it
export const LEDGER = [
  { date: ago(2), customer: 'Joseph D\'Souza', type: 'payment', amount: 1800, note: 'UPI' },
  { date: ago(2), customer: 'Meena Patil', type: 'credit', amount: 950, note: 'monthly ration' },
  { date: ago(1), customer: 'Ravi Kumar', type: 'credit', amount: 1250, note: 'atta, dal, oil' },
  { date: ago(1), customer: 'Iqbal Shaikh', type: 'payment', amount: 600, note: 'cash' },
  { date: ago(0), customer: 'Meena Patil', type: 'payment', amount: 500, note: 'UPI' },
];

// who the shop buys from (sample): each item comes from one supplier
export const SUPPLIERS = [
  { id: 'ganesh', name: 'Shree Ganesh Traders', contact: 'Ganesh bhai', phone: '', lang: 'hi', items: ['atta', 'maida', 'sugar', 'jaggery', 'dal', 'salt', 'tea'] },
  { id: 'dairy', name: 'Parle Dairy Agency', contact: 'Rahul ji', phone: '', lang: 'mr', items: ['butter', 'milk'] },
  { id: 'oildepot', name: 'Patel Oil Depot', contact: 'Patel saab', phone: '', lang: 'hi', items: ['oil'] },
  { id: 'fmcg', name: 'Mahalaxmi FMCG Distributors', contact: 'Sunil ji', phone: '', lang: 'en', items: ['biscuit', 'soap', 'colddrink'] },
];

// GST set-up of the sample shop. Its GSTIN is a dummy. Share of sales by GST rate is a sample mix.
export const GST_SETUP = { scheme: 'composition', gstin: '27AAAAA0000A1Z5', state: 'Maharashtra', mix: { 0: .17, 5: .79, 40: .04 } };

// today's galla (cash drawer) so far: the demo adds orders, payments and spoken entries to it
export const DAY = {
  opening: 2000,
  events: [
    { t: soFar('08:40'), h: '08:40', kind: 'sale', mode: 'cash', amount: 340, note: 'counter sale' }, { t: soFar('09:15'), h: '09:15', kind: 'sale', mode: 'upi', amount: 520, note: 'counter sale' },
    { t: soFar('09:50'), h: '09:50', kind: 'sale', mode: 'cash', amount: 125, note: 'counter sale' }, { t: soFar('10:30'), h: '10:30', kind: 'sale', mode: 'cash', amount: 860, note: 'counter sale' },
    { t: soFar('11:05'), h: '11:05', kind: 'supplier', mode: 'cash', amount: 3200, note: 'Shree Ganesh Traders, part payment' }, { t: soFar('11:20'), h: '11:20', kind: 'sale', mode: 'upi', amount: 1340, note: 'counter sale' },
    { t: soFar('11:45'), h: '11:45', kind: 'sale', mode: 'cash', amount: 220, note: 'counter sale' }, { t: soFar('12:10'), h: '12:10', kind: 'payment', mode: 'upi', amount: 500, note: 'Meena Patil, udhaar' },
    { t: soFar('12:30'), h: '12:30', kind: 'sale', mode: 'cash', amount: 95, note: 'counter sale' }, { t: soFar('13:15'), h: '13:15', kind: 'expense', mode: 'cash', amount: 100, note: 'porter (hamaal)' },
    { t: soFar('13:40'), h: '13:40', kind: 'sale', mode: 'cash', amount: 1450, note: 'counter sale' }, { t: soFar('14:20'), h: '14:20', kind: 'sale', mode: 'upi', amount: 280, note: 'counter sale' },
    { t: soFar('15:40'), h: '15:40', kind: 'sale', mode: 'cash', amount: 200, note: 'counter sale' }, { t: soFar('16:05'), h: '16:05', kind: 'sale', mode: 'cash', amount: 610, note: 'counter sale' },
    { t: soFar('16:30'), h: '16:30', kind: 'expense', mode: 'cash', amount: 60, note: 'chai' }, { t: soFar('17:10'), h: '17:10', kind: 'sale', mode: 'upi', amount: 960, note: 'counter sale' },
    { t: soFar('17:35'), h: '17:35', kind: 'sale', mode: 'cash', amount: 75, note: 'counter sale' }, { t: soFar('18:20'), h: '18:20', kind: 'sale', mode: 'cash', amount: 1180, note: 'counter sale' },
    { t: soFar('19:05'), h: '19:05', kind: 'sale', mode: 'upi', amount: 150, note: 'counter sale' }, { t: soFar('19:40'), h: '19:40', kind: 'sale', mode: 'cash', amount: 430, note: 'counter sale' },
    { t: soFar('20:10'), h: '20:10', kind: 'sale', mode: 'cash', amount: 265, note: 'counter sale' },
  ],
};

// payment messages on the shop phone today (samples, in the formats banks send)
export const INBOX = [
  { at: soFar('12:09'), from: 'AX-HDFCBK', text: `Rs.500.00 credited to a/c XX4417 on ${sms} by UPI Ref No ${REF.meena} from MEENA PATIL (meena.p@okaxis).` },
  { at: soFar('15:52'), from: 'VM-HDFCBK', text: `Rs.150.00 credited to a/c XX4417 on ${sms} by UPI Ref No ${REF.ravi} from RAVI KUMAR (ravik@ybl).` },
  { at: soFar('16:48'), from: 'AD-HDFCBK', text: `Rs.640.00 credited to a/c XX4417 on ${sms} by UPI Ref No ${REF.joseph} from JOSEPH DSOUZA (josephd@oksbi).` },
  { at: soFar('17:02'), from: 'JD-PAYTMB', text: `IQBAL SHAIKH has requested money of Rs.1,200.00 from you on UPI. Approve only if you want to PAY. Ref ${REF.iqbal}` },
];
// UPI refs already used on an earlier entry (an old screenshot shown again points to one of these)
export const USED_REFS = [REF.old];

// orders that came in on WhatsApp this morning (samples)
export const ORDERS_IN = [
  { from: 'Meena Patil', at: soFar('08:12'), text: 'Bhaiya 2 kilo cheeni, 1 tel aur 2 packet doodh bhej do, khate mein likh lena' },
  { from: "Joseph D'Souza", at: soFar('08:30'), text: 'Hi, need 1 Aashirvaad atta 5kg, 3 butter and 2 Parle-G. Will pay on UPI' },
  { from: 'Iqbal Shaikh', at: soFar('08:47'), voice: true, text: 'ek kilo toor dal, do sabun, aur ek chai patti, cash dunga' },
  { from: 'Lakshmi Iyer', at: soFar('09:03'), text: '10 kilo atta, 1 kg gud and 2 thums up please. Khata' },
];

// a sample wholesale bill (what a photo of it would read as)
export const SAMPLE_BILL = `SHREE GANESH TRADERS
Wholesale Grocery, Andheri East
GSTIN 27AAAAA0000A1Z5 (sample)
Bill No: SGT/2412   Date: ${dmy(T0, '/')}
Item                  HSN   Qty   Rate     Amount
Aashirvaad Atta 5kg   1101   8    238.00   1904.00
Sugar 1kg             1701   20    41.00    820.00
Toor Dal 1kg          0713   10   152.00   1520.00
Maida 1kg             1101   10    42.00    420.00
Tata Salt 1kg         2501   12    24.00    288.00
Gud (Jaggery) 1kg     1701    5    64.00    320.00
Total                                      5272.00`;
