// Procedural sound design for the trailer: drones, pings, impacts, risers, applause.
// Writes public/audio/score.wav (48 kHz stereo, 16-bit). Deterministic.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const tl = fs.readFileSync(path.join(here, '../src/timeline.ts'), 'utf8');
const scenes = [...tl.matchAll(/\['(\w+)',\s*([\d.]+)\]/g)].map((m) => [m[1], +m[2]]);
const S = {}; let acc = 0; for (const [k, d] of scenes) { S[k] = acc; acc += d; } const TOTAL = acc;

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

/* ---------------- score ---------------- */
// 0 COLD OPEN
{ const t0 = S.coldOpen;
  for (let i = 0; i < 26; i++) { const tt = t0 + 4 * Math.pow(i / 26, 0.7); ping(tt, i % 3 === 2 ? 1 : i % 4 === 3 ? 2 : 0, 0.10 + 0.08 * (i / 26), rnd() * 1.4 - 0.7); }
  buzz(t0 + 0.6); buzz(t0 + 2.3); buzz(t0 + 3.4, 0.5);
  drone(t0, t0 + 4.2, 55, 0.10, {a: 3.5, r: 0.05, lp: 300});
  riser(t0 + 2.4, t0 + 4.15, 0.25);
  impact(t0 + 4.2, 1); drone(t0 + 4.2, t0 + 8.0, 41.2, 0.16, {a: 0.05, r: 1.2, lp: 250});
  impact(t0 + 9.0, 1.1); drone(t0 + 9.0, S.goLive + 1.5, 55, 0.14, {a: 0.05, r: 2.5, lp: 350});
  pad(t0 + 9.0, t0 + 12.5, [220, 329.6], 0.03, {a: 0.5, r: 2});
}
// 1 GO-LIVE (warm, hopeful)
{ const t0 = S.goLive;
  pad(t0 + 0.5, t0 + 15, [110, 220, 277.2, 329.6], 0.035, {a: 3, r: 1.5});
  pad(t0 + 8.7, t0 + 18.5, [146.8, 293.7, 370, 440], 0.03, {a: 2, r: 3});
  for (let b = 0; b < 15; b++) tick(t0 + 1.5 + b * 0.5, 0.05);
  [8.8, 10.4, 12.1, 13.0].forEach((d, i) => ping(t0 + d, 2, 0.12, i % 2 ? 0.3 : -0.3));
  ping(t0 + 13.9, 0, 0.1);
  hit(t0 + 15.0, 0.5); applause(t0 + 15.0, 3.6, 0.22);
}
// 2 REALITY (darker, pings)
{ const t0 = S.reality;
  drone(t0, t0 + 16, 49, 0.10, {a: 3, r: 0.1, lp: 300});
  pad(t0, t0 + 8, [98, 146.8, 233.1], 0.02, {a: 2, r: 3});
  [[2.0, 0], [4.0, 1], [5.5, 2], [7.0, 1], [9.2, 0]].forEach(([d, k], i) => ping(t0 + d, k, 0.17, i % 2 ? 0.4 : -0.4));
  for (let i = 0; i < 9; i++) ping(t0 + 12.9 + i * 0.28, i % 3, 0.13 + i * 0.01, rnd() * 1.4 - 0.7);
  for (let b = 0; b < 12; b++) heartbeat(t0 + 3 + b * 1.05, 0.18 + b * 0.02);
  noise(t0 + 15.2, 0.8, 0.35, {lp: 6000, hp: 300, a: 0.01, r: 0.05});
  tone(t0 + 15.2, 0.8, 220, 0.12, {f2: 1800, type: 'sq'});
}
// 3 ACCELERATION → ALARM → CALM → REVEAL
{ const t0 = S.accel;
  impact(t0, 0.8);
  drone(t0, t0 + 11.8, 55, 0.14, {a: 0.3, r: 0.05, lp: 350});
  let tt = t0 + 0.3, step = 0.5; while (tt < t0 + 11.8) { heartbeat(tt, 0.32); tick(tt + step / 2, 0.06); tt += step; step = Math.max(0.28, step * 0.975); }
  riser(t0 + 9.5, t0 + 11.8, 0.35);
  for (let k = 0; k < 7; k++) { tone(t0 + 11.8 + k * 0.4, 0.2, 880, 0.10, {type: 'sq', a: 0.005, r: 0.02}); tone(t0 + 12.0 + k * 0.4, 0.2, 660, 0.10, {type: 'sq', a: 0.005, r: 0.02}); }
  impact(t0 + 11.8, 0.9); noise(t0 + 11.8, 2.8, 0.08, {lp: 8000, hp: 1500, a: 0.01, r: 0.05});
  drone(t0 + 11.8, t0 + 14.6, 46.2, 0.2, {a: 0.02, r: 0.02, lp: 900});
  // silence-ish clarity
  tone(t0 + 14.6, 3.5, 1046.5, 0.05, {a: 0.01, r: 3, decay: 0.6}); tone(t0 + 14.6, 3.5, 1568, 0.025, {a: 0.01, r: 3, decay: 0.8});
  pad(t0 + 15, t0 + 20, [130.8, 196, 261.6], 0.022, {a: 1.5, r: 1.5});
  riser(t0 + 18.2, t0 + 20.35, 0.3);
  drone(t0 + 20.4, t0 + 28, 41.2, 0.15, {a: 0.05, r: 1.5, lp: 300});
  [20.4, 21.8, 23.2, 24.6].forEach((d, i) => { hit(t0 + d, 0.6 + i * 0.05); noise(t0 + d, 0.08, 0.2, {lp: 5000, a: 0.001, r: 0.06}); });
  pad(t0 + 25.8, t0 + 28.5, [110, 164.8, 220], 0.03, {a: 0.6, r: 1.5});
}
// 4 DGFiP (cold room, stamp)
{ const t0 = S.dgfip;
  noise(t0, 16, 0.07, {lp: 350, a: 2, r: 1.5});
  drone(t0, t0 + 16, 36.7, 0.16, {a: 2.5, r: 1, lp: 220});
  tone(t0 + 1, 14, 587, 0.012, {a: 4, r: 4, type: 'sine'});
  whoosh(t0 + 4.3, 1.2, 0.22);
  noise(t0 + 5.4, 0.25, 0.08, {lp: 2500, hp: 400, a: 0.005, r: 0.2});
  riser(t0 + 11.6, t0 + 13.2, 0.2);
  impact(t0 + 13.25, 1.25);
}
// 5 MEDIA (urgent pulse)
{ const t0 = S.media;
  drone(t0, t0 + 15, 49, 0.12, {a: 0.5, r: 1.5, lp: 400});
  for (let k = 0; k < 15 / 0.25; k++) { const tt = t0 + k * 0.25; tick(tt, k % 4 ? 0.04 : 0.09); if (k % 4 === 0) tone(tt, 0.15, 98, 0.18, {decay: 20}); }
  for (let c = 0; c < 40; c++) tick(t0 + 0.3 + c * 0.052, 0.05); // typing
  [3.6, 5.0, 6.4, 7.8].forEach((d, i) => ping(t0 + d, i % 2 ? 2 : 0, 0.12, 0.5));
  riser(t0 + 7.4, t0 + 9.2, 0.3);
  impact(t0 + 9.2, 1.1); drone(t0 + 9.2, t0 + 15, 36.7, 0.18, {a: 0.05, r: 2, lp: 500});
}
// 6 COMMITTEE (footfalls per role)
{ const t0 = S.committee;
  drone(t0, t0 + 23, 41.2, 0.12, {a: 1.5, r: 0.5, lp: 260});
  pad(t0 + 0.2, t0 + 23, [82.4, 123.5, 164.8], 0.022, {a: 3, r: 1});
  hit(t0 + 0.3, 0.6);
  for (let i = 0; i < 6; i++) { const d = t0 + 2.4 + i * 3.4; hit(d, 0.55); whoosh(d - 0.4, 0.5, 0.1); tone(d + 0.05, 1.6, [196, 220, 246.9, 261.6, 293.7, 329.6][i], 0.03, {a: 0.02, r: 1.4, decay: 1.5, type: 'tri'}); }
  riser(t0 + 20.8, t0 + 23, 0.25);
}
// 7 MESSAGE (sparse, strikes)
{ const t0 = S.message;
  drone(t0, t0 + 20, 55, 0.10, {a: 1, r: 1.5, lp: 280});
  for (let k = 0; k < 10; k++) heartbeat(t0 + 0.4 + k * 2, 0.22);
  [0.6, 7.0, 13.4].forEach((a) => { whoosh(t0 + a + 2.3, 0.4, 0.2); hit(t0 + a + 2.8, 0.45); pad(t0 + a + 2.8, t0 + a + 6.2, [220, 277.2, 329.6], 0.02, {a: 0.3, r: 1.5}); });
}
// 8 CALL (near silence, then riser)
{ const t0 = S.call;
  drone(t0, t0 + 18, 36.7, 0.09, {a: 3, r: 0.1, lp: 200});
  for (let k = 0; k < 8; k++) heartbeat(t0 + 1 + k * 1.1, 0.16);
  hit(t0 + 5.6, 0.5);
  tone(t0 + 8.4, 6, 440, 0.012, {a: 3, r: 2});
  pad(t0 + 13.7, t0 + 18.2, [110, 164.8, 220, 261.6], 0.025, {a: 1, r: 0.3});
  riser(t0 + 13.9, t0 + 18, 0.38);
}
// 9 END
{ const t0 = S.end;
  impact(t0 + 0.3, 1.2);
  pad(t0 + 0.3, t0 + 12.5, [55, 110, 164.8, 220, 277.2], 0.035, {a: 0.1, r: 4});
  drone(t0 + 0.3, t0 + 12.8, 55, 0.12, {a: 0.05, r: 4, lp: 400});
  hit(t0 + 6.4, 0.7);
  impact(t0 + 8.0, 1.3);
  pad(t0 + 8.0, t0 + 12.8, [43.65, 87.3, 130.8, 207.7], 0.035, {a: 0.05, r: 3.5});
}

/* ---------------- master ---------------- */
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const drive = 1.6 / Math.max(1, peak);
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
const lim = (x) => Math.tanh(x * drive) * 0.89;
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(lim(L[i]) * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(lim(R[i]) * 32767), 46 + i * 4); }
fs.mkdirSync(path.join(here, '../public/audio'), {recursive: true});
fs.writeFileSync(path.join(here, '../public/audio/score.wav'), buf);
console.log(`score.wav ${TOTAL}s, peak ${peak.toFixed(2)}`);
