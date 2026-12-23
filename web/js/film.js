// The shop film. The kirana was modelled in 3D and path-traced offline (see render/), so the browser only draws finished
// pictures: a 17-frame push-in to the scale, then a still per stop with a slow camera push and a dissolve, plus a live tarazu made of ray-traced parts that really tilts and swings.
import { INFO } from './film-info.js';
const load = src => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => res(i)); i.onerror = () => rej(new Error(src)); i.src = src; });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = Math.PI / 180;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FRAMES = 65, STEP = 16;

// ───────── the live scale: a damped beam, two pendulum pans, things that drop in and knock it ─────────
export class LiveScale {
  constructor(info, img) { this.I = info; this.img = img; this.max = 12; this.th = 6 * DEG; this.v = 0; this.want = 6 * DEG; this.sL = this.vL = this.sR = this.vR = 0; this.items = []; this.put('goods', 1, true); this.put('coins', 1, true); }
  put(kind, n, still = false) {
    const names = kind === 'goods' ? ['goods1', 'goods2', 'goods3'] : ['coins1', 'coins2', 'coins1'], off = [[0, 0], [-.42, -.05], [.44, .06]];
    for (let i = 0; i < n; i++) { const k = this.items.filter(x => x.kind === kind && !x.gone).length; this.items.push({ kind, name: names[(k + i * 0) % 3], ox: off[k % 3][0], oy: off[k % 3][1] - Math.floor(k / 3) * .3, y: still ? 0 : -2.6 - i * 1.3, v: 0, rest: still, a: 1 }); }
  }
  clear() { this.items.forEach(x => { x.gone = true; }); }
  // goods and money in rupees; the beam settles level when they are equal
  weigh(goods, money) {
    this.clear(); const top = Math.max(goods, money, 1), n = a => a <= 0 ? 0 : clamp(Math.round(a / top * 3), 1, 3);
    setTimeout(() => { this.put('goods', n(goods)); }, 260); setTimeout(() => { this.put('coins', n(money)); }, 700);
    setTimeout(() => { this.want = clamp((goods - money) / top * this.max, -this.max, this.max) * DEG; }, 620);
  }
  add(kind) { const same = this.items.filter(x => x.kind === kind && !x.gone); if (same.length >= 6) same[0].gone = true; this.put(kind, 1); this.want = clamp(this.want + (kind === 'goods' ? 3 : -3) * DEG, -this.max * DEG, this.max * DEG); }
  step(dt) {
    dt = Math.min(dt, .034); const acc = -46 * (this.th - this.want) - 3.1 * this.v; this.v += acc * dt; this.th += this.v * dt;
    const pend = (s, v, push) => { v += (-58 * s - 2.1 * v + push) * dt; return [s + v * dt, v]; };
    [this.sL, this.vL] = pend(this.sL, this.vL, acc * .10); [this.sR, this.vR] = pend(this.sR, this.vR, acc * .10);
    for (const x of this.items) {
      if (x.gone) { x.y -= dt * 3; x.a -= dt * 4; continue; }
      if (!x.rest) { x.v += 22 * dt; x.y += x.v * dt; if (x.y >= 0) { const hit = x.v; x.y = 0; x.v = hit > 1.6 ? -hit * .28 : 0; if (!x.v) x.rest = true; const d = x.kind === 'goods' ? 1 : -1; this.v += d * hit * .035; if (d > 0) this.vL += hit * .05; else this.vR -= hit * .05; this.onHit?.(x.kind, hit); } }
    }
    this.items = this.items.filter(x => x.a > 0);
    this.busy = Math.abs(this.v) + Math.abs(this.vL) + Math.abs(this.vR) > .002 || Math.abs(this.th - this.want) > .001 || this.items.some(x => !x.rest || x.gone);
  }
  hook(side) { const { pivot: p, hookL, hookR } = this.I, h = side < 0 ? hookL : hookR, c = Math.cos(-this.th), s = Math.sin(-this.th), x = h[0] - p[0], y = h[1] - p[1]; return [p[0] + x * c - y * s, p[1] + x * s + y * c]; }
  part(g, name, dx = 0, dy = 0) { const l = this.I.layers[name]; if (this.img[name]) g.drawImage(this.img[name], l[0] + dx, l[1] + dy); }
  draw(g) { // g is already in the picture's own pixels
    const I = this.I; g.drawImage(this.img.plate, 0, 0, I.w, I.h);
    for (const side of [-1, 1]) {
      const h0 = side < 0 ? I.hookL : I.hookR, h = this.hook(side), pan = side < 0 ? I.panL : I.panR, kind = side < 0 ? 'goods' : 'coins';
      g.save(); g.translate(h[0], h[1]); g.rotate(side < 0 ? this.sL : this.sR); g.translate(-h0[0], -h0[1]);
      this.part(g, side < 0 ? 'panL' : 'panR');
      for (const x of this.items) if (x.kind === kind) { g.globalAlpha = clamp(x.a, 0, 1) * clamp((x.y + 3) * 2, 0, 1); this.part(g, x.name, x.ox * I.rim, (x.oy + x.y) * I.rim); g.globalAlpha = 1; }
      g.restore();
    }
    g.save(); g.translate(I.pivot[0], I.pivot[1]); g.rotate(-this.th); g.translate(-I.pivot[0], -I.pivot[1]); this.part(g, 'beam'); g.restore();
  }
  tags() { return [-1, 1].map(s => { const h0 = s < 0 ? this.I.hookL : this.I.hookR, h = this.hook(s), p = s < 0 ? this.I.panL : this.I.panR; return [p[0] + h[0] - h0[0], p[1] + h[1] - h0[1] + this.I.rim * .55]; }); }
}
export async function loadScale(base, name) {
  const info = INFO[name], img = {};
  await Promise.all([load(`${base}${name}_plate.webp`).then(i => { img.plate = i; }), ...Object.keys(info.layers).map(k => load(`${base}${name}_${k}.webp`).then(i => { img[k] = i; }))]);
  return new LiveScale(info, img);
}

// a small scale in its own canvas (the one inside the demo); it only animates while something moves and it is on screen
export async function dockScale(canvas, base = 'film/') {
  const S = await loadScale(base, 'dock'); let raf = 0, last = 0, seen = false;
  const paint = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w || !h) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const g = canvas.getContext('2d'), k = Math.max(w / S.I.w, h / S.I.h); g.setTransform(k, 0, 0, k, (w - S.I.w * k) / 2, (h - S.I.h * k) / 2); g.imageSmoothingQuality = 'high'; S.draw(g); };
  const loop = t => { S.step((t - (last || t)) / 1000); last = t; paint(); raf = seen && S.busy ? requestAnimationFrame(loop) : 0; if (!raf) last = 0; };
  const kick = () => { if (!raf && seen) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { paint(); kick(); } }).observe(canvas); new ResizeObserver(paint).observe(canvas);
  return { drop: k => { S.add(k === 'payment' ? 'coins' : 'goods'); kick(); }, weigh: (a, b) => { S.weigh(a, b); let n = 0; const id = setInterval(() => { S.busy = true; kick(); if (++n > 8) clearInterval(id); }, 120); }, scale: S };
}

// ───────── the full-screen film ─────────
export async function createFilm(canvas, { base = 'film/', onFrame } = {}) {
  const g = canvas.getContext('2d', { alpha: false }), small = Math.min(innerWidth, innerHeight) < 600;
  const S = await loadScale(base, 'hero'), live = document.createElement('canvas'), lg = live.getContext('2d', { alpha: false });
  const blobs = new Array(FRAMES), bmp = new Map(); let W = 1, H = 1, p = 0, target = 0, raf = 0, last = 0, paused = false, dirty = true, warm = 0, warmT = 0, mx = 0, my = 0, tx = 0, ty = 0;
  const step = small ? 2 : 1; // phones load every second frame
  const url = i => `${base}f${String(i).padStart(2, '0')}.webp`;
  // the five stops first, then the frames between them
  const order = [...Array(FRAMES).keys()].filter(i => i % STEP === 0 || (i < STEP && i % step === 0)).sort((a, b) => (a % STEP ? (a % 4 ? 2 : 1) : 0) - (b % STEP ? (b % 4 ? 2 : 1) : 0) || a - b);
  const pull = async () => { while (order.length) { const i = order.shift(); try { const r = await fetch(url(i)); if (r.ok) { blobs[i] = await r.blob(); if (Math.abs(i - p * STEP) < 20) { dirty = true; kick(); } } } catch { await load(url(i)).then(im => { blobs[i] = im; }, () => {}); } } };
  setTimeout(() => { for (let k = 0; k < 4; k++) pull(); }, 60);
  const get = i => { const b = bmp.get(i); if (b) { bmp.delete(i); bmp.set(i, b); return b.close ? b : null; } if (blobs[i] && !bmp.has(i)) { bmp.set(i, {}); createImageBitmap(blobs[i]).then(x => { bmp.set(i, x); dirty = true; kick(); while (bmp.size > (small ? 18 : 34)) { const [k, v] = bmp.entries().next().value; bmp.delete(k); v.close?.(); } }, () => bmp.delete(i)); } return null; };
  const near = (i, d) => { for (let k = 0; k < 12; k++) { const j = i + d * k; if (j < 0 || j >= FRAMES) break; const b = get(j); if (b) return [j, b]; if (k > 1 && !blobs[j]) continue; } return null; };
  function resize() { const r = canvas.getBoundingClientRect(), d = Math.min(small ? 1.5 : 1.35, devicePixelRatio || 1); W = canvas.width = Math.max(2, Math.round(r.width * d)); H = canvas.height = Math.max(2, Math.round(r.height * d)); live.width = W; live.height = H; dirty = true; kick(); }
  // cover-fit on wide screens; on phones the picture fills the width around the tarazu and the counter wood runs on below it
  const FX = [.745, .70, .42, .62, .30];
  const fit = (w, h) => {
    if (W / H < .8) { const k = W / (.43 * w), i = Math.min(3, Math.floor(p)), fx = FX[i] + (FX[i + 1] - FX[i]) * (p - i); return { k, x: clamp(W / 2 - fx * w * k, W - w * k, 0), y: H * .055 }; }
    const k = Math.max(W / w, H / h) * 1.025, fx = W / H > 1.5 ? .5 : .62; return { k, x: clamp(W / 2 - fx * w * k, W - w * k, 0) + mx * W * .010, y: (H - h * k) * .5 + my * H * .010 };
  };
  const put = (c, b, a, z = 1) => { const f = fit(b.width, b.height), w = b.width * f.k, h = b.height * f.k, cx = W * .5, cy = H * .55; c.globalAlpha = a; c.imageSmoothingQuality = 'high'; c.drawImage(b, cx + (f.x - cx) * z, cy + (f.y - cy) * z, w * z, h * z); c.globalAlpha = 1; };
  function paint() {
    if (W / H < .8) { g.fillStyle = '#3b2010'; g.fillRect(0, 0, W, H); lg.fillStyle = '#3b2010'; lg.fillRect(0, 0, W, H); }
    const liveA = 1 - clamp((p - .012) / .05, 0, 1);
    if (p > 1) { // stop to stop: push in on one picture, dissolve, and settle into the next
      const i = Math.min(3, Math.floor(p)), u = p - i, A = get(i * STEP), B = get((i + 1) * STEP), k = clamp((u - .34) / .32, 0, 1), a = k * k * (3 - 2 * k);
      if (A) put(g, A, 1, 1 + u * .16); if (B && a > 0) put(g, B, A ? a : 1, 1.12 - .12 * (1 - (1 - u) * (1 - u)));
    } else if (liveA < 1) {
      const f = p * STEP, i = Math.floor(f), A = near(i, -1), B = near(i + 1, 1);
      if (A) put(g, A[1], 1); if (B) { const lo = A ? A[0] : B[0] - 1; put(g, B[1], A ? clamp((f - lo) / (B[0] - lo), 0, 1) : 1); }
    }
    if (liveA > 0) { const f = fit(S.I.w, S.I.h), c = liveA === 1 ? g : lg; c.imageSmoothingQuality = 'high'; c.setTransform(f.k, 0, 0, f.k, f.x, f.y); S.draw(c); c.setTransform(1, 0, 0, 1, 0, 0); if (c === lg) { g.globalAlpha = liveA; g.drawImage(live, 0, 0); g.globalAlpha = 1; }
      const d = W / canvas.clientWidth; onFrame?.(S.tags().map(t => [(t[0] * f.k + f.x) / d, (t[1] * f.k + f.y) / d]), liveA); } else onFrame?.(null, 0);
    if (warm > .01) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = warm; g.fillStyle = '#f0a868'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  }
  function loop(t) {
    raf = 0; const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    const dp = target - p; if (Math.abs(dp) > .0004) { p += RM ? dp : dp * (1 - Math.exp(-dt * 9)); dirty = true; } else p = target;
    if (Math.abs(warmT - warm) > .004) { warm += (warmT - warm) * Math.min(1, dt * 3); dirty = true; }
    if (!RM && (Math.abs(tx - mx) > .002 || Math.abs(ty - my) > .002)) { mx += (tx - mx) * Math.min(1, dt * 4); my += (ty - my) * Math.min(1, dt * 4); dirty = true; }
    if (p < .07) { S.step(dt); if (S.busy) dirty = true; }
    if (dirty) { dirty = false; paint(); kick(); } else last = 0;
  }
  function kick() { if (!raf && !paused) raf = requestAnimationFrame(loop); }
  addEventListener('pointermove', e => { tx = -(e.clientX / innerWidth - .5) * 2; ty = -(e.clientY / innerHeight - .5) * 2; if (p < 4.2) kick(); }, { passive: true });
  addEventListener('resize', resize); resize(); paint();
  return { setProgress(v) { target = clamp(v, 0, 4); kick(); }, pause(v) { paused = v; if (!v) { last = 0; dirty = true; kick(); } }, setWarm(v, now) { warmT = v; if (now) warm = v; dirty = true; kick(); },
    weigh(a, b) { S.weigh(a, b); let n = 0; const id = setInterval(() => { S.busy = true; dirty = true; kick(); if (++n > 9) clearInterval(id); }, 110); }, scale: S, get progress() { return p; }, get loaded() { return blobs.filter(Boolean).length; } };
}
