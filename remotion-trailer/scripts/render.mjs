// Full render: node scripts/render.mjs [out/trailer.mp4]
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const out = process.argv[2] || 'out/trailer.mp4';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: process.argv[3] || 'Trailer', inputProps: {music: true}});
let last = -1;
await renderMedia({serveUrl, composition, codec: 'h264', crf: 18, outputLocation: out, inputProps: {music: true},
  onProgress: ({progress}) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; console.log(`${p * 10}%`); } }});
console.log('wrote', out);
