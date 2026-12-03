// Scene durations in seconds. Audio script (scripts/make-audio.mjs) reads the same file.
export const FPS = 30;
export const SCENES = [
  ['coldOpen', 12],
  ['goLive', 19],
  ['reality', 16],
  ['accel', 28],
  ['dgfip', 16],
  ['media', 15],
  ['committee', 23],
  ['message', 20],
  ['call', 18],
  ['end', 13],
] as const;
export const starts = (() => {
  let acc = 0;
  const o: Record<string, number> = {};
  for (const [k, d] of SCENES) { o[k] = acc; acc += d; }
  o.total = acc;
  return o;
})();
