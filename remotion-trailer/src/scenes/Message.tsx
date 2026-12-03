import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, SERIF, Scene, useT, ramp, win, out} from '../lib';
import {Table} from './Table';

const PAIRS: [number, string, React.ReactNode][] = [
  [0.6, 'Vous pensiez lancer un projet de conformité.', <>Vous découvrez un problème de <b style={{color: C.gold, fontWeight: 700}}>gouvernance</b>.</>],
  [7.0, 'Vous pensiez déployer une plateforme.', <>Vous découvrez un problème de <b style={{color: C.gold, fontWeight: 700}}>données</b>.</>],
  [13.4, 'Vous pensiez gérer une obligation réglementaire.', <>Vous découvrez qu'elle <b style={{color: C.gold, fontWeight: 700}}>transforme toute l'entreprise</b>.</>],
];

export const Message: React.FC<{dur: number}> = ({dur}) => {
  const t = useT();
  return (
    <Scene dur={dur} fadeIn={0.6} fadeOut={0.6}>
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', perspective: 1400, opacity: 0.32}}>
        <div style={{transform: `rotateX(60deg) rotateZ(${t * 9}deg) scale(1.5)`}}>
          <Table lit={[1, 1, 1, 1, 1, 1]} labels={false} />
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(10,10,13,.75), rgba(10,10,13,.2))'}} />
      {PAIRS.map(([a, l1, l2], i) => {
        const o = win(t, a, a + 6.0, 0.4);
        if (o <= 0) return null;
        const strike = ramp(t, a + 2.4, a + 2.9, 0, 1, out);
        const p2 = ramp(t, a + 2.8, a + 3.4, 0, 1, out);
        return (
          <AbsoluteFill key={i} style={{justifyContent: 'center', alignItems: 'center', opacity: o, gap: 40}}>
            <div style={{position: 'relative', fontFamily: SERIF, fontSize: 60, color: C.text2, opacity: 1 - 0.55 * strike}}>
              {l1}
              <div style={{position: 'absolute', left: -10, top: '54%', height: 4, width: `calc(${strike * 100}% + 20px)`, background: C.red}} />
            </div>
            <div style={{fontFamily: SERIF, fontSize: 80, color: C.text, opacity: p2, transform: `translateY(${(1 - p2) * 24}px)`, textAlign: 'center', maxWidth: 1600, lineHeight: 1.15}}>{l2}</div>
          </AbsoluteFill>
        );
      })}
    </Scene>
  );
};
