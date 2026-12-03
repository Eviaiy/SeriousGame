// Shared procedural synth (extracted from make-audio.mjs).
import fs from 'node:fs';
export function mixer(TOTAL) {
const SR = 48000, N = Math.ceil(TOTAL * SR);
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const TAU = Math.PI * 2;

function env(i, n, a, r) { const t = i / SR, d = n / SR; return Math.min(1, a ? t / a : 1, r ? (d - t) / r : 1); }
function put(i, v, pan = 0) { if (i < 0 || i >= N) return; L[i] += v * (1 - Math.max(0, pan)); R[i] += v * (1 + Math.min(0, pan)); }

function tone(t, dur, f, amp, {f2 = f, a = 0.005, r = 0.1, type = 'sine', pan = 0, decay = 0} = {}) {
  const i0 = Math.round(t * SR), n = Math.round(dur * SR); let ph = 0;
  for (let i = 0; i < n; i++) {
    const fr = f + (f2 - f) * (i / n); ph += TAU * fr / SR;
    let s = type === 'sine' ? Math.sin(ph) : type === 'tri' ? (2 / Math.PI) * Math.asin(Math.sin(ph)) : type === 'sq' ? Math.tanh(4 * Math.sin(ph)) : ((ph / TAU) % 1) * 2 - 1;
    const e = env(i, n, a, r) * (decay ? Math.exp(-decay * i / SR) : 1);
    put(i0 + i, s * amp * e, pan);
  }
}
function noise(t, dur, amp, {lp = 2000, hp = 0, a = 0.01, r = 0.2, pan = 0, decay = 0, lpEnd} = {}) {
  const i0 = Math.round(t * SR), n = Math.round(dur * SR); let y = 0, yh = 0, x0 = 0;
  for (let i = 0; i < n; i++) {
    const cut = lpEnd ? lp + (lpEnd - lp) * (i / n) : lp;
    const k = 1 - Math.exp(-TAU * cut / SR);
    const x = rnd() * 2 - 1; y += k * (x - y);
    let s = y;
    if (hp) { const kh = Math.exp(-TAU * hp / SR); yh = kh * (yh + s - x0); x0 = s; s = yh; }
    const e = env(i, n, a, r) * (decay ? Math.exp(-decay * i / SR) : 1);
    put(i0 + i, s * amp * e, pan);
  }
}
function drone(t0, t1, base, amp, {a = 2, r = 2, lp = 400, wob = 0.1} = {}) {
  const i0 = Math.round(t0 * SR), n = Math.round((t1 - t0) * SR);
  const voices = [1, 1.004, 0.996, 2.003, 1.5].map((m, j) => ({f: base * m, ph: rnd() * TAU, g: j < 3 ? 1 : 0.35}));
  let yl = 0, yr = 0;
  for (let i = 0; i < n; i++) {
    let sl = 0, sr = 0;
    voices.forEach((v, j) => { v.ph += TAU * v.f / SR; const s = ((v.ph / TAU) % 1) * 2 - 1; if (j % 2) sl += s * v.g; else sr += s * v.g; });
    const cut = lp * (1 + wob * Math.sin(TAU * 0.13 * i / SR));
    const k = 1 - Math.exp(-TAU * cut / SR); yl += k * (sl - yl); yr += k * (sr - yr);
    const e = env(i, n, a, r) * amp;
    if (i0 + i < N) { L[i0 + i] += yl * e; R[i0 + i] += yr * e; }
  }
}
function pad(t0, t1, freqs, amp, o = {}) { freqs.forEach((f, j) => tone(t0, t1 - t0, f, amp, {a: o.a ?? 1.5, r: o.r ?? 2, type: 'tri', pan: (j % 2 ? 0.3 : -0.3)})); }
function impact(t, amp = 1) {
  tone(t, 2.2, 95, 0.9 * amp, {f2: 32, a: 0.002, r: 0.8, decay: 1.8});
  noise(t, 0.5, 0.5 * amp, {lp: 1800, lpEnd: 200, a: 0.001, r: 0.3, decay: 7});
  noise(t, 3.5, 0.12 * amp, {lp: 500, a: 0.01, r: 2.5, decay: 0.9});
}
function hit(t, amp = 0.5) { tone(t, 0.9, 70, amp, {f2: 40, a: 0.002, r: 0.4, decay: 4}); noise(t, 0.12, amp * 0.3, {lp: 1200, a: 0.001, r: 0.08}); }
function ping(t, kind = 0, amp = 0.16, pan = 0) {
  if (kind === 0) { tone(t, 0.14, 1318, amp, {r: 0.1, decay: 18, pan}); tone(t + 0.1, 0.25, 1760, amp, {r: 0.2, decay: 12, pan}); }
  else if (kind === 1) { tone(t, 0.08, 330, amp * 1.4, {decay: 30, pan}); tone(t + 0.13, 0.08, 330, amp * 1.4, {decay: 30, pan}); } // knock
  else if (kind === 2) { tone(t, 0.3, 988, amp, {decay: 9, pan}); tone(t, 0.3, 1480, amp * 0.5, {decay: 9, pan}); }
  else { tone(t, 0.6, 165, amp * 1.1, {type: 'sq', a: 0.01, r: 0.05, pan}); } // vibrate (gated below)
}
function buzz(t, dur = 0.7, amp = 0.15) { for (let k = 0; k < dur / 0.12; k++) tone(t + k * 0.12, 0.08, 160, amp, {type: 'sq', a: 0.005, r: 0.02}); }
function riser(t0, t1, amp = 0.3) { noise(t0, t1 - t0, amp, {lp: 200, lpEnd: 6000, a: (t1 - t0) * 0.9, r: 0.02}); tone(t0, t1 - t0, 110, amp * 0.4, {f2: 440, a: (t1 - t0) * 0.9, r: 0.02, type: 'saw'}); }
function whoosh(t, dur = 0.6, amp = 0.25) { noise(t, dur, amp, {lp: 400, lpEnd: 3000, a: dur * 0.6, r: dur * 0.4}); }
function applause(t0, dur, amp = 0.3) {
  for (let k = 0; k < dur * 400; k++) {
    const tt = t0 + rnd() * dur; const fade = Math.min(1, (tt - t0) / 0.4, (t0 + dur - tt) / 1.2);
    noise(tt, 0.012, amp * fade * (0.4 + rnd() * 0.6), {lp: 2500 + rnd() * 3000, hp: 600, a: 0.0005, r: 0.01, pan: rnd() * 1.6 - 0.8});
  }
}
function heartbeat(t, amp = 0.5) { tone(t, 0.25, 55, amp, {f2: 40, decay: 14}); tone(t + 0.22, 0.25, 50, amp * 0.7, {f2: 38, decay: 14}); }
function tick(t, amp = 0.08) { noise(t, 0.02, amp, {lp: 7000, hp: 2000, a: 0.0005, r: 0.015}); }


function write(out) {
/* ---------------- master ---------------- */
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const drive = 1.6 / Math.max(1, peak);
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
const lim = (x) => Math.tanh(x * drive) * 0.89;
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(lim(L[i]) * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(lim(R[i]) * 32767), 46 + i * 4); }
fs.writeFileSync(out, buf);
console.log(`${out} ${TOTAL}s, peak ${peak.toFixed(2)}`);

}
return {tone, noise, drone, pad, impact, hit, ping, buzz, riser, whoosh, applause, heartbeat, tick, rnd, write, SR};
}
