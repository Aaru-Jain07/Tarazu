// The sample shop. Every name, number and entry here is made up to show how Tarazu works, and the site says so.
import { seeded } from './engine.js';

export const SHOP = { name: 'Laxmi Kirana', area: 'Vile Parle East, Mumbai', owner: 'Suresh Gupta', today: '2026-12-23' };

export const CATALOGUE = [
  { id: 'sugar', name: 'Sugar 1 kg', price: 46, size: 1, unit: 'kg', pack: 25, tag: 'sugar', aliases: ['cheeni', 'chini', 'sugar', 'शक्कर', 'चीनी', 'साखर'] },
  { id: 'atta', name: 'Aashirvaad Atta 5 kg', price: 265, size: 5, unit: 'kg', pack: 4, tag: 'atta', aliases: ['atta', 'aata', 'आटा', 'कणिक'] },
  { id: 'oil', name: 'Fortune Oil 1 L', price: 155, size: 1, unit: 'L', pack: 12, tag: 'oil', aliases: ['tel', 'oil', 'तेल'] },
  { id: 'maida', name: 'Maida 1 kg', price: 48, size: 1, unit: 'kg', pack: 20, tag: 'maida', aliases: ['maida', 'मैदा'] },
  { id: 'butter', name: 'Amul Butter 100 g', price: 58, size: 100, unit: 'g', pack: 30, tag: 'butter', aliases: ['butter', 'makhan', 'मक्खन', 'बटर'] },
  { id: 'dal', name: 'Toor Dal 1 kg', price: 168, size: 1, unit: 'kg', pack: 10, tag: 'dal', aliases: ['dal', 'daal', 'toor', 'दाल', 'तूर'] },
  { id: 'milk', name: 'Amul Taaza 500 ml', price: 28, size: .5, unit: 'L', pack: 24, tag: 'milk', aliases: ['doodh', 'milk', 'दूध'] },
  { id: 'jaggery', name: 'Jaggery 1 kg', price: 72, size: 1, unit: 'kg', pack: 10, tag: 'jaggery', aliases: ['gud', 'gur', 'jaggery', 'गुड़', 'गूळ'] },
];

// 56 days of daily sales per item: weekday rhythm + noise (seeded), oldest first
function history(base, seed, weekend = 1.25) {
  const r = seeded(seed), out = [], t0 = new Date(SHOP.today).getTime();
  for (let i = 55; i >= 0; i--) { const d = new Date(t0 - i * 864e5).getDay(); const w = d === 0 || d === 6 ? weekend : d === 1 ? .85 : 1; out.push(Math.max(0, Math.round(base * w * (0.7 + r() * 0.6)))); }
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

// last 9 months of shop sales (₹) for the passbook
export const MONTHS = [
  { label: 'Apr', sales: 312000 }, { label: 'May', sales: 298000 }, { label: 'Jun', sales: 305000 }, { label: 'Jul', sales: 289000 },
  { label: 'Aug', sales: 318000 }, { label: 'Sep', sales: 326000 }, { label: 'Oct', sales: 371000 }, { label: 'Nov', sales: 352000 }, { label: 'Dec', sales: 344000 },
];

// the whole shop's udhaar over the last 90 days (all customers, not just the five shown)
export const SHOP_UDHAAR_90D = { given: 106900, collected: 92400 };

// the khata so far (feeds the hash chain); the demo appends spoken entries to it
export const LEDGER = [
  { date: '2026-12-21', customer: 'Joseph D\'Souza', type: 'payment', amount: 1800, note: 'UPI' },
  { date: '2026-12-21', customer: 'Meena Patil', type: 'credit', amount: 950, note: 'monthly ration' },
  { date: '2026-12-22', customer: 'Ravi Kumar', type: 'credit', amount: 1250, note: 'atta, dal, oil' },
  { date: '2026-12-22', customer: 'Iqbal Shaikh', type: 'payment', amount: 600, note: 'cash' },
  { date: '2026-12-23', customer: 'Meena Patil', type: 'payment', amount: 500, note: 'UPI' },
];
