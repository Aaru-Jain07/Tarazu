import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/account.js';
// ── a tiny stand-in for the Upstash database, and a fetch that goes to it or to our own function ──
const db = new Map(), H = k => db.get(k) || (db.set(k, {}), db.get(k));
const run = ([c, k, ...a]) => ({ INCR: () => { const v = (db.get(k) || 0) + 1; db.set(k, v); return v; }, EXPIRE: () => 1, SET: () => { db.set(k, a[0]); return 'OK'; }, GET: () => db.get(k) ?? null, DEL: () => +db.delete(k), HSETNX: () => { if (H(k)[a[0]] !== undefined) return 0; H(k)[a[0]] = a[1]; return 1; }, HSET: () => { for (let i = 0; i < a.length; i += 2) H(k)[a[i]] = String(a[i + 1]); return 1; }, HGET: () => db.get(k)?.[a[0]] ?? null, HMGET: () => a.map(f => db.get(k)?.[f] ?? null),
  EVAL: () => { const [, key, rev, data] = a, h = H(key), r = +(h.rev || 0); if (r !== +rev) return [0, r]; h.rev = String(r + 1); h.data = data; return [1, r + 1]; } })[c]();
let cloud = true;
const api = async (method, body) => { let code = 200, out; await handler({ method, body, headers: { 'x-forwarded-for': '1.2.3.4' } }, { setHeader() {}, status(c) { code = c; return this; }, json(j) { out = j; } }); return { code, ...out }; };
globalThis.fetch = async (u, o = {}) => { u = String(u); if (u.startsWith('https://db.test')) return { ok: true, json: async () => ({ result: run(JSON.parse(o.body)) }) }; const r = await api(o.method || 'GET', o.body ? JSON.parse(o.body) : undefined); return { status: r.code, json: async () => r }; };
globalThis.addEventListener ??= () => {};
const phoneStore = () => ({ m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } });
globalThis.localStorage = phoneStore();
const A = await import('../web/js/account.js'), { Books } = await import('../web/js/store.js');
const set = on => { process.env.UPSTASH_REDIS_REST_URL = on ? 'https://db.test' : ''; process.env.UPSTASH_REDIS_REST_TOKEN = on ? 't' : ''; };

test('numbers and easy PINs', () => { assert.equal(A.cleanPhone('+91 98765 43210'), '9876543210'); assert.equal(A.cleanPhone('098765 43210'), '9876543210'); assert.equal(A.cleanPhone('9198765432'), '9198765432'); assert.equal(A.cleanPhone('12345'), null); for (const p of ['1111', '1234', '4321', '7890']) assert.ok(A.weakPin(p)); assert.ok(!A.weakPin('4827')); });
test('without a database the function says so and stores nothing', async () => { set(false); assert.deepEqual(await api('GET'), { code: 200, online: false }); assert.equal((await api('POST', { op: 'signup', phone: '9876543210', pin: '4827' })).code, 503); assert.equal(db.size, 0); });
test('server: sign-up, taken number, wrong PIN, lock-out', async () => {
  set(true); db.clear(); const s = await api('POST', { op: 'signup', phone: '9876500001', pin: '4827', owner: 'Asha' }); assert.equal(s.code, 200); assert.equal(s.token.length, 64);
  assert.ok(!JSON.stringify([...db]).includes('4827') && !JSON.stringify([...db]).includes(s.token), 'neither PIN nor token is stored readable');
  assert.equal((await api('POST', { op: 'signup', phone: '9876500001', pin: '1111' })).code, 409); assert.equal((await api('POST', { op: 'signup', phone: '9999900000', pin: '4827' })).code, 400);
  assert.equal((await api('POST', { op: 'login', phone: '9876500009', pin: '4827' })).code, 401);
  for (let i = 0; i < 5; i++) assert.equal((await api('POST', { op: 'login', phone: '9876500001', pin: '0000' })).code, 401); assert.equal((await api('POST', { op: 'login', phone: '9876500001', pin: '4827' })).code, 429, 'even the right PIN waits');
  assert.equal((await api('POST', { op: 'pull', token: 'x'.repeat(64) })).code, 401); assert.equal((await api('POST', { op: 'push', token: s.token, rev: 0, data: { nope: 1 } })).code, 400);
});
test('two phones: both write, both keep everything', async () => {
  set(true); db.clear(); const P1 = phoneStore(), P2 = phoneStore(), on = p => { globalThis.localStorage = p; };
  on(P1); const r = await A.signup({ phone: '9876500002', pin: '4827', owner: 'Asha', shop: 'Asha Store' }); assert.ok(r.token);
  const b1 = new Books(); await b1.create({ key: A.key('9876500002'), name: 'Asha Store', area: '', items: [], opening: 500 }); const s1 = new A.Sync(b1, () => {}); await b1.add([{ kind: 'sale', data: { who: 'Ravi', bill: 300, paid: 0 } }]); await s1.push(); assert.equal(b1.d.rev, 1);
  on(P2); const l = await A.login('9876500002', '4827'); assert.ok(l.ok); assert.equal(l.remote.data.entries.length, 2);
  const b2 = new Books(); b2.key = 'u9876500002'; b2.today = b1.today; b2.d = { ...l.remote.data, rev: l.remote.rev }; const s2 = new A.Sync(b2, () => {}); await b2.add([{ kind: 'sale', data: { who: 'Meena', bill: 100, paid: 0 } }]); await s2.push();
  on(P1); const ids = await b1.add([{ kind: 'sale', data: { who: 'Ravi', bill: 0, paid: 120, mode: 'cash' } }, { kind: 'expense', data: { what: 'Chai', amount: 20, mode: 'cash' } }]); await b1.takeBack([ids[1]]); await s1.push();
  const S = b1.state(); assert.equal(S.people.Ravi.due, 180); assert.equal(S.people.Meena.due, 100); assert.equal(S.day.cash, 620, 'the undone chai stays undone after its number changed'); assert.ok((await b1.verify()).ok); assert.equal(JSON.parse(db.get('tz:acc:9876500002').data).entries.length, 6);
  on(P2); assert.ok(await s2.pull()); assert.deepEqual(b2.state().people.Ravi.due, 180);
});
