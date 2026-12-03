import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, SERIF, Label, Scene, useT, ramp, win, out, Glow} from '../lib';
import {Table, ROLES} from './Table';

const T0 = 2.4, STEP = 3.4;

export const Committee: React.FC<{dur: number}> = ({dur}) => {
  const t = useT();
  const lit = ROLES.map((_, i) => ramp(t, T0 + i * STEP, T0 + i * STEP + 0.5));
  const active = Math.floor((t - T0) / STEP);
  return (
    <Scene dur={dur} fadeIn={0.5} fadeOut={0.5}>
      <Glow color="rgba(212,175,55,0.10)" y="45%" />
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: win(t, 0.2, 2.6, 0.5)}}>
        <Label color={C.goldText} size={24} style={{letterSpacing: '.4em'}}>8 octobre 2026 · 08:00</Label>
        <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 130, color: C.text, marginTop: 20}}>Comité de crise</div>
      </AbsoluteFill>
      <div style={{position: 'absolute', top: 44, left: 60, opacity: ramp(t, 2.2, 2.8)}}>
        <Label color={C.goldText} size={18}>Comité de crise · Salle du conseil</Label>
      </div>
      <div style={{position: 'absolute', left: 40, top: 190, opacity: ramp(t, 1.8, 2.8), transform: `scale(${0.9 + 0.06 * ramp(t, 1.8, dur)}) rotate(${-2 + 2 * ramp(t, 1.8, dur)}deg)`, transformOrigin: '50% 50%'}}>
        <Table lit={lit} active={active >= 0 && active < 6 ? active : -1} />
      </div>
      {ROLES.map((r, i) => {
        const a = T0 + i * STEP;
        const o = win(t, a + 0.2, i === 5 ? dur : a + STEP + 0.15, 0.3);
        if (o <= 0) return null;
        return (
          <div key={i} style={{position: 'absolute', left: 1080, right: 90, top: 400, opacity: o, transform: `translateY(${(1 - ramp(t, a + 0.2, a + 0.8, 0, 1, out)) * 24}px)`}}>
            <Label color={r.dg ? C.gold : C.goldText} size={24} style={{letterSpacing: '.3em'}}>{r.name}</Label>
            <div style={{fontFamily: SERIF, fontSize: 76, lineHeight: 1.12, color: C.text, marginTop: 26}}>« {r.quote} »</div>
          </div>
        );
      })}
    </Scene>
  );
};
