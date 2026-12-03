// Split a VO take into spoken lines using ffmpeg silencedetect, write vo/<scene>.json
// usage: node scripts/split-vo.mjs <scene> <file.mp3> <expectedLines>
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const [scene, file, nStr] = process.argv.slice(2);
const n = +nStr;
const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString();
function segs(minSil) {
  const log = execFileSync('ffmpeg', ['-i', file, '-af', `silencedetect=noise=-38dB:d=${minSil}`, '-f', 'null', '-'], {stdio: ['ignore', 'pipe', 'pipe']}).toString() + '';
  return log;
}
let best = null;
for (const d of [0.6, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25, 0.7, 0.8, 1.0]) {
  let err = '';
  try { execFileSync('ffmpeg', ['-hide_banner', '-i', file, '-af', `silencedetect=noise=-38dB:d=${d}`, '-f', 'null', '-'], {stdio: ['ignore', 'ignore', 'pipe']}); } catch (e) { err = e.stderr?.toString() || ''; }
  const r = execFileSync('sh', ['-c', `ffmpeg -hide_banner -i "${file}" -af silencedetect=noise=-38dB:d=${d} -f null - 2>&1`]).toString();
  const starts = [...r.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
  const ends = [...r.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  // speech segments = gaps between silences
  const sil = starts.map((s, i) => [s, ends[i] ?? dur]);
  const sp = []; let cur = 0;
  for (const [s, e] of sil) { if (s - cur > 0.15) sp.push([cur, s]); cur = e; }
  if (dur - cur > 0.15) sp.push([cur, dur]);
  if (sp.length === n) { best = sp; console.log('silence d =', d); break; }
  if (!best || Math.abs(sp.length - n) < Math.abs(best.length - n)) best = sp;
}
const pad = 0.06;
const lines = best.map(([a, b]) => [Math.max(0, +(a - pad).toFixed(3)), +Math.min(dur, b + pad).toFixed(3)]);
fs.mkdirSync('src/vo', {recursive: true}); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '44100', '-b:a', '192k', `public/audio/vo/${scene}.mp3`]); fs.writeFileSync(`src/vo/${scene}.json`, JSON.stringify({file: `audio/vo/${scene}.mp3`, lines}, null, 1));
console.log(scene, `${lines.length}/${n} lines`, lines.map(([a, b]) => (b - a).toFixed(2)).join(' '));
