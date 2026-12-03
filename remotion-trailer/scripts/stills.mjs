// Render review stills at given seconds: node scripts/stills.mjs 5 20 33.5 ...
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const secs = process.argv.slice(2).map(Number);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: process.env.COMP || 'Trailer', inputProps: {music: false}});
for (const s of secs) {
  const frame = Math.round(s * 30);
  await renderStill({serveUrl, composition, frame, output: `out/stills/${process.env.COMP || 'Trailer'}-${String(s).padStart(5, '0')}.jpg`, imageFormat: 'jpeg', scale: 0.5, inputProps: {music: false}});
  console.log('ok', s);
}
