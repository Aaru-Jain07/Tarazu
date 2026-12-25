// Procedural sound, no audio files: a shutter rattle, a soft dholak-style beat, a brass "ting" for the scale.
let ctx = null, bus = null, muted = (() => { try { return localStorage.getItem('tarazu_mute') === '1'; } catch { return false; } })();
let noiseBuf = null, adBus = null, out = null; // out: where the next sound is sent (the ad has its own channel, so skipping can silence it)
export function unlock() {
  if (ctx) { ctx.resume?.(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC(); bus = ctx.createGain(); bus.gain.value = muted ? 0 : .7;
  const comp = ctx.createDynamicsCompressor(); bus.connect(comp); comp.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  document.addEventListener('visibilitychange', () => { document.hidden ? ctx.suspend() : ctx.resume(); });
  return ctx;
}
export const ready = () => !!ctx && !muted;
export function setMuted(m) { muted = m; try { localStorage.setItem('tarazu_mute', m ? '1' : '0'); } catch {} if (bus) bus.gain.value = m ? 0 : .7; }
export const isMuted = () => muted;
const env = (g, t, a, peak, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
function noise(t, dur, type, f, q, peak) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); env(g, t, .004, peak, dur); s.connect(b).connect(g).connect(out || bus); s.start(t); s.stop(t + dur + .05); }
function tone(t, f0, f1, dur, type, peak) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, .005, peak, dur); o.connect(g).connect(out || bus); o.start(t); o.stop(t + dur + .05); }
export const SFX = {
  // the shutter going up: dozens of slat clatters, rising
  shutter(t = ctx?.currentTime) { if (!ctx) return; for (let i = 0; i < 34; i++) { const tt = t + i * .045 + Math.random() * .012; noise(tt, .05, 'bandpass', 1800 + i * 40 + Math.random() * 600, 4, .25); } noise(t + 1.55, .25, 'lowpass', 300, 1, .5); },
  dha(t) { tone(t, 140, 52, .32, 'sine', .9); noise(t, .06, 'bandpass', 900, 2, .2); },               // bass stroke
  na(t) { tone(t, 520, 380, .12, 'triangle', .25); noise(t, .03, 'highpass', 4000, 1, .15); },        // treble stroke
  ting(t = ctx?.currentTime) { if (!ctx) return; [1, 2.76, 5.4].forEach((m, i) => tone(t, 880 * m, 0, 1.6 - i * .4, 'sine', .22 / (i + 1))); },   // brass bell
  tick() { if (ready()) tone(ctx.currentTime, 1200, 900, .05, 'square', .05); },
  save() { if (ready()) { const t = ctx.currentTime; tone(t, 660, 0, .18, 'triangle', .2); tone(t + .09, 990, 0, .4, 'sine', .18); } },
  warn() { if (ready()) { const t = ctx.currentTime; tone(t, 300, 220, .25, 'sawtooth', .08); } },
};
// everything the ad plays goes through its own channel; stopAd() silences what is already queued
export function adSound(play) { if (!ctx) return; if (!adBus) { adBus = ctx.createGain(); adBus.connect(bus); } out = adBus; try { play(); } finally { out = null; } }
export function stopAd(fade = .25) { if (!adBus) return; const g = adBus, t = ctx.currentTime; adBus = null; g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade); setTimeout(() => g.disconnect(), fade * 1000 + 60); }
// the ad's score: a dholak-style keherwa loop at 104 BPM, synced to the cuts by the caller's clock
export const BPM = 104, BEAT = 60 / BPM;
export function score(startAt, beats) {
  if (!ctx) return;
  const pat = ['dha', 'na', 'na', 'dha', 'na', 'dha', 'na', 'na'];
  for (let b = 0; b < beats; b++) { const t = startAt + b * BEAT / 2; if (t < ctx.currentTime) continue; SFX[pat[b % 8]](t); }
}
