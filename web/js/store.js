// The shop's books. Entries are only ever added: a mistake is taken back by another entry, so nothing disappears quietly.
// Everything the app shows is worked out by replaying the entries. Kept in this browser; each entry carries the fingerprint of the one before.
import { sha256 } from './engine.js';
import { SHOP, CATALOGUE, CUSTOMERS, STOCK, SUPPLIERS, DAY } from './shop.js';
import { shift } from './brain.js';

const KEY = m => `tarazu.shop.${m}`;
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const stamp = () => { const d = new Date(); return `${dayOf(d)}T${d.toTimeString().slice(0, 8)}`; };
const GENESIS = 'tarazu';
const body = e => JSON.stringify([e.id, e.at, e.day, e.kind, e.data]);

function sample(today) {
  const E = [], add = (day, t, kind, data) => E.push({ at: `${day}T${t}:00`, day, kind, data });
  const old = CUSTOMERS.flatMap(c => c.history.map(h => ({ c, h }))).sort((a, b) => b.h.day - a.h.day);
  for (const { c, h } of old) add(shift(today, -h.day), '18:00', 'sale', { who: c.name, bill: h.type === 'credit' ? h.amount : 0, paid: h.type === 'payment' ? h.amount : 0, mode: 'cash' });
  add(shift(today, -9), '11:00', 'delivery', { who: 'Mahalaxmi FMCG Distributors', items: [{ id: 'biscuit', name: 'Parle-G 250 g', qty: 48 }], bill: 960, paid: 0, due: shift(today, 1) });
  add(shift(today, -4), '12:00', 'delivery', { who: 'Shree Ganesh Traders', items: [], bill: 7400, paid: 0, due: today });
  for (let i = 7; i > 0; i--) add(shift(today, -i), '21:30', 'daysale', { amount: [6120, 5480, 5760, 6890, 7350, 5210, 5940][i - 1], upi: [2300, 2010, 2240, 2610, 2900, 1980, 2350][i - 1] });
  add(today, '07:30', 'open', { amount: DAY.opening });
  for (const e of DAY.events) if (+e.t.slice(0, 2) < 14) add(today, e.t, e.kind === 'payment' ? 'sale' : e.kind === 'supplier' ? 'suppay' : e.kind === 'sale' ? 'counter' : 'expense', e.kind === 'payment' ? { who: 'Meena Patil', bill: 0, paid: 300, mode: e.mode } : e.kind === 'supplier' ? { who: 'Shree Ganesh Traders', amount: e.amount, mode: 'cash' } : { amount: e.amount, mode: e.mode, what: e.note });
  return { mode: 'sample', shop: { name: SHOP.name, area: SHOP.area, margin: 12 }, items: CATALOGUE.map(c => ({ ...c, shelf0: STOCK.find(s => s.id === c.id)?.onShelf ?? c.shelf ?? 0 })), suppliers: SUPPLIERS.map(s => ({ ...s })), entries: E };
}

export class Books {
  constructor() { this.subs = []; }
  on(f) { this.subs.push(f); } emit() { this.subs.forEach(f => f()); }
  // mode: 'sample' for the demo shop, or the key of an owner's account
  async open(mode = 'sample') {
    this.today = dayOf(); this.key = mode; let d = null; try { d = JSON.parse(localStorage.getItem(KEY(mode))); } catch { /* a blocked or broken store starts fresh */ }
    if (mode === 'sample' && d && d.made !== this.today) d = null; // the sample shop always lives today
    if (!d && mode !== 'sample') return false;
    if (!d) { d = sample(this.today); d.made = this.today; const raw = d.entries; d.entries = []; this.d = d; for (const e of raw) await this.#push(e); this.save(); }
    this.d = d; this.emit(); return true;
  }
  async create({ name, area, items, opening, key = 'own' }) {
    this.today = dayOf(); this.key = key; this.d = { mode: 'own', made: this.today, shop: { name, area, margin: 12 }, items, suppliers: [], entries: [] };
    if (opening) await this.#push({ at: stamp(), day: this.today, kind: 'open', data: { amount: opening } }); this.save(); this.emit();
  }
  keep() { try { localStorage.setItem(KEY(this.key), JSON.stringify(this.d)); this.saved = true; } catch { this.saved = false; } }
  save() { this.keep(); this.onSave?.(); }
  // the other phone's copy: same beginning, different endings. Its entries stay as they are, ours are written after them.
  async merge(theirs, rev) {
    const mine = this.d, probe = this.d; this.d = theirs; const v = await this.verify(); if (!v.ok) { this.d = probe; return false; }
    let n = 0; while (n < mine.entries.length && n < theirs.entries.length && mine.entries[n].hash === theirs.entries[n].hash) n++;
    const extra = mine.entries.slice(n), ids = new Map(); this.d = { ...theirs, mode: 'own', rev };
    for (const k of ['items', 'suppliers']) for (const x of mine[k]) if (!this.d[k].some(y => y.id === x.id || y.name === x.name)) this.d[k].push(x);
    for (const e of extra) { const data = { ...e.data }; if (data.of && ids.has(data.of)) data.of = ids.get(data.of); const x = await this.#push({ at: e.at, day: e.day, kind: e.kind, data }); ids.set(e.id, x.id); }
    this.keep(); this.emit(); return true;
  }
  async #push(e) { const L = this.d.entries, prev = L.length ? L[L.length - 1].hash : GENESIS, x = { id: L.length + 1, at: e.at, day: e.day, kind: e.kind, data: e.data }; x.hash = await sha256(prev + body(x)); L.push(x); return x; }
  async add(list) { const out = []; for (const e of list) out.push(await this.#push({ at: stamp(), day: e.day || this.today, kind: e.kind, data: e.data })); this.save(); this.emit(); return out.map(x => x.id); }
  async takeBack(ids) { return this.add(ids.map(id => ({ kind: 'back', data: { of: id } }))); }
  async verify() { let prev = GENESIS; for (const e of this.d.entries) { if (await sha256(prev + body(e)) !== e.hash) return { ok: false, at: e.id }; prev = e.hash; } return { ok: true, n: this.d.entries.length, last: prev }; }
  item(id) { return this.d.items.find(i => i.id === id); }
  addItem(name, price) { const id = 'x' + (this.d.items.length + 1) + name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8), al = name.toLowerCase().split(/\s+/).filter(w => w.length > 2 && !/^\d/.test(w)); const it = { id, name, price, size: 1, unit: 'pc', pack: 1, tag: '', gst: 5, hsn: '', aliases: al.length ? al : [name.toLowerCase()], shelf0: 0 }; this.d.items.push(it); this.save(); return it; }
  addSupplier(name, items = []) { let s = this.d.suppliers.find(x => x.name === name); if (!s) this.d.suppliers.push(s = { id: 's' + this.d.suppliers.length, name, contact: name, lang: 'hi', items: [] }); items.forEach(i => { if (!s.items.includes(i)) s.items.push(i); }); this.save(); return s; }
  // ───────── replay ─────────
  state(day = this.today) {
    const gone = new Set(this.d.entries.filter(e => e.kind === 'back').map(e => e.data.of)), S = { people: {}, owe: {}, shelf: {}, sold: {}, days: {}, notes: [], counts: [] };
    this.d.items.forEach(i => { S.shelf[i.id] = i.shelf0 || 0; });
    const D = d => S.days[d] ??= { cash: 0, upi: 0, sales: 0, credit: 0, collected: 0, expense: 0, staff: 0, home: 0, suppliers: 0, open: 0, n: 0, daysale: null, goods: 0, money: 0 };
    for (const e of this.d.entries) {
      if (e.kind === 'back' || gone.has(e.id)) continue; const x = e.data, d = D(e.day), put = (a, m) => { d[m === 'upi' ? 'upi' : 'cash'] += a; };
      if (e.kind === 'open') { d.open = x.amount; d.cash += x.amount; }
      if (e.kind === 'counter') { d.sales += x.amount; d.n++; d.goods += x.amount; d.money += x.amount; put(x.amount, x.mode); }
      if (e.kind === 'sale') {
        d.sales += x.bill; if (x.bill) d.n++; d.goods += x.bill; d.money += x.paid; if (x.paid) put(x.paid, x.mode);
        const unpaid = x.bill - x.paid; if (unpaid > 0) d.credit += unpaid; else if (unpaid < 0) d.collected -= unpaid;
        if (x.who) { const p = S.people[x.who] ??= { name: x.who, due: 0, taken: 0, given: 0, last: e.day, log: [] }; p.due += unpaid; p.taken += x.bill; p.given += x.paid; if (e.day > p.last) p.last = e.day; p.log.push({ ...e, due: p.due }); }
        (x.items || []).forEach(i => { S.shelf[i.id] = (S.shelf[i.id] || 0) - Math.ceil(i.qty || 0); S.sold[i.id] = (S.sold[i.id] || 0) + (i.qty || 0); });
      }
      if (e.kind === 'daysale') { d.daysale = x.amount; if (e.day !== day) { d.upi += x.upi || 0; d.cash += x.amount - (x.upi || 0); } }
      if (e.kind === 'expense') { d.expense += x.amount; put(-x.amount, x.mode); }
      if (e.kind === 'staff') { d.staff += x.amount; put(-x.amount, x.mode); }
      if (e.kind === 'home') { d.home += x.amount; put(-x.amount, x.mode); }
      if (e.kind === 'suppay' || e.kind === 'delivery') { const o = S.owe[x.who] ??= { name: x.who, due: 0, bills: [] }; if (e.kind === 'delivery') { o.due += x.bill - (x.paid || 0); if (x.bill > (x.paid || 0)) o.bills.push({ day: e.day, bill: x.bill, left: x.bill - (x.paid || 0), due: x.due }); (x.items || []).forEach(i => { S.shelf[i.id] = (S.shelf[i.id] || 0) + i.qty; }); if (x.paid) { d.suppliers += x.paid; put(-x.paid, x.mode); } } else { o.due -= x.amount; d.suppliers += x.amount; put(-x.amount, x.mode); let a = x.amount; for (const b of o.bills) { const t = Math.min(a, b.left); b.left -= t; a -= t; } o.bills = o.bills.filter(b => b.left > 0); } }
      if (e.kind === 'soldout') S.shelf[x.item] = 0;
      if (e.kind === 'spoiled') S.shelf[x.item] = Math.max(0, (S.shelf[x.item] || 0) - x.qty);
      if (e.kind === 'remind') S.notes.push({ id: e.id, ...x });
      if (e.kind === 'done') S.notes = S.notes.filter(n => n.id !== x.of);
      if (e.kind === 'count') { S.counts.push({ day: e.day, ...x }); if (e.day === day) d.cash = x.amount; }
    }
    for (const id in S.shelf) S.shelf[id] = Math.max(0, S.shelf[id]);
    for (const d of Object.values(S.days)) d.total = d.daysale ?? d.sales; D(day).total ??= 0; S.day = S.days[day]; S.gone = gone; return S;
  }
  backup() { return JSON.stringify({ app: 'tarazu', v: 1, ...this.d }, null, 1); }
  async restore(text) { const d = JSON.parse(text); if (d.app !== 'tarazu' || !Array.isArray(d.entries) || !Array.isArray(d.items) || !d.shop) throw new Error('This is not a Tarazu backup file.'); const keep = this.d; this.d = d; const v = await this.verify(); if (!v.ok) { this.d = keep; throw new Error(`Entry ${v.at} in this file was changed after it was written, so it was not opened.`); } d.mode = 'own'; d.rev = keep?.rev; delete d.app; this.save(); this.emit(); return d.entries.length; }
  csv() { const q = v => `"${String(v ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`, S = this.state(); return [['no', 'date', 'type', 'name', 'goods', 'paid', 'amount', 'mode', 'note', 'fingerprint'].join(','), ...this.d.entries.map(e => [e.id, e.day, e.kind, q(e.data.who || e.data.name || e.data.what), e.data.bill ?? '', e.data.paid ?? '', e.data.amount ?? '', e.data.mode ?? '', S.gone.has(e.id) ? 'taken back' : '', e.hash.slice(0, 16)].join(','))].join('\n'); }
  async reset() { try { localStorage.removeItem(KEY('sample')); } catch { /* private window */ } await this.open('sample'); }
}
