// The street outside the shop, driven by the scroll. One ray-traced picture of the gali, and for each step only the part
// that changes (the truck, then the two men and the cartons), so the whole film is small. The board beside it uses the real delivery check.
import { G } from './gali-info.js';
import { checkDelivery, readCount } from './maal.js';
import { parseSupplierBill } from './dukaan.js';
import { CATALOGUE, SAMPLE_BILL } from './shop.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t), RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const SAID = [['atta', 'atta 8'], ['sugar', 'cheeni 18'], ['dal', 'dal 10'], ['maida', 'maida 10'], ['salt', 'namak 12'], ['jaggery', 'gud 5']], LAST = { dal: { rate: 146 } };

export function initGali(root, base = 'film/gali2/') {
  const canvas = root.querySelector('canvas'), g = canvas.getContext('2d', { alpha: false }), card = root.querySelector('.gali-card');
  const img = {}, bill = parseSupplierBill(SAMPLE_BILL, CATALOGUE); let plate = null, W = 1, H = 1, p = 0, target = 0, raf = 0, last = 0, asked = false, shown = '';
  const load = (src, k) => new Promise(r => { const i = new Image(); i.decoding = 'async'; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => { if (k === undefined) plate = i; else img[k] = i; kick(); r(); }); i.onerror = r; i.src = src + '?v=12'; });
  async function fetchAll() { if (asked) return; asked = true; await load(base + 'plate.webp'); const small = innerWidth < 760, q = Object.keys(G.f).map(Number).filter(k => !small || k % 2 === 0 || k === G.set).sort((a, b) => (a % 4 ? a % 2 ? 2 : 1 : 0) - (b % 4 ? b % 2 ? 2 : 1 : 0) || a - b); q.unshift(G.set, G.end); const run = async () => { while (q.length) { const k = q.shift(); if (!img[k]) await load(`${base}${String(k).padStart(2, '0')}.webp`, k); } }; for (let i = 0; i < 5; i++) run(); }
  const near = k => { for (let d = 0; d < 8; d++) { if (img[k - d]) return k - d; if (img[k + d] && k + d <= G.end) return k + d; } return null; };
  const frameAt = v => v < .34 ? v / .34 * G.set : v < .37 ? G.set : G.set + clamp((v - .37) / .41) * (G.end - G.set);
  const vanX = k => { const f = G.f[Math.min(G.set, Math.round(k))]; return f ? (f[0] + f[2]) / 2 : 0; };
  function paint() {
    if (!plate) return; const k = frameAt(p), n = Math.round(k), tall = W / H < 1.05, z = 1 + .24 * ease(clamp((p - .4) / .3)), s = Math.max(W / G.w, H / G.h) * z;
    // wide screens: keep the cartons clear of the board. Phones: follow the truck in, then come back to the cartons.
    const u = ease(clamp((p - .35) / .14)), fx = tall ? clamp(vanX(n) || 300, 300, 1150) * (1 - u) + G.focus[0] * u : 800 + (G.focus[0] - 800) * ease(clamp((p - .4) / .3)), at = tall ? .5 : .5 + .12 * ease(clamp((p - .4) / .3));
    const x = clamp(W * at - fx * s, W - G.w * s, 0), y = clamp(H * .62 - (G.h * .5 + (G.focus[1] - G.h * .5) * (z - 1) / .24) * s, H - G.h * s, 0);
    g.imageSmoothingQuality = 'high'; g.setTransform(s, 0, 0, s, x, y); g.drawImage(plate, 0, 0, G.w, G.h);
    const put = i => { if (i !== null && img[i] && G.f[i]) { const f = G.f[i]; g.drawImage(img[i], f[0], f[1], f[2] - f[0], f[3] - f[1]); } };
    if (n > G.set) { put(G.set); put(near(n)); } else if (n >= G.first) put(near(n)); g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function board() {
    const k = frameAt(p), landed = p < .37 ? 0 : clamp(Math.floor((k - G.set - 8) / (G.end - G.set - 12) * 5) + 1, 0, 6), step = p < .35 ? 'a' : p < .8 ? 'b' : 'c', key = step + landed; if (key === shown) return; shown = key;
    const counts = readCount(SAID.slice(0, landed).map(x => x[1]).join(', '), CATALOGUE).counts, r = checkDelivery(bill, counts, LAST), H3 = { a: ['माल', 'Maal aa gaya.', 'The truck is outside, customers are waiting, and the supplier wants his money. This is when shops lose money.'], b: ['गिनो', 'Gino.', 'Say the count as the cartons come down. Both hands stay free.'], c: ['मिलाओ', 'Milao.', 'Photograph the bill. Tarazu checks every line against your count and the last rate.'] }[step];
    card.innerHTML = `<div class="painted" lang="hi" aria-hidden="true">${H3[0]}</div><h2>${H3[1]}</h2><p>${H3[2]}</p>${step === 'a' ? '' : `<div class="live gt ${step}">${r.rows.map(x => `<div class="${x.got === null ? 'wait' : step === 'c' && x.money ? 'bad' : ''}"><span>${x.name.replace(/ \(.*?\)| \d.*$/g, '')}</span><b>${x.got ?? ''}</b>${step === 'c' ? `<i>${x.money ? `bill says ${x.billed}` : x.up ? `₹${x.was} → ₹${x.rate}` : '✓'}</i>` : ''}</div>`).join('')}</div>`}${step === 'c' ? `<div class="pay"><span>Pay</span><b>${inr(r.payable)}</b><s>${inr(r.printed)}</s></div><a class="btn brass" href="app/index.html?maal=1">Check a delivery yourself</a>` : ''}`;
  }
  function loop(t) { raf = 0; const dt = Math.min(.05, (t - (last || t)) / 1000); last = t; const d = target - p; if (Math.abs(d) > .0006) { p += RM ? d : d * (1 - Math.exp(-dt * 7)); kick(); } else { p = target; last = 0; } paint(); board(); }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function size() { const r = canvas.getBoundingClientRect(), d = Math.min(1.5, devicePixelRatio || 1); W = canvas.width = Math.max(2, Math.round(r.width * d)); H = canvas.height = Math.max(2, Math.round(r.height * d)); kick(); }
  function scroll() { const r = root.getBoundingClientRect(); if (r.top < innerHeight * 2.5 && r.bottom > -innerHeight) fetchAll(); if (r.bottom < 0 || r.top > innerHeight) return; target = clamp(-r.top / (r.height - innerHeight)); kick(); }
  addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', () => { size(); scroll(); }); size(); board(); scroll();
}
