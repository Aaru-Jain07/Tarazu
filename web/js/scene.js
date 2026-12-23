// The 3D kirana shop and its brass tarazu, raw WebGL2, built with the 12 realism rules:
// procedural noise · normal (bump) mapping · roughness maps · SSAO · soft PCF shadows · subsurface leaves ·
// planar floor reflection · glass caustics · Fresnel rim · ray-marched volumetric light · emissive bloom · ACES.
// One "hour" value drives sun angle, colour, fog and exposure. Quality steps down by measured frame time.
// The beam tips with the shop's real balance (udhaar out vs paid back) and leans toward the cursor.

const lerp = (a, b, u) => a + (b - a) * u, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255].map(v => Math.pow(v, 2.2));   // to linear

// ───────── matrices ─────────
const M = {
  persp(f, a, n, fr) { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]; },
  ortho(l, r, b, t, n, f) { return [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1]; },
  look(e, c, u = [0, 1, 0]) { const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; },
  mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
  tr(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  sc(x, y, z) { return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]; },
  inv(m) { const o = new Array(16), [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12,
      b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d; o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d; o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d; o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d; o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d; return o; },
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ───────── geometry: pos3 nrm3 col3 mat1 emis1 uv2 (13 floats) ─────────
const NONE = [-1, -1, -1, -1];
function Geo() {
  const V = [];
  const P = (p, n, c, m, e, u = -1, v = -1) => V.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m, e, u, v);
  const quad = (a, b, c, d, n, col, m, e, r = NONE) => { const [u0, v0, u1, v1] = r; P(a, n, col, m, e, u0, v1); P(b, n, col, m, e, u1, v1); P(c, n, col, m, e, u1, v0); P(a, n, col, m, e, u0, v1); P(c, n, col, m, e, u1, v0); P(d, n, col, m, e, u0, v0); };
  const G = {
    V,
    box(x, y, z, w, h, d, col, m = 0, e = 0, front = NONE) {
      const a = x - w / 2, b = x + w / 2, f = z - d / 2, k = z + d / 2, t = y + h;
      quad([a, t, k], [b, t, k], [b, t, f], [a, t, f], [0, 1, 0], col, m, e);
      quad([a, y, k], [b, y, k], [b, t, k], [a, t, k], [0, 0, 1], col, m, e, front);
      quad([b, y, f], [a, y, f], [a, t, f], [b, t, f], [0, 0, -1], col, m, e);
      quad([b, y, k], [b, y, f], [b, t, f], [b, t, k], [1, 0, 0], col, m, e);
      quad([a, y, f], [a, y, k], [a, t, k], [a, t, f], [-1, 0, 0], col, m, e);
      quad([a, y, f], [b, y, f], [b, y, k], [a, y, k], [0, -1, 0], col, m, e);
      return G;
    },
    // a lathe: revolve a profile [[r, y], ...] (bottom to top) around a vertical axis; optional label rect on the front half of the middle band
    lathe(x, y0, z, prof, col, m = 0, e = 0, seg = 32, rect = NONE, capTop = true) {
      const mid = Math.max(0, Math.floor(prof.length / 2) - 1);
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832;
        for (let k = 0; k < prof.length - 1; k++) {
          const [r0, y0p] = prof[k], [r1, y1p] = prof[k + 1], dr = r1 - r0, dy = y1p - y0p, L = Math.hypot(dr, dy) || 1, nr = dy / L, ny = -dr / L;
          const p = (a, r, yy) => [x + Math.cos(a) * r, y0 + yy, z + Math.sin(a) * r], n = a => [Math.cos(a) * nr, ny, Math.sin(a) * nr];
          let uv = NONE; if (rect !== NONE && k === mid && i < seg / 2) uv = [lerp(rect[2], rect[0], i / (seg / 2)), rect[1], lerp(rect[2], rect[0], (i + 1) / (seg / 2)), rect[3]];
          const u0 = uv[0], u1 = uv[2];
          P(p(a0, r0, y0p), n(a0), col, m, e, u0, uv[3]); P(p(a1, r1, y1p), n(a1), col, m, e, u1, uv[1]); P(p(a1, r0, y0p), n(a1), col, m, e, u1, uv[3]);
          P(p(a0, r0, y0p), n(a0), col, m, e, u0, uv[3]); P(p(a0, r1, y1p), n(a0), col, m, e, u0, uv[1]); P(p(a1, r1, y1p), n(a1), col, m, e, u1, uv[1]);
        }
        const [rt, yt] = prof[prof.length - 1];
        if (capTop && rt > 0) { P([x, y0 + yt, z], [0, 1, 0], col, m, e); P([x + Math.cos(a1) * rt, y0 + yt, z + Math.sin(a1) * rt], [0, 1, 0], col, m, e); P([x + Math.cos(a0) * rt, y0 + yt, z + Math.sin(a0) * rt], [0, 1, 0], col, m, e); }
      }
      return G;
    },
    leaf(x, y, z, yaw, pitch, s, col) {          // a leaf card (lens shape), lit from both sides
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const W = (u, v) => [x + (u * cy + v * cp * sy) * s, y + v * sp * s + Math.abs(u) * .08 * s, z + (-u * sy + v * cp * cy) * s];
      const nn = norm(cross(sub(W(1, 0), W(0, 0)), sub(W(0, 1), W(0, 0))));
      const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([Math.sin(t * Math.PI) * .35, t]); }
      for (let i = 0; i < 8; i++) { const [a, b] = [pts[i], pts[i + 1]];
        P(W(-a[0], a[1]), nn, col, 7, 0); P(W(b[0], b[1]), nn, col, 7, 0); P(W(a[0], a[1]), nn, col, 7, 0);
        P(W(-a[0], a[1]), nn, col, 7, 0); P(W(-b[0], b[1]), nn, col, 7, 0); P(W(b[0], b[1]), nn, col, 7, 0); }
      return G;
    },
  };
  return G;
}

// ───────── the label atlas (fictional products, the shop sign, a calendar) ─────────
const LABELS = [['ATTA', 'आटा', '#c98a2b', '#fff3d6'], ['CHAI', 'चाय', '#2e6b3f', '#f4e7c4'], ['TOOR DAL', 'तूर दाल', '#e2a72e', '#5a2a10'], ['NAMAK', 'नमक', '#2f5d9e', '#ffffff'],
  ['SABUN', 'साबुन', '#d9472b', '#fff6e8'], ['BISCUIT', 'बिस्कुट', '#f2c230', '#7a1d12'], ['MASALA', 'मसाला', '#9c2a1c', '#ffe8b0'], ['HALDI', 'हल्दी', '#f0b21a', '#5e3608'],
  ['POHA', 'पोहा', '#eadbbd', '#7a4a12'], ['RICE', 'चावल', '#f6f1e6', '#2c6e49'], ['TEL', 'तेल', '#e6b23a', '#3d2a06'], ['SOOJI', 'सूजी', '#d9c9a4', '#6b3b0e'],
  ['BESAN', 'बेसन', '#e8c062', '#6b2f08'], ['AGARBATTI', 'अगरबत्ती', '#6d3b8e', '#ffe9b5'], ['MATCHES', 'माचिस', '#c0392b', '#ffe066'], ['GHEE', 'घी', '#f3d47a', '#5c3b06']];
function makeAtlas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
  LABELS.forEach(([en, hi, bg, fg], i) => {
    const x = (i % 8) * 128, y = Math.floor(i / 8) * 128;
    g.fillStyle = bg; g.fillRect(x, y, 128, 128);
    g.fillStyle = fg; g.globalAlpha = .9; g.fillRect(x, y + 78, 128, 4); g.globalAlpha = 1;
    g.beginPath(); g.arc(x + 64, y + 42, 24, 0, 6.28); g.fillStyle = fg; g.globalAlpha = .22; g.fill(); g.globalAlpha = 1;
    g.fillStyle = fg; g.textAlign = 'center'; g.font = '700 26px "Noto Sans Devanagari", sans-serif'; g.fillText(hi, x + 64, y + 52);
    g.font = '800 15px "Space Grotesk", Arial, sans-serif'; g.fillText(en, x + 64, y + 100); g.font = '600 11px Arial'; g.fillText('1 kg', x + 64, y + 118);
  });
  const sg = g.createLinearGradient(0, 256, 0, 512); sg.addColorStop(0, '#1f5a3a'); sg.addColorStop(1, '#173f2a'); g.fillStyle = sg; g.fillRect(0, 256, 1024, 256);
  g.strokeStyle = '#e3b04b'; g.lineWidth = 8; g.strokeRect(14, 270, 996, 228);
  g.fillStyle = '#f4cf73'; g.textAlign = 'center'; g.font = '800 92px "Noto Sans Devanagari", serif'; g.fillText('लक्ष्मी किराना', 512, 380);
  g.font = '800 44px "Space Grotesk", Arial, sans-serif'; g.fillText('LAXMI KIRANA · GENERAL STORES', 512, 452);
  g.font = '600 22px Arial'; g.fillStyle = '#d9c38a'; g.fillText('Vile Parle East · since 1994', 512, 486);
  g.fillStyle = '#fff8ea'; g.fillRect(0, 512, 256, 256); g.fillStyle = '#c8412b'; g.fillRect(0, 512, 256, 70); g.fillStyle = '#fff'; g.font = '800 34px Arial'; g.fillText('DEC 2026', 128, 560);
  g.font = '600 18px Arial'; for (let d = 1; d <= 31; d++) { const cx = 22 + ((d + 1) % 7) * 35, cy = 610 + Math.floor((d + 1) / 7) * 30; g.fillStyle = d === 23 ? '#c8412b' : '#1e2230'; g.fillText(String(d), cx, cy); }
  return c;
}
const lbl = i => { const x = (i % 8) * 128 / 1024, y = Math.floor(i / 8) * 128 / 1024; return [x + .004, y + .004, x + 128 / 1024 - .004, y + 128 / 1024 - .004]; };
const SIGN = [0.01, 256 / 1024, .99, 512 / 1024], CAL = [0, 512 / 1024, 256 / 1024, 768 / 1024];

// ───────── shaders ─────────
const NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.03+17.1; a*=.5; } return s; }
float n3(vec3 p){ return n2(p.xz + p.y * 1.7) * .6 + n2(p.xy * 1.3 - p.z) * .4; }`;
const VS = `#version 300 es
in vec3 aP; in vec3 aN; in vec3 aC; in float aM; in float aE; in vec2 aU;
uniform mat4 uVP, uModel;
out vec3 vW, vN, vC; out float vM, vE; out vec2 vU;
void main(){ vec4 w = uModel * vec4(aP,1.); vW = w.xyz; vN = mat3(uModel) * aN; vC = aC; vM = aM; vE = aE; vU = aU; gl_Position = uVP * w; }`;
const VS_DEPTH = `#version 300 es
in vec3 aP; uniform mat4 uVP, uModel; void main(){ gl_Position = uVP * uModel * vec4(aP,1.); }`;
const FS_DEPTH = `#version 300 es
precision highp float; out vec4 o; void main(){ o = vec4(1); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
uniform vec3 uCam, uSun, uSunCol, uSky, uGround, uBulb, uBulbCol, uFogCol; uniform float uTime, uGlow, uFog, uLite, uFloor, uReflOn, uExposure;
uniform mat4 uLightVP; uniform sampler2DShadow uShadow; uniform sampler2D uAtlas, uRefl; uniform vec2 uRes; uniform vec2 uJars[3];
in vec3 vW, vN, vC; in float vM, vE; in vec2 vU; out vec4 o;
${NOISE}
float shadowAt(vec3 p, vec3 n){
  vec4 l = uLightVP * vec4(p + n * .025, 1.); vec3 s = l.xyz / l.w * .5 + .5; if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) return 1.;
  float sum = 0.; vec2 px = vec2(1. / 2048.);
  for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) sum += texture(uShadow, vec3(s.xy + vec2(x, y) * px * 1.5, s.z - .0012));
  return sum / 25.;
}
float caustic(vec2 p){ vec2 q = p * 9.; float c = 0.; for (int i = 0; i < 3; i++) { q += vec2(sin(q.y + uTime * .9), cos(q.x - uTime * .7)) * .55; c += abs(sin(q.x) * sin(q.y)); } return pow(c / 3., 3.); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
void main(){
  vec3 n = normalize(vN), c = vC, V = normalize(uCam - vW);
  float rough = .7, metal = 0., h = 0., sss = 0., glass = 0.;
  if (vM < .5) { rough = .55 + .25 * n2(vW.xy * 6.); }
  else if (vM < 1.5) { vec2 wp = abs(vN.y) > .5 ? vec2(vW.z * 9. + fbm(vW.xz * 1.5) * 2., vW.x * .7) : vec2(vW.y * 9. + fbm(vW.xy * 1.5) * 2., (vW.x + vW.z) * .7); float aa = clamp(1. - length(fwidth(wp)) * 1.5, 0., 1.); float g = mix(.5, fbm(wp), aa); float ring = mix(.5, .5 + .5 * sin(wp.x * 3.1 + g * 4.), aa * .6); c *= .8 + .26 * g + .1 * ring; h = g * .18 * aa; rough = .45 + .25 * g; }
  else if (vM < 2.5) {
    vec2 t = vW.xz / .62, f = fract(t), id = floor(t); float grout = 1. - smoothstep(.0, .035, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)));
    c *= (.88 + .16 * h21(id)) * (.92 + .1 * fbm(vW.xz * 3.)) * (1. - .45 * grout); h = -grout * .8 + fbm(vW.xz * 9.) * .08;
    float wet = smoothstep(1.4, .2, length((vW.xz - vec2(-.4, 2.3)) * vec2(.55, 1.))) * (.7 + .3 * fbm(vW.xz * 2.));
    rough = mix(.32 + .2 * fbm(vW.xz * 5.), .06, wet); c *= 1. - .18 * wet;
  }
  else if (vM < 3.5) { float w = abs(sin(vW.x * 90.)) * abs(sin(vW.y * 90. + vW.z * 60.)); c *= .78 + .3 * fbm(vW.xz * 14. + vW.y * 7.) + .1 * w; h = w * .5; rough = .95; }
  else if (vM < 4.5) { metal = 1.; rough = .34 + .14 * fbm(vW.xy * 5. + vW.z * 3.); }
  else if (vM < 5.5) { float g = fbm(vW.xy * 2.2 + vW.z); c *= .9 + .14 * g; h = fbm(vW.xy * 7.) * .12; rough = .9; }
  else if (vM < 6.5) { rough = .5; }
  else if (vM < 7.5) { sss = 1.; rough = .45; c *= .85 + .3 * n2(vW.xz * 20.); }
  else if (vM < 8.5) { glass = 1.; rough = .05; }
  else { metal = 1.; rough = .3 + .2 * n2(vW.xy * 10.); c = vec3(.5, .52, .55); }
  if (vU.x >= 0.) { vec3 tc = texture(uAtlas, vU).rgb; c = pow(tc, vec3(2.2)); }
  if (h != 0.) { vec3 dpx = dFdx(vW), dpy = dFdy(vW); float hx = dFdx(h), hy = dFdy(h); vec3 r1 = cross(dpy, n), r2 = cross(n, dpx); float det = dot(dpx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2); n = normalize(abs(det) * n - grad * .35); }
  if (dot(n, V) < 0.) n = -n;   // two-sided lighting (pans, leaves)
  float ndv = max(dot(n, V), 1e-3);
  vec3 L = uSun, H = normalize(L + V); float ndl = max(dot(n, L), 0.), ndh = max(dot(n, H), 0.);
  float sh = uLite > .5 ? 1. : shadowAt(vW, n);
  float r4 = max(rough * rough * rough * rough, .002), spP = 2. / r4 - 2., spec = pow(ndh, spP) * (spP + 8.) / 25.;
  vec3 F0 = mix(vec3(.04), c, metal), Fr = F0 + (1. - F0) * pow(1. - ndv, 5.) * (1. - rough);
  vec3 diff = c * (1. - metal);
  vec3 col = (diff * ndl + Fr * spec * ndl) * uSunCol * sh;
  vec3 bl = uBulb - vW; float bd = length(bl); bl /= bd; float bndl = max(dot(n, bl), 0.); vec3 bh = normalize(bl + V);
  col += (diff * bndl + Fr * pow(max(dot(n, bh), 0.), spP) * (spP + 8.) / 25. * bndl) * uBulbCol / (1. + bd * bd * .9);
  vec3 amb = mix(uGround, uSky, n.y * .5 + .5); col += diff * amb + Fr * amb * .6;
  col += uSky * pow(1. - ndv, 5.) * .25 * (1. - rough * .6);
  if (sss > 0.) col += vec3(.55, .85, .25) * c * pow(max(dot(V, -L), 0.), 4.) * 1.8 * sh + c * .1 * uSunCol * sh;
  if (glass > 0.) col += vec3(1.) * pow(ndh, 220.) * 3. * sh + vec3(.7, .8, .85) * pow(1. - ndv, 3.) * .45;
  if (vM > .5 && vM < 1.5 && vW.y > 1.04 && vW.y < 1.08) { for (int i = 0; i < 3; i++) { float d = length(vW.xz - uJars[i]); col += uSunCol * caustic(vW.xz + float(i)) * smoothstep(.45, .12, d) * .7 * (.35 + .65 * sh); } }
  if (uFloor > .5 && uReflOn > .5) { vec2 suv = gl_FragCoord.xy / uRes + n.xz * .02; vec3 rc = texture(uRefl, suv).rgb; float fr = .04 + .96 * pow(1. - ndv, 5.); col = mix(col, rc, clamp(fr * 2. + .1, 0., 1.) * (1. - rough) * .9); }
  if (vE > .5) col = vC * (vE > 1.5 ? 6. : 1.1) * (1. + uGlow * .8 * (.5 + .5 * sin(uTime * 3.)));
  float dist = length(uCam - vW), fa = 1. - exp(-dist * uFog * exp(-max(vW.y, 0.) * .35));
  col = mix(col, uFogCol + uSunCol * .06 * pow(max(dot(-V, L), 0.), 6.), fa);
  if (uLite > .5) { col = aces(col * uExposure); col = pow(col, vec3(1. / 2.2)); }
  col = clamp(col, 0., 60.); if (any(isnan(col))) col = vec3(0.);
  o = vec4(col, dist);
}`;
const VS_FULL = `#version 300 es
out vec2 vUv; void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const FS_AO = `#version 300 es
precision highp float; uniform sampler2D uScene; uniform mat4 uInvVP; uniform vec3 uCam; uniform vec2 uTexel; in vec2 vUv; out vec4 o;
vec3 wpos(vec2 uv){ float d = texture(uScene, uv).a; vec4 a = uInvVP * vec4(uv * 2. - 1., -1., 1.), b = uInvVP * vec4(uv * 2. - 1., 1., 1.); vec3 r = normalize(b.xyz / b.w - a.xyz / a.w); return uCam + r * d; }
void main(){
  float d = texture(uScene, vUv).a; if (d > 40.) { o = vec4(1); return; }
  vec3 p = wpos(vUv), n = normalize(cross(wpos(vUv + vec2(uTexel.x, 0.)) - p, wpos(vUv + vec2(0., uTexel.y)) - p));
  if (dot(n, uCam - p) < 0.) n = -n;
  float occ = 0., rad = .3 / max(d, .5), ang = fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5) * 6.2832;
  for (int i = 0; i < 12; i++) { float t = (float(i) + .5) / 12.; vec2 off = vec2(cos(ang + t * 15.2), sin(ang + t * 15.2)) * rad * t;
    vec3 q = wpos(vUv + off) - p; float l = length(q); occ += max(dot(n, q / max(l, 1e-4)) - .1, 0.) * smoothstep(.8, .0, l); }
  o = vec4(vec3(clamp(1. - occ / 12. * 2., 0., 1.)), 1.);
}`;
const FS_VOL = `#version 300 es
precision highp float; precision highp sampler2DShadow;
uniform sampler2D uScene; uniform sampler2DShadow uShadow; uniform mat4 uInvVP, uLightVP; uniform vec3 uCam, uSun, uSunCol; uniform float uTime, uDens; in vec2 vUv; out vec4 o;
${NOISE}
void main(){
  float d = min(texture(uScene, vUv).a, 14.);
  vec4 a = uInvVP * vec4(vUv * 2. - 1., -1., 1.), b = uInvVP * vec4(vUv * 2. - 1., 1., 1.); vec3 r = normalize(b.xyz / b.w - a.xyz / a.w);
  float j = h21(vUv * 731. + fract(uTime)), acc = 0., dt = d / 12.;
  for (int i = 0; i < 12; i++) { vec3 p = uCam + r * (float(i) + j) * dt;
    vec4 l = uLightVP * vec4(p, 1.); vec3 s = l.xyz / l.w * .5 + .5; float lit = (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) ? 0. : texture(uShadow, vec3(s.xy, s.z - .002));
    float den = exp(-max(p.y, 0.) * .4) * (.55 + .9 * n3(p * 1.3 + vec3(uTime * .05, 0., uTime * .03)));
    acc += lit * den * dt; }
  float phase = .3 + 1.8 * pow(max(dot(r, uSun), 0.), 5.);
  vec3 v = uSunCol * acc * uDens * phase; o = vec4(any(isnan(v)) ? vec3(0.) : clamp(v, 0., 20.), 1.);
}`;
const FS_BRIGHT = `#version 300 es
precision highp float; uniform sampler2D uSrc; in vec2 vUv; out vec4 o;
void main(){ vec3 c = clamp(texture(uSrc, vUv).rgb, 0., 60.); if (any(isnan(c))) c = vec3(0.); float l = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(1.4, 4., l), 1.); }`;
const FS_DOWN = `#version 300 es
precision highp float; uniform sampler2D uSrc; uniform vec2 uTexel; in vec2 vUv; out vec4 o;
void main(){ vec2 t = uTexel; o = vec4((texture(uSrc, vUv + t * vec2(-1,-1)).rgb + texture(uSrc, vUv + t * vec2(1,-1)).rgb + texture(uSrc, vUv + t * vec2(-1,1)).rgb + texture(uSrc, vUv + t * vec2(1,1)).rgb) * .25, 1.); }`;
const FS_COMP = `#version 300 es
precision highp float; uniform sampler2D uScene, uAO, uVol, uB0, uB1, uB2, uB3, uB4; uniform vec2 uTexel; uniform float uExposure, uAOOn, uVolOn, uTime; in vec2 vUv; out vec4 o;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
void main(){
  vec3 c = texture(uScene, vUv).rgb;
  if (uAOOn > .5) { float ao = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) ao += texture(uAO, vUv + vec2(float(x), float(y)) * uTexel * 1.5).r; c *= mix(1., ao / 9., .85); }
  if (uVolOn > .5) c += texture(uVol, vUv).rgb;
  vec3 bl = texture(uB0, vUv).rgb * .5 + texture(uB1, vUv).rgb * .6 + texture(uB2, vUv).rgb * .7 + texture(uB3, vUv).rgb * .8 + texture(uB4, vUv).rgb; c += bl * .3;
  if (any(isnan(c))) c = vec3(0.);
  c = aces(c * uExposure); c = pow(c, vec3(1. / 2.2));
  vec2 q = vUv - .5; c *= 1. - dot(q, q) * .5;
  c += (fract(sin(dot(vUv * 1000. + uTime, vec2(12.9898, 78.233))) * 43758.5) - .5) / 255.;
  o = vec4(c, 1.);
}`;

export function createScene(canvas, { balance = () => 0 } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no webgl2');
  const hdr = !!gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const mkProg = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const U = {}; return { p, u: n => (n in U ? U[n] : (U[n] = gl.getUniformLocation(p, n))) }; };
  const P = { scene: mkProg(VS, FS), depth: mkProg(VS_DEPTH, FS_DEPTH) };
  if (hdr) Object.assign(P, { ao: mkProg(VS_FULL, FS_AO), vol: mkProg(VS_FULL, FS_VOL), bright: mkProg(VS_FULL, FS_BRIGHT), down: mkProg(VS_FULL, FS_DOWN), comp: mkProg(VS_FULL, FS_COMP) });
  const emptyVAO = gl.createVertexArray();
  const mesh = G => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(G.V), gl.STATIC_DRAW);
    [['aP', 3, 0], ['aN', 3, 3], ['aC', 3, 6], ['aM', 1, 9], ['aE', 1, 10], ['aU', 2, 11]].forEach(([n, s, off]) => { const l = gl.getAttribLocation(P.scene.p, n); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 52, off * 4); });
    return { vao, n: G.V.length / 13 };
  };
  const atlasTex = gl.createTexture();
  const upAtlas = () => { gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, makeAtlas()); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
  upAtlas(); document.fonts?.ready.then(upAtlas);

  // ───── the shop ─────
  const C = { wood: hex('#8f5d32'), woodD: hex('#5e3d1f'), wall: hex('#efe0c4'), dado: hex('#d9c3a0'), floor: hex('#d9ccb6'), brass: hex('#d6a645'), brassD: hex('#a67a28'),
    red: hex('#c8412b'), leaf: hex('#3f8a3a'), turmeric: hex('#e3a51c'), rice: hex('#efe9dc'), dal: hex('#e3ac3a'), chilli: hex('#b8341f'), moong: hex('#7fa84a'), ink: hex('#232634'),
    jute: hex('#b8925a'), screen: hex('#9ff0c8'), bulb: hex('#fff1c8'), pot: hex('#a5512e'), steel: hex('#9aa0a6'), sign: hex('#1f5a3a') };
  const S = Geo(), F = Geo();
  F.box(0, -.05, -1, 22, .05, 16, C.floor, 2);
  S.box(0, 0, -4.3, 12, 4.8, .2, C.wall, 5).box(0, 0, -4.17, 12, 1.0, .06, C.dado, 5);
  const WX = -5.3, wz0 = -2.4, wz1 = -.6, wy0 = 1.7, wy1 = 3.3;
  S.box(WX, 0, -1.4, .25, wy0, 6, C.wall, 5).box(WX, wy1, -1.4, .25, 4.8 - wy1, 6, C.wall, 5).box(WX, wy0, (-4.4 + wz0) / 2, .25, wy1 - wy0, wz0 + 4.4, C.wall, 5).box(WX, wy0, (wz1 + 1.6) / 2, .25, wy1 - wy0, 1.6 - wz1, C.wall, 5);
  for (let i = 1; i < 5; i++) S.box(WX, wy0, lerp(wz0, wz1, i / 5), .06, wy1 - wy0, .05, C.ink, 9);
  S.box(WX + .1, wy0 - .08, (wz0 + wz1) / 2, .4, .08, wz1 - wz0 + .2, C.woodD, 1);
  for (let r = 0; r < 4; r++) {
    const y = .95 + r * .74; S.box(0, y, -3.8, 9.4, .07, .74, C.wood, 1).box(0, y - .06, -3.45, 9.4, .06, .04, C.woodD, 1);
    for (let i = 0; i < 18; i++) {
      const x = -4.25 + i * .5, kind = (i * 7 + r * 3) % 7, z = -3.72;
      if (kind < 3) { const fill = [C.rice, C.dal, C.turmeric, C.chilli, C.moong][(i + r) % 5];
        S.lathe(x, y + .07, z, [[.13, 0], [.155, .03], [.16, .3], [.13, .36], [.1, .38]], fill, 8, 0, 20).lathe(x, y + .45, z, [[.11, 0], [.115, .05], [.0, .07]], (i + r) % 2 ? C.red : C.steel, (i + r) % 2 ? 0 : 9, 0, 20); }
      else if (kind < 5) S.box(x, y + .07, z, .34, .5, .22, C.rice, 6, 0, lbl((i * 5 + r * 3) % 16));
      else if (kind < 6) S.lathe(x, y + .07, z, [[.12, 0], [.12, .17], [.12, .34], [.11, .36]], C.steel, 9, 0, 24, lbl((i + r * 2) % 16));
      else S.lathe(x, y + .07, z, [[.1, 0], [.16, .06], [.17, .2], [.12, .3], [.06, .34], [.07, .38]], C.jute, 3, 0, 14);
    }
  }
  for (const x of [-4.75, 4.75]) S.box(x, 0, -3.8, .12, 4.0, .76, C.woodD, 1);
  S.box(0, 3.95, -4.12, 7.2, 1.0, .08, C.sign, 6, 0, SIGN);
  S.box(3.4, 2.2, -4.15, .7, .7, .03, C.rice, 6, 0, CAL);
  S.box(0, 0, .8, 6.4, 1.0, 1.3, C.wood, 1).box(0, 1.0, .8, 6.6, .06, 1.42, C.woodD, 1).box(0, .96, 1.52, 6.6, .03, .02, C.brass, 4);
  for (let i = 0; i < 5; i++) S.box(-2.4 + i * 1.2, .16, 1.47, .92, .64, .03, C.woodD, 1).box(-2.4 + i * 1.2, .2, 1.49, .8, .56, .02, C.wood, 1);
  S.box(-1.9, 1.06, .75, .9, .12, .62, C.red).box(-1.9, 1.18, .75, .86, .012, .58, hex('#e8dcc0')).box(-1.9, 1.06, .44, .9, .12, .02, hex('#8a2a1c'));
  S.box(-.75, 1.06, .95, .34, .02, .64, C.ink, 0).box(-.75, 1.082, .95, .3, .004, .58, C.screen, 0, 1);
  const JARS = [[2.25, .65], [2.75, .85], [1.95, 1.05]];
  JARS.forEach(([x, z], i) => S.lathe(x, 1.06, z, [[.15, 0], [.2, .05], [.2, .42], [.14, .5], [.1, .54]], [C.red, C.turmeric, C.moong][i], 8, 0, 28).lathe(x, 1.6, z, [[.11, 0], [.12, .04], [.0, .07]], C.steel, 9, 0, 20));
  S.lathe(-2.9, 1.06, .95, [[.09, 0], [.08, .02], [.11, .12], [.03, .18], [.015, .24]], C.brass, 4, 0, 24);
  for (const [x, z, s, top] of [[-4.0, 2.2, 1, C.rice], [-3.2, 2.7, .9, C.dal], [3.7, 2.4, 1, C.moong], [4.4, 2.0, .85, C.rice]]) {
    S.lathe(x, 0, z, [[.34 * s, 0], [.46 * s, .1], [.5 * s, .45], [.47 * s, .8], [.52 * s, .88], [.5 * s, .92]], C.jute, 3, 0, 28, NONE, false);
    S.lathe(x, .86 * s, z, [[.46 * s, 0], [.3 * s, .05], [.0, .09]], top, 0, 0, 24);
  }
  S.lathe(-4.6, 0, -.2, [[.18, 0], [.26, .1], [.3, .45], [.33, .5], [.31, .55]], C.pot, 0, 0, 24);
  for (let i = 0; i < 52; i++) { const a = i * 2.4, rr = .05 + (i % 7) * .045, y = .55 + (i % 9) * .12; S.leaf(-4.6 + Math.cos(a) * rr, y, -.2 + Math.sin(a) * rr, a, .4 + (i % 5) * .15, .2 + (i % 3) * .05, i % 4 ? C.leaf : hex('#5fa848')); }
  for (const [x, z] of [[.85, .45], [-2.2, -1.2]]) S.box(x, 3.6, z, .012, 1.3, .012, C.ink).lathe(x, 3.32, z, [[.04, 0], [.13, .08], [.14, .18], [.07, .28], [.05, .3]], C.bulb, 0, 2, 24).lathe(x, 3.58, z, [[.07, 0], [.05, .06]], C.steel, 9, 0, 12);
  const PX = .85, PY = 2.18, PZ = .72;
  S.lathe(PX, 1.06, PZ, [[.36, 0], [.36, .04], [.3, .07], [.12, .1], [.08, .2], [.06, .5], [.075, .6], [.05, .7], [.045, PY - 1.18], [.08, PY - 1.12], [.05, PY - 1.05]], C.brass, 4, 0, 32);
  const L = Geo(); for (let i = 0; i < 6; i++) L.lathe(-2.7 + i * .32, 1.5 + Math.sin(i) * .03, .75, [[.07, 0], [.09, .04], [.07, .08]], hex('#2fae6a'), 0, 1, 16);
  // the beam: tapered bar, end finials and hooks, a pointer needle (kaanta) at the centre
  const beam = Geo();
  for (let k = 0; k < 10; k++) { const x0 = -.95 + k * .19, t = 1 - Math.abs(x0 + .095) / 1.0; beam.box(x0 + .095, -.03 - t * .012, 0, .19, .05 + t * .025, .055, C.brass, 4); }
  beam.lathe(0, -.08, 0, [[.05, 0], [.075, .03], [.075, .13], [.05, .16]], C.brassD, 4, 0, 18);
  for (const x of [-1.0, 1.0]) beam.lathe(x, -.04, 0, [[.0, 0], [.045, .02], [.05, .05], [.03, .08], [.012, .1], [.0, .11]], C.brass, 4, 0, 16).box(x, -.11, 0, .012, .08, .012, C.brassD, 4);
  beam.box(0, .05, 0, .016, .34, .012, C.brassD, 4).lathe(0, .38, 0, [[.0, 0], [.022, .01], [.0, .04]], C.red, 0, 0, 10);
  // the dial behind the needle (static, on top of the pillar)
  for (let k = -6; k <= 6; k++) { const a = k * .05, r = .42; S.box(PX + Math.sin(a) * r, PY + Math.cos(a) * r - .02, PZ - .05, .008, k % 3 ? .03 : .05, .008, C.ink, 9); }
  S.lathe(PX, PY + .02, PZ - .055, [[.0, 0], [.03, .0], [.03, .015]], C.brassD, 4, 0, 12);
  // a pan assembly hangs from its hook at (0,0,0): a ring, three chains of links, a rimmed bowl
  const panGeo = () => { const g = Geo();
    g.lathe(0, -.06, 0, [[.035, 0], [.045, .02], [.035, .04]], C.brassD, 4, 0, 14);
    for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832 + .5, ex = Math.cos(a) * .33, ez = Math.sin(a) * .33, n = 16;
      for (let j = 0; j < n; j++) { const u = (j + .5) / n, x = ex * u, z = ez * u, y = -.07 - u * .6; j % 2 ? g.box(x, y - .02, z, .022, .04, .006, C.brassD, 4) : g.box(x, y - .02, z, .006, .04, .022, C.brassD, 4); } }
    g.lathe(0, -.74, 0, [[.0, 0], [.18, .005], [.3, .03], [.36, .065], [.38, .085]], C.brass, 4, 0, 40, NONE, false);
    g.lathe(0, -.66, 0, [[.38, 0], [.395, .008], [.38, .016]], C.brassD, 4, 0, 40, NONE, false);
    return g; };
  const coinG = Geo(); coinG.lathe(0, 0, 0, [[.055, 0], [.058, .004], [.058, .016], [.055, .02]], C.turmeric, 4, 0, 20);
  const parcelG = Geo(); parcelG.box(0, 0, 0, .15, .11, .11, C.red).box(0, .11, 0, .155, .012, .02, hex('#f1d38f')).box(0, .055, .056, .02, .11, .004, hex('#f1d38f'));
  const mS = mesh(S), mF = mesh(F), mL = mesh(L), mB = mesh(beam), mP = mesh(panGeo()), mCoin = mesh(coinG), mParcel = mesh(parcelG);

  // ───── render targets ─────
  const tex = (w, h, ifmt, filter = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, ifmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const fbo = (t, depthRB = null) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (depthRB) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRB); return f; };
  const SM = 2048, shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  const shFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0);
  let T = null;
  function buildTargets(w, h) {
    if (!hdr) return;
    const RB = (ww, hh, fmt, samples = 0) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); samples ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, ww, hh) : gl.renderbufferStorage(gl.RENDERBUFFER, fmt, ww, hh); return r; };
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    const msF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, msF); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, RB(w, h, gl.RGBA16F, samples)); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, RB(w, h, gl.DEPTH_COMPONENT24, samples));
    const sceneT = tex(w, h, gl.RGBA16F), sceneF = fbo(sceneT);
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1), qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2);
    const reflT = tex(hw, hh, gl.RGBA16F), reflF = fbo(reflT, RB(hw, hh, gl.DEPTH_COMPONENT24));
    const aoT = tex(hw, hh, gl.RGBA8), aoF = fbo(aoT), volT = tex(qw, qh, gl.RGBA16F), volF = fbo(volT);
    const B = []; let bw = hw, bh = hh; for (let i = 0; i < 5; i++) { const t = tex(bw, bh, gl.RGBA16F); B.push({ t, f: fbo(t), w: bw, h: bh }); bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1); }
    T = { w, h, hw, hh, qw, qh, msF, sceneT, sceneF, reflT, reflF, aoT, aoF, volT, volF, B };
  }

  const KEYS = [
    [[2.0, 2.7, 5.6], [-1.15, 1.65, 0]],
    [[-0.4, 2.1, 2.6], [-1.1, 1.1, 0.6]],
    [[-1.2, 2.5, 1.4], [-1.6, 2.0, -3.7]],
    [[3.0, 2.75, 4.3], [0.7, 1.72, 0.5]],
    [[-1.4, 2.4, 2.2], [-1.9, 1.15, 0.7]],
    [[0.2, 3.2, 7.2], [0.2, 1.4, -1]],
  ];
  const DOCK = [[0.1, 2.3, 3.8], [0.8, 1.78, 0.72]];
  let prog = 0, target = 0, tilt = 0, tiltV = 0, mx = 0, my = 0, act4 = 0, glow = 0, raf = 0, visible = true, hour = 8.6, hourT = 8.6, t0 = performance.now();
  // weighing physics: beam angle θ (spring-damped toward the torque balance), pans swing as pendulums, items drop in
  let theta = 0, thetaV = 0, swingL = 0, swingLV = 0, swingR = 0, swingRV = 0, docked = 0, dockT = 0, paused = false;
  const items = { L: [], R: [] }, SLOTS = [[-.09, -.04], [.1, .05], [-.02, .12], [.12, -.1], [-.13, .09], [0, -.13], [.05, .02], [-.07, -.12], [.14, .12]];
  const fillTo = (side, n, kind) => { const a = items[side]; while (a.length < n) { const s0 = SLOTS[a.length % SLOTS.length], layer = Math.floor(a.length / SLOTS.length); a.push({ kind, x: s0[0], z: s0[1], y: -.7 + layer * (kind === 'coin' ? .02 : .11), vy: 0, rest: -.7 + layer * (kind === 'coin' ? .02 : .11), rot: Math.random() * 6 }); } while (a.length > n) a.pop(); };
  const ren = (gl.getExtension('WEBGL_debug_renderer_info') && gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)) || '';
  const weakGPU = /intel|uhd|iris|mali|adreno|powervr|swiftshader|llvmpipe|microsoft basic/i.test(ren) && !/apple/i.test(ren);
  let q = weakGPU ? 1 : 3, frames = 0, msAcc = 0, last = performance.now(), budget = weakGPU ? 0.75e6 : 1.3e6;
  function resize() { const cw = canvas.clientWidth, ch = canvas.clientHeight, sc = Math.min(Math.min(1.25, devicePixelRatio || 1), Math.sqrt(budget / Math.max(1, cw * ch)));
    const w = Math.max(2, Math.round(cw * sc)), h = Math.max(2, Math.round(ch * sc)); if (canvas.width === w && canvas.height === h && (T || !hdr)) return; canvas.width = w; canvas.height = h; buildTargets(w, h); }
  addEventListener('resize', resize); resize(); new ResizeObserver(() => resize()).observe(canvas);
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible && !raf) loop(); });
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting && !document.hidden; if (visible && !raf) loop(); }); io.observe(canvas);

  const drawM = (pr, m, model) => { gl.uniformMatrix4fv(pr.u('uModel'), false, model); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); };
  const full = () => { gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  function lightFor(hr) {
    const k = clamp((hr - 6.2) / 4, 0, 1), elev = lerp(.14, .6, k);
    return { dir: norm([-Math.cos(elev) * .92, Math.sin(elev), .28]), col: [lerp(3.6, 3.0, k), lerp(1.6, 2.55, k), lerp(.6, 1.95, k)],
      sky: [lerp(.15, .24, k), lerp(.14, .235, k), lerp(.17, .25, k)], ground: [lerp(.12, .17, k), lerp(.09, .14, k), lerp(.07, .11, k)], fog: [lerp(.3, .4, k), lerp(.21, .34, k), lerp(.15, .28, k)],
      exposure: lerp(1.0, .86, k), dens: lerp(.07, .04, k) };
  }
  let lastAnchors = null;
  function frame() {
    const now = performance.now(), time = (now - t0) / 1000;
    const dtms = now - last; last = now; if (dtms < 200) { msAcc += dtms; frames++; } if (frames >= 20) { const avg = msAcc / frames; if (avg > 30) { if (q > 0) q--; else if (budget > .35e6) { budget *= .7; resize(); } } frames = 0; msAcc = 0; }
    prog = lerp(prog, target, .07); hour = lerp(hour, hourT, .03);
    const i = clamp(Math.floor(prog), 0, KEYS.length - 2), u = ease(clamp(prog - i, 0, 1)), A = KEYS[i], B = KEYS[i + 1];
    let eye = [0, 1, 2].map(k => lerp(A[0][k], B[0][k], u) + (k === 0 ? mx * .25 : k === 1 ? -my * .12 : 0)), tgt = [0, 1, 2].map(k => lerp(A[1][k], B[1][k], u));
    if (docked > .001) { eye = eye.map((v, k) => lerp(v, DOCK[0][k] + (k === 0 ? Math.sin(time * .3) * .15 : 0), docked)); tgt = tgt.map((v, k) => lerp(v, DOCK[1][k], docked)); }
    const dt = Math.min(.05, Math.max(.001, dtms / 1000));
    if (!items.init) { const b = balance(); fillTo('L', clamp(Math.round(3 + b * 2.2), 1, 9), 'parcel'); fillTo('R', clamp(Math.round(5 - b * 3.5), 1, 9), 'coin'); items.init = true; }
    const mL = items.L.reduce((s0, it) => s0 + (it.vy === 0 ? 1 : 0), 0) * 1.6, mR = items.R.reduce((s0, it) => s0 + (it.vy === 0 ? 1 : 0), 0) * .9;
    const eq = clamp((mL - mR) * .045, -.28, .28) + mx * .04;
    const acc = 18 * (eq - theta) - 3.2 * thetaV; thetaV += acc * dt; theta += thetaV * dt; tilt = theta;
    swingLV += (-26 * swingL - 1.6 * swingLV - acc * .35) * dt; swingL += swingLV * dt; swingRV += (-26 * swingR - 1.6 * swingRV - acc * .35) * dt; swingR += swingRV * dt;
    for (const side of ['L', 'R']) for (const it of items[side]) if (it.vy !== 0 || it.y > it.rest) { it.vy -= 9.8 * dt; it.y += it.vy * dt; if (it.y <= it.rest) { it.y = it.rest; const imp = Math.abs(it.vy); it.vy = imp > .9 ? imp * .25 : 0; thetaV += (side === 'L' ? 1 : -1) * imp * .35; if (side === 'L') swingLV += imp * .6; else swingRV -= imp * .6; } }
    docked += (dockT - docked) * Math.min(1, dt * 4);
    act4 = lerp(act4, Math.abs(prog - 4) < .6 ? 1 : 0, .08); glow = Math.max(0, glow - .02);
    const W = canvas.width, H = canvas.height, VP = M.mul(M.persp(.72, W / H, .1, 60), M.look(eye, tgt));
    const LT = lightFor(hour), lc = [-0.5, 1.6, -1.0], LV = M.mul(M.ortho(-7.5, 7.5, -6, 6, .1, 30), M.look([lc[0] + LT.dir[0] * 14, lc[1] + LT.dir[1] * 14, lc[2] + LT.dir[2] * 14], lc));
    const bm = M.mul(M.tr(PX, PY, PZ), M.rz(tilt)), ends = [-1.0, 1.0].map(x => [PX + Math.cos(tilt) * x, PY + Math.sin(tilt) * x - .14, PZ]);
    const pL = M.mul(M.tr(...ends[0]), M.rz(swingL)), pR = M.mul(M.tr(...ends[1]), M.rz(swingR));
    const I = M.tr(0, 0, 0), objects = [[mS, I], [mB, bm], [mP, pL], [mP, pR]];
    for (const it of items.L) objects.push([mParcel, M.mul(pL, M.mul(M.tr(it.x, it.y, it.z), M.ry ? M.ry(it.rot) : I))]);
    for (const it of items.R) objects.push([mCoin, M.mul(pR, M.tr(it.x, it.y, it.z))]);
    if (act4 > .02) objects.push([mL, M.tr(0, (1 - act4) * -.6, 0)]);
    gl.enable(gl.DEPTH_TEST);
    // 1) shadow map
    gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(P.depth.p); gl.uniformMatrix4fv(P.depth.u('uVP'), false, LV);
    gl.disable(gl.CULL_FACE); objects.forEach(([m, mm]) => drawM(P.depth, m, mm));
    const sc = P.scene, setScene = (vp, lite) => {
      gl.useProgram(sc.p); gl.uniformMatrix4fv(sc.u('uVP'), false, vp); gl.uniformMatrix4fv(sc.u('uLightVP'), false, LV); gl.uniform3fv(sc.u('uCam'), eye);
      gl.uniform3fv(sc.u('uSun'), LT.dir); gl.uniform3fv(sc.u('uSunCol'), LT.col); gl.uniform3fv(sc.u('uSky'), LT.sky); gl.uniform3fv(sc.u('uGround'), LT.ground); gl.uniform3fv(sc.u('uFogCol'), LT.fog);
      gl.uniform3fv(sc.u('uBulb'), [.85, 3.25, .45]); gl.uniform3fv(sc.u('uBulbCol'), [1.8, 1.2, .62]); gl.uniform1f(sc.u('uTime'), time); gl.uniform1f(sc.u('uGlow'), glow); gl.uniform1f(sc.u('uFog'), .009);
      gl.uniform1f(sc.u('uLite'), lite); gl.uniform1f(sc.u('uExposure'), LT.exposure); gl.uniform2fv(sc.u('uJars'), JARS.flat()); gl.uniform2f(sc.u('uRes'), W, H);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.uniform1i(sc.u('uShadow'), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atlasTex); gl.uniform1i(sc.u('uAtlas'), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, T ? T.reflT : atlasTex); gl.uniform1i(sc.u('uRefl'), 2);
    };
    if (!hdr) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(.9, .85, .78, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      setScene(VP, 1); gl.uniform1f(sc.u('uFloor'), 0); gl.uniform1f(sc.u('uReflOn'), 0); objects.forEach(([m, mm]) => drawM(sc, m, mm)); gl.uniform1f(sc.u('uFloor'), 1); drawM(sc, mF, I);
    } else {
      if (q >= 1) {   // 2) planar reflection, half size
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.reflF); gl.viewport(0, 0, T.hw, T.hh); gl.clearColor(.5, .45, .4, 50); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
        gl.useProgram(sc.p); setScene(VP, 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
        gl.uniform1f(sc.u('uFloor'), 0); gl.uniform1f(sc.u('uReflOn'), 0);
        const mir = M.sc(1, -1, 1); objects.forEach(([m, mm]) => drawM(sc, m, M.mul(mir, mm)));
      }
      // 3) scene, HDR, MSAA, view distance in alpha
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.msF); gl.viewport(0, 0, W, H); gl.clearColor(.55, .48, .4, 60); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      setScene(VP, 0); gl.uniform1f(sc.u('uFloor'), 0); gl.uniform1f(sc.u('uReflOn'), 0); objects.forEach(([m, mm]) => drawM(sc, m, mm));
      gl.uniform1f(sc.u('uFloor'), 1); gl.uniform1f(sc.u('uReflOn'), q >= 1 ? 1 : 0); drawM(sc, mF, I);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.msF); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.sceneF); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.disable(gl.DEPTH_TEST);
      const invVP = M.inv(VP), bindT = (pr, name, t, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(pr.u(name), unit); };
      if (q >= 3) { gl.bindFramebuffer(gl.FRAMEBUFFER, T.aoF); gl.viewport(0, 0, T.hw, T.hh); gl.useProgram(P.ao.p); bindT(P.ao, 'uScene', T.sceneT, 0);
        gl.uniformMatrix4fv(P.ao.u('uInvVP'), false, invVP); gl.uniform3fv(P.ao.u('uCam'), eye); gl.uniform2f(P.ao.u('uTexel'), 1 / T.hw, 1 / T.hh); full(); }
      if (q >= 2) { gl.bindFramebuffer(gl.FRAMEBUFFER, T.volF); gl.viewport(0, 0, T.qw, T.qh); gl.useProgram(P.vol.p); bindT(P.vol, 'uScene', T.sceneT, 0); bindT(P.vol, 'uShadow', shTex, 1);
        gl.uniformMatrix4fv(P.vol.u('uInvVP'), false, invVP); gl.uniformMatrix4fv(P.vol.u('uLightVP'), false, LV); gl.uniform3fv(P.vol.u('uCam'), eye); gl.uniform3fv(P.vol.u('uSun'), LT.dir); gl.uniform3fv(P.vol.u('uSunCol'), LT.col);
        gl.uniform1f(P.vol.u('uTime'), time); gl.uniform1f(P.vol.u('uDens'), LT.dens); full(); }
      gl.useProgram(P.bright.p); gl.bindFramebuffer(gl.FRAMEBUFFER, T.B[0].f); gl.viewport(0, 0, T.B[0].w, T.B[0].h); bindT(P.bright, 'uSrc', T.sceneT, 0); full();
      gl.useProgram(P.down.p); for (let k = 1; k < 5; k++) { const s = T.B[k - 1], d = T.B[k]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); bindT(P.down, 'uSrc', s.t, 0); gl.uniform2f(P.down.u('uTexel'), 1 / s.w, 1 / s.h); full(); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); const cp = P.comp; gl.useProgram(cp.p);
      bindT(cp, 'uScene', T.sceneT, 0); bindT(cp, 'uAO', T.aoT, 1); bindT(cp, 'uVol', T.volT, 2); T.B.forEach((b, k) => bindT(cp, 'uB' + k, b.t, 3 + k));
      gl.uniform2f(cp.u('uTexel'), 1 / T.hw, 1 / T.hh); gl.uniform1f(cp.u('uExposure'), LT.exposure); gl.uniform1f(cp.u('uAOOn'), q >= 3 ? 1 : 0); gl.uniform1f(cp.u('uVolOn'), q >= 2 ? 1 : 0); gl.uniform1f(cp.u('uTime'), time % 10); full();
    }
    const projP = p => { const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
      return [(x / w * .5 + .5) * canvas.clientWidth, (1 - (y / w * .5 + .5)) * canvas.clientHeight]; };
    lastAnchors = { left: projP([ends[0][0], ends[0][1] - .85, PZ]), right: projP([ends[1][0], ends[1][1] - .85, PZ]), tilt };
    api.onFrame?.(lastAnchors);
  }
  function loop() { raf = 0; if (!visible || paused) return; try { frame(); } catch (e) { console.warn(e); return; } raf = requestAnimationFrame(loop); }
  const api = {
    setProgress(p) { target = clamp(p, 0, KEYS.length - 1); },
    setHour(h, instant = false) { hourT = h; if (instant) hour = h; },
    pulse() { glow = 1; },
    drop(kind) { const side = kind === 'payment' ? 'R' : 'L', a = items[side]; const s0 = SLOTS[a.length % SLOTS.length], layer = Math.floor(a.length / SLOTS.length), rest = -.7 + layer * (side === 'R' ? .02 : .11);
      a.push({ kind: side === 'R' ? 'coin' : 'parcel', x: s0[0], z: s0[1], y: rest + 1.1, vy: -.01, rest, rot: Math.random() * 6 });
      if (a.length > 12) { a.shift(); a.forEach((x, i) => { const sl = SLOTS[i % SLOTS.length], ly = Math.floor(i / SLOTS.length); x.x = sl[0]; x.z = sl[1]; x.rest = -.7 + ly * (side === 'R' ? .02 : .11); if (x.vy === 0) x.y = x.rest; }); } },
    dock(on) { dockT = on ? 1 : 0; },
    pause(p) { paused = p; if (!p && !raf) { last = performance.now(); loop(); } },
    renderOnce() { frame(); },
    quality: () => q, setQuality(v) { q = v; }, hdr,
    onFrame: null,
  };
  loop();
  return api;
}
