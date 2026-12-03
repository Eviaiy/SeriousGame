import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, SANS, SERIF, Scene, Captions, useT, ramp, out, pop, shake} from '../lib';

const CUES: [number, number, string][] = [
  [0.8, 4.2, 'Et alors que vous tentez encore de stabiliser la situation…'],
  [4.5, 6.8, "l'administration fiscale vous contacte."],
  [7.2, 10.0, 'Les données transmises ne correspondent pas à la déclaration.'],
  [10.3, 12.6, 'Certaines règles fiscales semblent incohérentes.'],
  [12.9, 15.2, 'Une explication formelle est demandée.'],
];
const BODY: [number, string][] = [
  [7.2, 'Les données de facturation et de paiement transmises au titre du e-reporting ne concordent pas avec votre déclaration de TVA du mois de septembre.'],
  [10.3, 'Plusieurs taux, exonérations et mentions obligatoires appliqués apparaissent incohérents.'],
  [12.9, 'Nous vous prions de bien vouloir nous adresser une explication formelle sous quinze jours.'],
];

const Room: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill style={{background: 'linear-gradient(#07080b, #0d0f14 55%, #090a0d)'}}>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 30% 60% at 50% 0%, rgba(140,170,210,.16), transparent 70%)'}} />
    <svg width="1920" height="1080" style={{position: 'absolute', transform: `scale(${1 + 0.05 * ramp(t, 0, 16)})`, transformOrigin: '50% 60%'}}>
      {/* floor lines */}
      {Array.from({length: 13}).map((_, i) => <line key={i} x1={960} y1={560} x2={-400 + i * 226} y2={1080} stroke="#1a1d25" strokeWidth={1.5} />)}
      {/* table */}
      <path d="M760 600 L1160 600 L1420 900 L500 900 Z" fill="#14161c" stroke="#2b2e38" strokeWidth={2} />
      {/* empty chairs */}
      {[0, 1, 2, 3].map((i) => {
        const y = 620 + i * 72;
        const sp = 0.25 + (i / 3) * 0.33;
        const dx = 200 + i * 66;
        return (
          <g key={i} fill="#101217" stroke="#262934" strokeWidth={2}>
            <rect x={760 - dx - 20 * sp * 3} y={y - 30} width={44 * sp * 2.6} height={74 * sp * 2.4} rx={8} />
            <rect x={1160 + dx - 30 * sp} y={y - 30} width={44 * sp * 2.6} height={74 * sp * 2.4} rx={8} />
          </g>
        );
      })}
      <rect x={890} y={520} width={140} height={70} rx={8} fill="#101217" stroke="#262934" strokeWidth={2} />
    </svg>
  </AbsoluteFill>
);

export const Dgfip: React.FC<{dur: number}> = ({dur}) => {
  const t = useT();
  const slide = ramp(t, 4.4, 5.6, 0, 1, out);
  const st = pop(t, 13.2, 0.4);
  const k = shake(t, 13.3, 16, 0.5);
  return (
    <Scene dur={dur} fadeIn={0.6} fadeOut={0.4}>
      <Room t={t} />
      <AbsoluteFill style={{background: `rgba(0,0,0,${0.55 * slide})`}} />
      <div style={{position: 'absolute', left: 560, top: 60 + (1 - slide) * 1100, width: 800, height: 860, background: C.paper, borderRadius: 6, padding: '54px 64px', boxShadow: '0 50px 140px rgba(0,0,0,.8)', transform: `rotate(${-2 + slide * 1}deg) translate(${k.x}px,${k.y}px)`}}>
        <div style={{display: 'flex', justifyContent: 'space-between'}}>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 17, lineHeight: 1.45, color: C.ink, letterSpacing: '.04em'}}>DIRECTION GÉNÉRALE<br />DES FINANCES PUBLIQUES<br /><span style={{fontWeight: 400, color: '#5d584c'}}>Direction des grandes entreprises</span></div>
          <div style={{fontFamily: SANS, fontSize: 16, color: '#5d584c', textAlign: 'right', lineHeight: 1.5}}>Réf. : FE-2026-10-0193<br />Le 6 octobre 2026</div>
        </div>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 21, color: C.ink, marginTop: 50}}>Objet : demande d'explications — e-reporting et déclaration de TVA</div>
        <div style={{fontFamily: SERIF, fontSize: 24, color: C.ink, marginTop: 30}}>Madame, Monsieur,</div>
        {BODY.map(([a, s], i) => (
          <div key={i} style={{fontFamily: SERIF, fontSize: 24, lineHeight: 1.5, color: C.ink, marginTop: 18, opacity: ramp(t, a, a + 0.6)}}>{s}</div>
        ))}
        {/* placeholder lines */}
        <div style={{marginTop: 30}}>{[0.9, 0.75, 0.82].map((w, i) => <div key={i} style={{height: 10, width: `${w * 100}%`, background: '#d9d2c2', borderRadius: 4, marginTop: 14}} />)}</div>
        {st > 0 ? (
          <div style={{position: 'absolute', right: 70, bottom: 120, transform: `rotate(-12deg) scale(${2.4 - 1.4 * Math.min(1, st)})`, opacity: Math.min(1, st * 2), border: `7px solid #c2261e`, borderRadius: 12, padding: '14px 30px', color: '#c2261e', textAlign: 'center', mixBlendMode: 'multiply'}}>
            <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 92, letterSpacing: '.04em', lineHeight: 1}}>DGFiP</div>
            <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 22, letterSpacing: '.24em', marginTop: 6}}>DEMANDE D'EXPLICATIONS</div>
          </div>
        ) : null}
      </div>
      <Captions cues={CUES} bottom={50} />
    </Scene>
  );
};
