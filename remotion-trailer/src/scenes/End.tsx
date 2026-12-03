import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, SERIF, SANS, Label, Scene, Logo, Glow, useT, ramp, win, pop, out, shake} from '../lib';

export const End: React.FC<{dur: number}> = ({dur}) => {
  const t = useT();
  const lp = pop(t, 0.3, 0.6);
  const up = ramp(t, 6.0, 6.8, 0, 1, out);
  const k = shake(t, 8.0, 10, 0.4);
  return (
    <Scene dur={dur} fadeIn={0} fadeOut={0.9}>
      <Glow color="rgba(212,175,55,0.22)" y="-5%" />
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', transform: `translateY(${-210 * up}px) scale(${1 - 0.3 * up})`}}>
        <div style={{transform: `scale(${lp})`}}><Logo size={150} /></div>
        <Label color={C.goldText} size={26} style={{letterSpacing: '.5em', marginTop: 40, opacity: ramp(t, 0.8, 1.3)}}>Serious game</Label>
        <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 124, color: C.text, marginTop: 14, opacity: ramp(t, 1.2, 1.8), transform: `translateY(${(1 - ramp(t, 1.2, 2, 0, 1, out)) * 20}px)`}}>Facturation électronique</div>
        <div style={{marginTop: 34, opacity: ramp(t, 2.0, 2.6), display: 'flex', alignItems: 'center', gap: 18, border: `1.5px solid ${C.gold}`, borderRadius: 999, padding: '14px 34px', background: 'rgba(212,175,55,.08)'}}>
          <span style={{fontFamily: SANS, fontWeight: 800, fontSize: 26, color: C.gold, letterSpacing: '.18em'}}>ACTE 1</span>
          <span style={{width: 1, height: 26, background: C.gold, opacity: 0.6}} />
          <span style={{fontFamily: SANS, fontWeight: 600, fontSize: 26, color: C.text, letterSpacing: '.18em'}}>COMITÉ DE CRISE</span>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 170, transform: `translate(${k.x}px,${k.y}px)`}}>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 92, color: C.text, letterSpacing: '.04em', opacity: ramp(t, 6.4, 6.7), transform: `scale(${1.15 - 0.15 * ramp(t, 6.4, 7, 0, 1, out)})`}}>CHOISISSEZ VOTRE STRATÉGIE</div>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 64, color: C.red, letterSpacing: '.06em', marginTop: 18, opacity: ramp(t, 8.0, 8.15), transform: `scale(${1.25 - 0.25 * ramp(t, 8, 8.5, 0, 1, out)})`}}>OU SUBISSEZ LES CONSÉQUENCES.</div>
      </AbsoluteFill>
    </Scene>
  );
};
