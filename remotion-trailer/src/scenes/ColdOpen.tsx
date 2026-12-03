import React from 'react';
import {AbsoluteFill, random} from 'remotion';
import {C, SERIF, Label, Scene, Toast, useT, ramp, win, out, shake, Glow} from '../lib';

const BURSTS = [
  ['Outlook', 'URGENT — Rejet de facture', 'mail', C.red], ['Teams', '@vous — tu as vu les rejets ?', 'chat', C.blue], ['Téléphone', 'Appel manqué (4)', 'phone', C.amber],
  ['Outlook', 'RE: RE: RE: Paiement bloqué', 'mail', C.red], ['Teams', 'Comptabilité fournisseurs : 3 messages', 'chat', C.blue], ['Alerte', 'Anomalie détectée', 'alert', C.red],
  ['Téléphone', 'Appel entrant — Client', 'phone', C.amber], ['Outlook', 'Escalade direction', 'mail', C.red], ['Teams', 'Réunion de crise — maintenant', 'chat', C.blue],
  ['Alerte', 'Flux en erreur', 'alert', C.red], ['Outlook', 'Relance n°3', 'mail', C.red], ['Teams', '@DAF on a un problème', 'chat', C.blue],
] as const;

export const ColdOpen: React.FC<{dur: number}> = ({dur}) => {
  const t = useT();
  // bursts accelerate between 0 and 4s
  const times = BURSTS.map((_, i) => 4 * Math.pow(i / BURSTS.length, 0.7));
  const s = shake(t, 4.2, 10);
  const s2 = shake(t, 9.0, 12);
  return (
    <Scene dur={dur} fadeIn={0} fadeOut={0.6}>
      <AbsoluteFill style={{opacity: 1 - ramp(t, 4.0, 4.2)}}>
        <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, rgba(224,101,93,${0.04 + 0.12 * ramp(t, 0, 4)}), transparent 60%)`}} />
        {BURSTS.map(([app, title, icon, color], i) => {
          const a = times[i];
          const o = win(t, a, a + 0.9, 0.08);
          if (o <= 0) return null;
          const x = 120 + random('bx' + i) * 1250;
          const y = 90 + random('by' + i) * 820;
          return <Toast key={i} app={app} title={title} icon={icon} color={color} w={460} style={{position: 'absolute', left: x, top: y, opacity: o, transform: `scale(${0.92 + 0.08 * ramp(t, a, a + 0.2, 0, 1, out)})`}} />;
        })}
      </AbsoluteFill>

      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: win(t, 4.2, 8.0, 0.4), transform: `translate(${s.x}px,${s.y}px)`}}>
        <Label color={C.goldText} size={26} style={{letterSpacing: '0.42em'}}>Facturation électronique</Label>
        <div style={{fontFamily: SERIF, fontSize: 128, color: C.text, marginTop: 26, letterSpacing: '0.01em', transform: `scale(${1 + 0.04 * ramp(t, 4.2, 8)})`}}>30 jours après le go-live</div>
      </AbsoluteFill>

      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: ramp(t, 9.0, 9.15), transform: `translate(${s2.x}px,${s2.y}px)`}}>
        <Glow color="rgba(212,175,55,0.10)" y="50%" />
        <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 112, textAlign: 'center', lineHeight: 1.05, color: C.text, transform: `scale(${1.06 - 0.06 * ramp(t, 9, 11.8, 0, 1, out)})`}}>
          Le vrai match<br /><span style={{color: C.gold}}>commence maintenant</span>
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
