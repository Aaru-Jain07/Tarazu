// The 3D kirana counter and its brass tarazu (the signature element), raw WebGL2, one rAF loop.
// The beam tips with the shop's real balance (udhaar given vs paid back) and leans toward the cursor.
// Scroll drives the camera through the acts. With WebGL off, the page works without it.

const lerp = (a, b, u) => a + (b - a) * u, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

// ───────── tiny matrix kit ─────────
const M = {
  persp(f, a, n, fr) { const t = 1 / Math.tan(f / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]; },
  look(e, c, u = [0, 1, 0]) {
    const z = norm(sub(e, c)), x = norm(cross(u, z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1];
  },
  mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
  tr(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  id() { return M.tr(0, 0, 0); },
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ───────── geometry: pos3 nrm3 col3 mat1 emis1 ─────────
function Geo() {
  const V = [];
  const P = (p, n, c, m, e) => V.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m, e);
  const quad = (a, b, c, d, n, col, m, e) => { P(a, n, col, m, e); P(b, n, col, m, e); P(c, n, col, m, e); P(a, n, col, m, e); P(c, n, col, m, e); P(d, n, col, m, e); };
  const G = {
    V,
    box(x, y, z, w, h, d, col, m = 0, e = 0) {
      const a = x - w / 2, b = x + w / 2, f = z - d / 2, k = z + d / 2, t = y + h;
      quad([a, t, f], [a, t, k], [b, t, k], [b, t, f], [0, 1, 0], col, m, e);
      quad([a, y, k], [b, y, k], [b, t, k], [a, t, k], [0, 0, 1], col, m, e);
      quad([b, y, f], [a, y, f], [a, t, f], [b, t, f], [0, 0, -1], col, m, e);
      quad([b, y, k], [b, y, f], [b, t, f], [b, t, k], [1, 0, 0], col, m, e);
      quad([a, y, f], [a, y, k], [a, t, k], [a, t, f], [-1, 0, 0], col, m, e);
      return G;
    },
    cyl(x, y, z, r, h, col, m = 0, e = 0, seg = 24, r2 = null) {
      const R2 = r2 ?? r;
      for (let i = 0; i < seg; i++) {
        const a0 = i / seg * 6.2832, a1 = (i + 1) / seg * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
        quad([x + c0 * r, y, z + s0 * r], [x + c0 * R2, y + h, z + s0 * R2], [x + c1 * R2, y + h, z + s1 * R2], [x + c1 * r, y, z + s1 * r], norm([c0 + c1, 0, s0 + s1]), col, m, e);
        P([x, y + h, z], [0, 1, 0], col, m, e); P([x + c1 * R2, y + h, z + s1 * R2], [0, 1, 0], col, m, e); P([x + c0 * R2, y + h, z + s0 * R2], [0, 1, 0], col, m, e);
        P([x, y, z], [0, -1, 0], col, m, e); P([x + c0 * r, y, z + s0 * r], [0, -1, 0], col, m, e); P([x + c1 * r, y, z + s1 * r], [0, -1, 0], col, m, e);
      }
      return G;
    },
    // a sack: a slightly bulging cylinder with a tied neck
    sack(x, z, r, h, col) { G.cyl(x, 0, z, r * .92, h * .55, col, 3, 0, 18, r); G.cyl(x, h * .55, z, r, h * .35, col, 3, 0, 18, r * .55); G.cyl(x, h * .9, z, r * .35, h * .12, col.map(v => v * .8), 3, 0, 12, r * .2); return G; },
  };
  return G;
}

const VS = `#version 300 es
in vec3 aP; in vec3 aN; in vec3 aC; in float aM; in float aE; uniform mat4 uVP, uModel;
out vec3 vW, vN, vC; out float vM, vE;
void main(){ vec4 w = uModel * vec4(aP,1.); vW = w.xyz; vN = mat3(uModel) * aN; vC = aC; vM = aM; vE = aE; gl_Position = uVP * w; }`;
const FS = `#version 300 es
precision highp float;
uniform vec3 uCam, uSun, uBg; uniform float uTime, uGlow; in vec3 vW, vN, vC; in float vM, vE; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 n = normalize(vN), c = vC, v = normalize(uCam - vW);
  float spec = 0.;
  if (vM > .5 && vM < 1.5) { c *= .82 + .3 * n2(vec2(vW.x * 1.5, vW.y * 22.) + vW.z * 3.); }                              // wood grain
  else if (vM > 1.5 && vM < 2.5) { vec2 g = fract(vW.xz / .6); c *= (.9 + .12 * n2(vW.xz * 4.)) * (1. - .22 * step(.96, max(g.x, g.y))); } // floor tiles
  else if (vM > 2.5 && vM < 3.5) { c *= .85 + .25 * n2(vW.xz * 18. + vW.y * 9.); }                                          // jute sack weave
  else if (vM > 3.5 && vM < 4.5) { spec = 1.; }                                                                              // brass
  else if (vM > 4.5) { c *= .92 + .1 * n2(vW.xy * 3.); }                                                                     // painted wall
  float ndl = max(dot(n, uSun), 0.);
  vec3 amb = mix(vec3(.55,.5,.45), vec3(.92,.9,.86), n.y * .5 + .5);
  vec3 col = c * (amb * .62 + vec3(1.,.9,.74) * ndl * .7);
  vec3 hv = normalize(uSun + v); float fr = pow(1. - max(dot(n, v), 0.), 4.);
  col += spec * (vec3(1.,.82,.45) * pow(max(dot(n, hv), 0.), 40.) * 1.2 + vec3(.9,.7,.35) * fr * .6 + c * .15);
  if (vE > .5) col = mix(col, vC * 1.35, .85) + vC * uGlow * .25 * (.5 + .5 * sin(uTime * 3.));
  float d = length(uCam - vW); col = mix(col, uBg, clamp((d - 6.) / 16., 0., .75));
  col = col / (col + vec3(.85)) * 1.85;                                                                                     // soft filmic curve
  o = vec4(pow(col, vec3(.95)), 1.);
}`;

export function createScene(canvas, { balance = () => 0 } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) throw new Error('no webgl2');
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  const U = n => gl.getUniformLocation(pr, n);
  const mesh = G => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(G.V), gl.STATIC_DRAW);
    [['aP', 3, 0], ['aN', 3, 3], ['aC', 3, 6], ['aM', 1, 9], ['aE', 1, 10]].forEach(([n, s, off]) => { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 44, off * 4); });
    return { vao, n: G.V.length / 11 };
  };

  // palette (light, warm)
  const C = { wood: hex('#9a6a3a'), woodD: hex('#6f4a26'), wall: hex('#f3e6cf'), wall2: hex('#e9d6b4'), floor: hex('#d8cbb5'), brass: hex('#c99a3c'), brassD: hex('#a77a25'),
    red: hex('#c8412b'), leaf: hex('#1e7a4c'), turmeric: hex('#e3a51c'), rice: hex('#f4efe4'), dal: hex('#e6b03a'), chilli: hex('#b8341f'), blue: hex('#2f5d9e'), ink: hex('#232634'), jute: hex('#c9a46b'), cream: hex('#fbf6ee'), screen: hex('#7fe0b0') };

  // static shop
  const S = Geo();
  S.box(0, -0.05, -1, 20, .05, 14, C.floor, 2);                                    // floor
  S.box(0, 0, -4.2, 14, 4.6, .2, C.wall, 5); S.box(0, 0, -4.05, 14, 1.0, .05, C.wall2, 5);                    // back wall + dado
  for (let r = 0; r < 4; r++) {                                                    // shelves with stock
    const y = .9 + r * .78; S.box(0, y, -3.75, 9, .06, .7, C.wood, 1);
    for (let i = 0; i < 18; i++) {
      const x = -4.2 + i * .5, kind = (i * 7 + r * 3) % 6;
      if (kind < 2) S.cyl(x, y + .06, -3.7, .16, .42, [C.rice, C.dal, C.turmeric, C.chilli][(i + r) % 4], 0, 0, 16).cyl(x, y + .48, -3.7, .17, .06, C.red, 0, 0, 16);   // jars with lids
      else if (kind < 4) S.box(x, y + .06, -3.72, .34, .5, .2, [C.blue, C.red, C.leaf, C.turmeric][(i * 3 + r) % 4]);                                  // packets
      else S.box(x, y + .06, -3.7, .3, .3, .3, [C.jute, C.rice, C.leaf][(i + r) % 3]);
    }
  }
  const shadow = hex('#bfae93'); S.box(0, -.04, 1.75, 6.9, .045, .9, shadow, 2).box(0, -.04, -3.2, 9.4, .045, .6, shadow, 2);   // contact shadows
  S.box(.85, 1.061, .72, .8, .001, .6, hex('#7a5530'), 1);
  for (const x of [-4.6, 4.6]) S.box(x, 0, -3.75, .12, 4.1, .72, C.woodD, 1);
  S.box(0, 0, .8, 6.4, 1.0, 1.3, C.wood, 1); S.box(0, 1.0, .8, 6.6, .06, 1.42, C.woodD, 1); S.box(0, .1, 1.46, 6.2, .8, .02, C.woodD, 1);   // counter
  for (let i = 0; i < 5; i++) S.box(-2.4 + i * 1.2, .18, 1.47, .9, .62, .02, C.wood, 1);
  S.box(-1.9, 1.06, .75, .9, .12, .62, C.red).box(-1.9, 1.18, .75, .86, .01, .58, C.rice);        // the bahi (red ledger)
  S.box(-.75, 1.06, .95, .34, .02, .64, C.ink).box(-.75, 1.08, .95, .3, .005, .58, C.screen, 0, 1); // phone
  S.cyl(2.3, 1.06, .7, .22, .5, C.rice, 0, 0, 20).cyl(2.3, 1.56, .7, .23, .06, C.red, 0, 0, 20);  // toffee jar
  for (const [x, z, r, h, c] of [[-3.9, 2.2, .45, 1.1, C.jute], [-3.1, 2.6, .4, .95, C.jute], [3.6, 2.4, .42, 1.0, C.jute], [4.3, 2.0, .38, .9, C.rice]]) S.sack(x, z, r, h, c);
  S.cyl(0.8, 3.65, 0.4, .015, .9, C.ink, 0, 0, 6).cyl(0.8, 3.45, 0.4, .14, .22, hex('#ffe7a8'), 0, 1, 18, .05);   // hanging bulb
  // scale base and pillar (static)
  const PX = .85, PY = 2.18, PZ = .72;
  S.cyl(PX, 1.06, PZ, .34, .08, C.brassD, 4).cyl(PX, 1.14, PZ, .07, PY - 1.18, C.brass, 4, 0, 16, .045).cyl(PX, PY - .05, PZ, .07, .1, C.brassD, 4);
  // hash-chain links that glow over the bahi in act 4
  const L = Geo(); for (let i = 0; i < 6; i++) L.box(-2.7 + i * .32, 1.55 + Math.sin(i) * .03, .75, .2, .08, .08, C.leaf, 0, 1);
  // moving parts
  const beam = Geo(); beam.box(0, -.03, 0, 1.9, .06, .07, C.brass, 4).cyl(0, -.06, 0, .06, .12, C.brassD, 4).cyl(-.95, -.05, 0, .035, .1, C.brassD, 4).cyl(.95, -.05, 0, .035, .1, C.brassD, 4);
  const pan = (fill) => { const g = Geo(); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.2832; g.box(Math.cos(a) * .2, -.62, Math.sin(a) * .2, .012, .62, .012, C.brassD, 4); }
    g.cyl(0, -.7, 0, .34, .05, C.brass, 4, 0, 28, .38); if (fill) fill(g); return g; };
  const panL = pan(g => { g.box(0, -.65, -.08, .14, .16, .1, C.red); for (let i = 0; i < 2; i++) g.box(-.14 + i * .28, -.65, .05, .12, .1, .08, C.red); });   // udhaar: red parcels
  const panR = pan(g => { for (let i = 0; i < 6; i++) g.cyl(-.12 + (i % 3) * .12, -.65 + Math.floor(i / 3) * .025, -.05 + (i % 2) * .1, .05, .02, C.turmeric, 4, 0, 14); });  // jama: coins
  // offset the pan geometry so its hook sits at y=0
  const offY = (G, dy) => { for (let i = 1; i < G.V.length; i += 11) G.V[i] += dy; return G; };
  const mS = mesh(S), mL = mesh(L), mB = mesh(beam), mPL = mesh(offY(panL, 0)), mPR = mesh(offY(panR, 0));

  // camera keys per act: [eye, target]
  const KEYS = [
    [[2.0, 2.7, 5.6], [-1.15, 1.65, 0]],   // hero: scale sits right of the copy
    [[-0.4, 2.1, 2.6], [-1.1, 1.1, 0.6]],  // 1 bolo: phone + bahi
    [[-1.2, 2.5, 1.4], [-1.6, 2.0, -3.7]], // 2 stock: shelves
    [[1.7, 2.3, 2.3], [0.85, 1.75, 0.7]],  // 3 bharosa: the scale
    [[-1.4, 2.4, 2.2], [-1.9, 1.15, 0.7]], // 4 pakka: the bahi + chain
    [[0.2, 3.2, 7.2], [0.2, 1.4, -1]],     // after: wide
  ];
  let prog = 0, target = 0, tilt = 0, tiltV = 0, mx = 0, my = 0, act4 = 0, glow = 0, raf = 0, visible = true, t0 = performance.now();
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); gl.viewport(0, 0, canvas.width, canvas.height); }
  addEventListener('resize', resize); resize();
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible && !raf) loop(); });
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting && !document.hidden; if (visible && !raf) loop(); }); io.observe(canvas);

  const bg = hex('#fbf6ee');
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  const draw = (m, model) => { gl.uniformMatrix4fv(U('uModel'), false, model); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); };
  let lastAnchors = null;
  function frame() {
    const now = performance.now(), time = (now - t0) / 1000;
    prog = lerp(prog, target, .07);
    const i = clamp(Math.floor(prog), 0, KEYS.length - 2), u = ease(clamp(prog - i, 0, 1));
    const A = KEYS[i], B = KEYS[i + 1];
    const eye = [0, 1, 2].map(k => lerp(A[0][k], B[0][k], u) + (k === 0 ? mx * .25 : k === 1 ? -my * .12 : 0)), tgt = [0, 1, 2].map(k => lerp(A[1][k], B[1][k], u));
    // the beam: real balance + a lean toward the cursor, sprung
    const want = clamp(balance() * .55, -.32, .32) + mx * .07;
    tiltV += (want - tilt) * .06; tiltV *= .86; tilt += tiltV;
    act4 = lerp(act4, Math.abs(prog - 4) < .6 ? 1 : 0, .08); glow = Math.max(0, glow - .02);
    const w = canvas.width, h = canvas.height, VP = M.mul(M.persp(.72, w / h, .1, 60), M.look(eye, tgt));
    gl.clearColor(...bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(pr); gl.uniformMatrix4fv(U('uVP'), false, VP); gl.uniform3fv(U('uCam'), eye); gl.uniform3fv(U('uSun'), norm([.5, .9, .6])); gl.uniform3fv(U('uBg'), bg);
    gl.uniform1f(U('uTime'), time); gl.uniform1f(U('uGlow'), glow);
    draw(mS, M.id());
    if (act4 > .02) draw(mL, M.mul(M.tr(0, (1 - act4) * -.6, 0), M.id()));
    const pivot = M.tr(PX, PY, PZ), bm = M.mul(pivot, M.rz(tilt));
    draw(mB, bm);
    const ends = [-.95, .95].map(x => [PX + Math.cos(tilt) * x, PY + Math.sin(tilt) * x - .05, PZ]);
    const sway = Math.sin(time * 1.3) * .01;
    draw(mPL, M.mul(M.tr(...ends[0]), M.rz(sway))); draw(mPR, M.mul(M.tr(...ends[1]), M.rz(-sway)));
    // screen positions of the two pans for the HTML labels
    const proj = p => { const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], ww = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
      return [(x / ww * .5 + .5) * canvas.clientWidth, (1 - (y / ww * .5 + .5)) * canvas.clientHeight]; };
    lastAnchors = { left: proj([ends[0][0], ends[0][1] - .75, PZ]), right: proj([ends[1][0], ends[1][1] - .75, PZ]), tilt };
    api.onFrame?.(lastAnchors);
  }
  function loop() { raf = 0; if (!visible) return; try { frame(); } catch (e) { console.warn(e); return; } raf = requestAnimationFrame(loop); }
  const api = {
    setProgress(p) { target = clamp(p, 0, KEYS.length - 1); },
    pulse() { glow = 1; tiltV += (Math.random() - .5) * .08; },
    renderOnce() { frame(); },
    anchors: () => lastAnchors,
    onFrame: null,
  };
  loop();
  return api;
}
