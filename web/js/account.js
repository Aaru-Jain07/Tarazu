// Who is at the counter. A shop owner's account is a mobile number and a 4-digit PIN.
// Always kept on this phone; also online when the site has a database, so the same shop opens on a second phone.
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const DEMO = { phone: '9999900000', pin: '1234' };
export const cleanPhone = s => { const d = String(s).replace(/[०-९]/g, c => c.charCodeAt(0) - 0x966).replace(/\D/g, ''), p = d.length > 10 ? d.replace(/^(0|91|091)/, '') : d; return /^[6-9]\d{9}$/.test(p) ? p : null; };
export const weakPin = p => /^(\d)\1{3}$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hash(pin, salt) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 120000 }, k, 256)); }
async function call(body) { try { const r = await fetch(new URL('../../api/account', import.meta.url), body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}); const j = await r.json(); return { code: r.status, ...j }; } catch { return { code: 0 }; } }
let on = null; export const online = async () => on ??= (await call()).online === true;

export const accounts = () => Object.entries(get('tarazu.accounts', {})).map(([phone, a]) => ({ phone, ...a }));
export const session = () => get('tarazu.session', null);
export const key = phone => phone === DEMO.phone ? 'sample' : 'u' + phone;
const remember = (phone, a) => put('tarazu.accounts', { ...get('tarazu.accounts', {}), [phone]: { ...get('tarazu.accounts', {})[phone], ...a } });
export const start = (phone, token = null) => put('tarazu.session', { phone, token });

// → { ok } or { error }
export async function signup({ phone, pin, owner, shop }) {
  if (phone === DEMO.phone || get('tarazu.accounts', {})[phone]) return { error: 'taken' };
  let token = null; if (await online()) { const r = await call({ op: 'signup', phone, pin, owner }); if (r.code === 409) return { error: 'taken' }; if (r.code === 429) return { error: 'wait' }; token = r.token || null; }
  const salt = hex(crypto.getRandomValues(new Uint8Array(16))); if (!remember(phone, { owner, shop, salt, hash: await hash(pin, salt), online: !!token })) return { error: 'storage' }; start(phone, token); return { ok: true, token };
}
// → { ok, demo } or { ok, remote: { rev, data } } or { error: wrong | wait | none }
export async function login(phone, pin) {
  if (phone === DEMO.phone) { if (pin !== DEMO.pin) return { error: 'wrong' }; start(phone); return { ok: true, demo: true }; }
  const a = get('tarazu.accounts', {})[phone], T = get('tarazu.tries', {}), t = T[phone] || { n: 0, at: 0 }; if (t.n >= 5 && Date.now() - t.at < 60000) return { error: 'wait' };
  const miss = () => { put('tarazu.tries', { ...T, [phone]: { n: t.n >= 5 ? 1 : t.n + 1, at: Date.now() } }); return { error: 'wrong' }; };
  if ((!a || a.online) && await online()) {
    const r = await call({ op: 'login', phone, pin }); if (r.code === 429) return { error: 'wait' }; if (r.code === 401) return a ? miss() : { error: 'wrong' };
    if (r.code === 200) { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); remember(phone, { owner: r.owner, shop: r.data?.shop?.name, salt, hash: await hash(pin, salt), online: true }); start(phone, r.token); put('tarazu.tries', { ...T, [phone]: undefined }); return { ok: true, remote: { rev: r.rev, data: r.data } }; }
  }
  if (!a) return { error: 'none' }; if (await hash(pin, a.salt) !== a.hash) return miss();
  put('tarazu.tries', { ...T, [phone]: undefined }); start(phone); return { ok: true };
}
export function logout() { const s = session(); if (s?.token) call({ op: 'logout', token: s.token }); put('tarazu.session', null); }
export const rename = (phone, shop) => remember(phone, { shop });

// keeps the online copy the same as this phone; if the other phone wrote first, both sets of entries are kept
export class Sync {
  constructor(books, note) { this.b = books; this.note = note; this.busy = false; this.again = false; addEventListener('online', () => this.push()); }
  get token() { return session()?.token; }
  soon() { if (!this.token) return; clearTimeout(this.t); this.t = setTimeout(() => this.push(), 1200); }
  async push() {
    if (!this.token || this.b.d?.mode !== 'own') return; if (this.busy) { this.again = true; return; } this.busy = true; const k = this.b.key;
    try { for (let i = 0; i < 4; i++) { const { rev = 0, ...data } = this.b.d, r = await call({ op: 'push', token: this.token, rev, data }); if (this.b.key !== k) return; if (r.code === 200) { this.b.d.rev = r.rev; this.b.keep(); this.note('ok'); return; } if (r.code === 409) { if (!await this.pull()) return; continue; } this.note(r.code === 401 ? 'login' : 'later'); return; } } finally { this.busy = false; if (this.again) { this.again = false; this.soon(); } }
  }
  async pull() { const k = this.b.key, r = await call({ op: 'pull', token: this.token }); if (r.code !== 200 || this.b.key !== k) { this.note(r.code === 401 ? 'login' : 'later'); return false; } if (r.data && r.rev !== this.b.d.rev) await this.b.merge(r.data, r.rev); else this.b.d.rev = r.rev; return true; }
}
