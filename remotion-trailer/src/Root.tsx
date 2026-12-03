import React from 'react';
import {Composition, Sequence, AbsoluteFill, Audio, staticFile, continueRender, delayRender} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Inter';
import {FPS, SCENES, starts} from './timeline';
import {Grain, Vignette, C} from './lib';
import {ColdOpen} from './scenes/ColdOpen';
import {GoLive} from './scenes/GoLive';
import {Reality} from './scenes/Reality';
import {Accel} from './scenes/Accel';
import {Dgfip} from './scenes/Dgfip';
import {Media} from './scenes/Media';
import {Committee} from './scenes/Committee';
import {Message} from './scenes/Message';
import {Call} from './scenes/Call';
import {End} from './scenes/End';
import {Voice, duck} from './Voice';
import {Teaser, T_FPS, T_TOTAL} from './teaser/Teaser';

loadFont('normal', {weights: ['400', '500', '600', '700', '800'], subsets: ['latin', 'latin-ext']});

const iowan: [string, string, string][] = [
  ['iowan-0.woff2', '400', 'normal'], ['iowan-1.woff2', '700', 'normal'], ['iowan-2.woff2', '400', 'italic'], ['iowan-4.woff2', '900', 'normal'],
];
if (typeof window !== 'undefined' && 'FontFace' in window) {
  const h = delayRender('iowan');
  Promise.all(iowan.map(([f, w, s]) => new FontFace('Iowan Old Style', `url(${staticFile('fonts/' + f)})`, {weight: w, style: s}).load().then((ff) => (document as any).fonts.add(ff))))
    .then(() => continueRender(h)).catch(() => continueRender(h));
}

const MAP: Record<string, React.FC<{dur: number}>> = {coldOpen: ColdOpen, goLive: GoLive, reality: Reality, accel: Accel, dgfip: Dgfip, media: Media, committee: Committee, message: Message, call: Call, end: End};

export const Trailer: React.FC<{music: boolean; voice?: boolean}> = ({music, voice = true}) => (
  <AbsoluteFill style={{background: C.bg}}>
    {SCENES.map(([k, d]) => {
      const S = MAP[k];
      return (
        <Sequence key={k} name={k} from={Math.round(starts[k] * FPS)} durationInFrames={Math.round(d * FPS)}>
          <S dur={d} />
        </Sequence>
      );
    })}
    <Vignette />
    <Grain />
    {music ? <Audio src={staticFile('audio/score.wav')} volume={voice ? duck : 1} /> : null}
    {voice ? <Voice /> : null}
  </AbsoluteFill>
);

export const Root: React.FC = () => (
  <>
    <Composition id="Trailer" component={Trailer} durationInFrames={Math.round(starts.total * FPS)} fps={FPS} width={1920} height={1080} defaultProps={{music: true}} />
    <Composition id="Teaser" component={Teaser} durationInFrames={Math.round(T_TOTAL * T_FPS)} fps={T_FPS} width={1920} height={1080} defaultProps={{music: true, voice: true}} />
    {/* first 75 s with voice-over: cold open → go-live → signals → escalation & reveal */}
    <Composition id="VoSample" component={Trailer} durationInFrames={Math.round(starts.dgfip * FPS)} fps={FPS} width={1920} height={1080} defaultProps={{music: true, voice: true}} />
    {SCENES.map(([k, d]) => (
      <Composition key={k} id={'scene-' + k} component={MAP[k] as any} durationInFrames={Math.round(d * FPS)} fps={FPS} width={1920} height={1080} defaultProps={{dur: d}} />
    ))}
  </>
);
