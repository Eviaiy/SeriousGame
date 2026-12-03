// Sound design for the 57 s teaser → public/audio/teaser.wav
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mixer} from './synth.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const TOTAL = 57;
const {tone, noise, drone, pad, impact, hit, ping, riser, whoosh, heartbeat, tick, write} = mixer(TOTAL);

// 1 — go-live: deep swell, warm open chord, the river shimmering
drone(0, 9.2, 55, 0.14, {a: 2.5, r: 0.6, lp: 320});
heartbeat(0.3, 0.45); heartbeat(1.4, 0.4);
impact(1.5, 0.7);
pad(1.5, 9.0, [110, 164.8, 220, 277.2, 329.6], 0.03, {a: 2, r: 1.5});
for (let i = 0; i < 40; i++) tone(2 + i * 0.17, 0.4, [1318, 1568, 1760, 2093][i % 4], 0.012, {decay: 6, pan: (i % 5) / 2.5 - 0.8});
// 2 — one reject (silence, single ping), then a thousand
tone(9.0, 2.2, 1760, 0.12, {decay: 1.8}); tone(9.0, 2.2, 1864.7, 0.06, {decay: 2.2});
drone(9.0, 13.2, 46.2, 0.12, {a: 1.5, r: 0.3, lp: 220});
riser(11.4, 13.35, 0.35);
impact(13.4, 1.25);
drone(13.4, 17.6, 41.2, 0.2, {a: 0.05, r: 0.2, lp: 500});
for (let i = 0; i < 26; i++) hit(13.6 + i * 0.15, 0.22 + i * 0.01);
{ let tt = 13.6, st = 0.45; while (tt < 17.6) { heartbeat(tt, 0.35); tt += st; st = Math.max(0.24, st * 0.93); } }
riser(15.8, 17.6, 0.4);
// glitch / alarm
impact(17.6, 1.0); noise(17.6, 1.7, 0.22, {lp: 9000, hp: 1200, a: 0.005, r: 0.05});
for (let k = 0; k < 4; k++) { tone(17.6 + k * 0.42, 0.2, 880, 0.12, {type: 'sq', a: 0.005, r: 0.02}); tone(17.81 + k * 0.42, 0.2, 660, 0.12, {type: 'sq', a: 0.005, r: 0.02}); }
// 3 — reveal: sudden calm, then the foundations crack
tone(19.3, 4, 1046.5, 0.05, {a: 0.01, r: 3.5, decay: 0.5}); tone(19.3, 4, 1568, 0.025, {a: 0.01, r: 3.5, decay: 0.7});
pad(19.4, 27, [65.4, 130.8, 196, 261.6], 0.025, {a: 2, r: 1});
whoosh(20.7, 2.4, 0.15);
for (let i = 0; i < 4; i++) { const t = 24.0 + i * 0.6; hit(t, 0.55); noise(t, 0.35, 0.22, {lp: 4000, hp: 800, a: 0.001, r: 0.3, decay: 10}); }
drone(24, 27.1, 36.7, 0.16, {a: 1.5, r: 0.1, lp: 260});
impact(27.0, 1.3); noise(27.0, 3, 0.2, {lp: 1200, lpEnd: 150, a: 0.01, r: 1.5}); // collapse rumble
tone(27.2, 2.6, 220, 0.08, {f2: 55, type: 'saw', a: 0.1, r: 0.8});
// 4 — knocks, the seal, flying words, CRISE
drone(30, 40, 36.7, 0.14, {a: 0.5, r: 0.5, lp: 240});
[29.75, 30.15, 30.55].forEach((t) => { tone(t, 0.35, 70, 0.6, {f2: 45, decay: 12}); noise(t, 0.08, 0.25, {lp: 900, a: 0.001, r: 0.06}); });
riser(31.0, 32.3, 0.3);
impact(32.35, 1.5);
[34.6, 35.0, 35.4, 35.8, 36.2].forEach((t) => whoosh(t, 1.4, 0.18));
riser(35.6, 37.0, 0.42);
impact(37.0, 1.5); drone(37.0, 40.1, 41.2, 0.22, {a: 0.02, r: 0.6, lp: 700});
// 5 — six medallions, one decision
drone(40, 47, 55, 0.12, {a: 0.6, r: 0.6, lp: 300});
[196, 220, 246.9, 293.7, 329.6, 392].forEach((f, i) => { hit(41.0 + i * 0.45, 0.4); tone(41.0 + i * 0.45, 2, f, 0.04, {a: 0.01, r: 1.6, decay: 1.2, type: 'tri'}); });
riser(43.6, 45.0, 0.3);
impact(45.0, 1.0); pad(45.0, 47.2, [110, 220, 277.2, 329.6], 0.03, {a: 0.05, r: 1.5});
// 6 — end
impact(47.4, 0.9);
pad(47.4, 56.5, [55, 110, 164.8, 220], 0.033, {a: 0.5, r: 3});
drone(47.4, 56.8, 41.2, 0.13, {a: 0.5, r: 3, lp: 350});
hit(51.1, 0.5);
hit(53.3, 0.8);
impact(54.6, 1.4); pad(54.6, 56.9, [43.65, 87.3, 130.8, 207.7], 0.035, {a: 0.03, r: 2});
write(path.join(here, '../public/audio/teaser.wav'));
