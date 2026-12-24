// Online accounts, so a shop can be opened from a second phone (Vercel serverless function + Upstash Redis).
// Off until UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or Vercel's KV_REST_API_URL / KV_REST_API_TOKEN) are set;
// without them the app keeps accounts on the phone only. PINs are stored as salted scrypt hashes, login tokens as SHA-256.
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
const env = () => ({ url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN });
async function redis(...cmd) {
  const { url, token } = env(), r = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(8000) });
  const j = await r.json(); if (!r.ok || j.error) throw new Error('store'); return j.result;
}
const sha = s => createHash('sha256').update(s).digest('hex'), hashPin = (pin, salt) => scryptSync(pin, salt, 32).toString('hex');
const DAY = 86400, MAX = 900_000, DEMO = '9999900000';
const goodPhone = p => typeof p === 'string' && /^[6-9]\d{9}$/.test(p) && p !== DEMO, goodPin = p => typeof p === 'string' && /^\d{4}$/.test(p);
// saves only if nobody else saved since: [1, new rev] or [0, current rev]
const SAVE = "local r=tonumber(redis.call('HGET',KEYS[1],'rev') or '0') if r~=tonumber(ARGV[1]) then return {0,r} end redis.call('HSET',KEYS[1],'rev',r+1,'data',ARGV[2]) return {1,r+1}";
async function tooMany(key, limit, secs) { const n = await redis('INCR', key); if (n === 1) await redis('EXPIRE', key, secs); return n > limit; }
async function newToken(phone) { const t = randomBytes(32).toString('hex'); await redis('SET', 'tz:tok:' + sha(t), phone, 'EX', 90 * DAY); return t; }

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store'); const say = (code, body) => res.status(code).json(body), on = !!(env().url && env().token);
  if (req.method === 'GET') return say(200, { online: on });
  if (req.method !== 'POST') return say(405, { error: 'method' });
  if (!on) return say(503, { error: 'offline' });
  const b = req.body && typeof req.body === 'object' ? req.body : {}, ip = String(req.headers?.['x-forwarded-for'] || 'x').split(',')[0].trim();
  try {
    if (b.op === 'signup') {
      if (!goodPhone(b.phone) || !goodPin(b.pin)) return say(400, { error: 'input' });
      if (await tooMany('tz:new:' + sha(ip).slice(0, 16), 10, 3600)) return say(429, { error: 'wait' });
      const salt = randomBytes(16).toString('hex'), made = await redis('HSETNX', 'tz:acc:' + b.phone, 'pin', salt + ':' + hashPin(b.pin, salt)); if (!made) return say(409, { error: 'taken' });
      await redis('HSET', 'tz:acc:' + b.phone, 'owner', String(b.owner || '').slice(0, 60), 'made', new Date().toISOString()); return say(200, { token: await newToken(b.phone) });
    }
    if (b.op === 'login') {
      if (!goodPhone(b.phone) || !goodPin(b.pin)) return say(400, { error: 'input' });
      const k = 'tz:try:' + b.phone; if (await tooMany(k, 5, 900) || await tooMany('tz:tryip:' + sha(ip).slice(0, 16), 40, 900)) return say(429, { error: 'wait' });
      const v = await redis('HGET', 'tz:acc:' + b.phone, 'pin'), [salt, h] = (v || '00:' + '0'.repeat(64)).split(':'), ok = timingSafeEqual(Buffer.from(hashPin(b.pin, salt), 'hex'), Buffer.from(h, 'hex'));
      if (!v || !ok) return say(401, { error: 'wrong' }); await redis('DEL', k);
      const [owner, rev, data] = await redis('HMGET', 'tz:acc:' + b.phone, 'owner', 'rev', 'data'); return say(200, { token: await newToken(b.phone), owner, rev: +rev || 0, data: data ? JSON.parse(data) : null });
    }
    const phone = typeof b.token === 'string' && b.token.length === 64 ? await redis('GET', 'tz:tok:' + sha(b.token)) : null; if (!phone) return say(401, { error: 'login' });
    if (b.op === 'pull') { const [rev, data] = await redis('HMGET', 'tz:acc:' + phone, 'rev', 'data'); return say(200, { rev: +rev || 0, data: data ? JSON.parse(data) : null }); }
    if (b.op === 'push') {
      const s = JSON.stringify(b.data ?? null); if (!b.data || !Array.isArray(b.data.entries) || !Number.isInteger(b.rev)) return say(400, { error: 'input' }); if (s.length > MAX) return say(413, { error: 'big' });
      const [ok, rev] = await redis('EVAL', SAVE, 1, 'tz:acc:' + phone, String(b.rev), s); return say(ok ? 200 : 409, { rev });
    }
    if (b.op === 'logout') { await redis('DEL', 'tz:tok:' + sha(b.token)); return say(200, {}); }
    return say(400, { error: 'op' });
  } catch { return say(502, { error: 'store' }); }
}
