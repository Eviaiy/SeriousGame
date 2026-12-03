import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, SERIF, SANS, Label, Scene, useT, ramp, win, out} from '../lib';

const Line: React.FC<{t: number; a: number; b: number; children: React.ReactNode; size?: number; style?: React.CSSProperties}> = ({t, a, b, children, size = 84, style}) => (
  <div style={{fontFamily: SERIF, fontSize: size, color: C.text, textAlign: 'center', opacity: win(t, a, b, 0.4), transform: `translateY(${(1 - ramp(t, a, a + 0.6, 0, 1, out)) * 18}px)`, ...style}}>{children}</div>
);

export const Call: React.FC<{dur: number}> = ({dur}) => {
  const t = useT();
  const items = ['votre exposition fiscale', 'vos relations clients', 'votre performance financière'];
  return (
    <Scene dur={dur} fadeIn={0.8} fadeOut={0.6}>
      <AbsoluteFill style={{transform: `scale(${1 + 0.08 * ramp(t, 0, dur)})`}}>
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
          <div style={{opacity: win(t, 0.6, 3.3, 0.4), textAlign: 'center'}}>
            <Label color={C.goldText} size={26} style={{letterSpacing: '.42em'}}>J+30</Label>
            <Line t={t} a={0.6} b={3.3} style={{marginTop: 20}}>Nous sommes le 8 octobre 2026.</Line>
          </div>
        </AbsoluteFill>
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', gap: 30}}>
          <Line t={t} a={3.5} b={7.8}>Votre entreprise est conforme.</Line>
          <Line t={t} a={5.6} b={7.8} style={{fontStyle: 'italic', color: C.goldText}}>Techniquement.</Line>
        </AbsoluteFill>
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
          <Line t={t} a={8.4} b={11.3} size={72} style={{maxWidth: 1500, lineHeight: 1.2}}>Mais depuis 30 jours, les signaux faibles s'accumulent.</Line>
        </AbsoluteFill>
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
          <Line t={t} a={11.5} b={13.5}>Vous êtes réunis en comité de crise.</Line>
        </AbsoluteFill>
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: win(t, 13.7, dur, 0.4)}}>
          <div style={{fontFamily: SERIF, fontSize: 72, color: C.text}}>Vos décisions détermineront</div>
          <div style={{marginTop: 40, display: 'flex', flexDirection: 'column', gap: 22}}>
            {items.map((s, i) => {
              const p = ramp(t, 14.4 + i * 0.8, 14.9 + i * 0.8, 0, 1, out);
              return (
                <div key={s} style={{display: 'flex', alignItems: 'center', gap: 24, opacity: p, transform: `translateX(${(1 - p) * -30}px)`}}>
                  <div style={{width: 14, height: 14, background: C.gold, transform: 'rotate(45deg)'}} />
                  <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 46, color: C.text}}>{s}</div>
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    </Scene>
  );
};
