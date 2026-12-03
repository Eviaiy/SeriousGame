import React from 'react';
import {Sequence, Audio, staticFile, interpolate} from 'remotion';
import {FPS, starts} from './timeline';
import {CUES as goLiveCues} from './scenes/GoLive';
import {CUES as realityCues} from './scenes/Reality';
import {CUES as accelCues} from './scenes/Accel';

// Voice-over takes (ElevenLabs), split per line by scripts/split-vo.mjs.
// Each spoken line starts on its caption cue, so visuals keep their timing.
type Vo = {file: string; lines: [number, number][]};
const load = (k: string): Vo | null => { try { return require(`./vo/${k}.json`); } catch { return null; } };
const TRACKS: [string, [number, number, string][]][] = [['goLive', goLiveCues], ['reality', realityCues], ['accel', accelCues]];
const LEAD = 0.05;

export const VO_CLIPS = TRACKS.flatMap(([k, cues]) => {
  const vo = load(k);
  if (!vo) return [];
  return vo.lines.slice(0, cues.length).map(([a, b], i) => ({file: vo.file, a, b, at: starts[k] + cues[i][0] + LEAD}));
});

/** Score gain: dips under the voice. */
export const duck = (frame: number) => {
  const t = frame / FPS;
  let g = 1;
  for (const c of VO_CLIPS) {
    const end = c.at + (c.b - c.a);
    const d = interpolate(t, [c.at - 0.25, c.at, end, end + 0.5], [1, 0.42, 0.42, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    g = Math.min(g, d);
  }
  return g;
};

export const Voice: React.FC = () => (
  <>
    {VO_CLIPS.map((c, i) => (
      <Sequence key={i} name={`vo-${i}`} from={Math.round(c.at * FPS)} durationInFrames={Math.ceil((c.b - c.a) * FPS) + 2}>
        <Audio src={staticFile(c.file)} trimBefore={Math.round(c.a * FPS)} trimAfter={Math.ceil(c.b * FPS)} volume={1} />
      </Sequence>
    ))}
  </>
);
