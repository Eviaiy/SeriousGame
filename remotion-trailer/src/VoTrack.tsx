import React from 'react';
import {Sequence, Audio, staticFile, interpolate} from 'remotion';

export type VoClip = {file: string; a: number; b: number; at: number};

/** Place pre-split VO lines at absolute times (seconds). */
export const VoTrack: React.FC<{clips: VoClip[]; fps: number}> = ({clips, fps}) => (
  <>
    {clips.map((c, i) => (
      <Sequence key={i} name={`vo-${i}`} from={Math.round(c.at * fps)} durationInFrames={Math.ceil((c.b - c.a) * fps) + 2}>
        <Audio src={staticFile(c.file)} trimBefore={Math.round(c.a * fps)} trimAfter={Math.ceil(c.b * fps)} />
      </Sequence>
    ))}
  </>
);

export const makeDuck = (clips: VoClip[], fps: number, floor = 0.4) => (frame: number) => {
  const t = frame / fps;
  let g = 1;
  for (const c of clips) {
    const end = c.at + (c.b - c.a);
    g = Math.min(g, interpolate(t, [c.at - 0.25, c.at, end, end + 0.5], [1, floor, floor, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  }
  return g;
};
