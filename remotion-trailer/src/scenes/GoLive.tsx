import React from 'react';
import {AbsoluteFill, random} from 'remotion';
import {C, SERIF, SANS, Label, Scene, Captions, useT, ramp, win, pop, out, Glow, Icon} from '../lib';
import {Dashboard, Tile} from './Dashboard';

export const CUES: [number, number, string][] = [
  [0.5, 2.6, '8 septembre 2026.'],
  [2.8, 8.4, 'Après trois années de préparation, votre entreprise bascule dans le nouveau monde de la facturation électronique.'],
  [8.7, 10.1, 'Les tests sont passés.'],
  [10.3, 11.8, 'Les plateformes communiquent.'],
  [12.0, 13.6, 'Les premières factures circulent.'],
  [13.9, 16.9, 'Le projet est officiellement déclaré comme un succès.'],
];

export const GoLive: React.FC<{dur: number}> = ({dur}) => {
  const t = useT();
  const n = Math.round(1248 * ramp(t, 12.1, 15.5, 0, 1, out));
  const tiles: Tile[] = [
    {label: 'Recette & tests de bout en bout', value: t > 8.8 ? '100 %' : 'En cours', state: t > 8.8 ? 'ok' : 'wait', pulse: win(t, 8.8, 9.6, 0.2)},
    {label: 'Plateforme agréée', value: t > 10.4 ? 'Connectée' : 'En attente', state: t > 10.4 ? 'ok' : 'wait', pulse: win(t, 10.4, 11.2, 0.2)},
    {label: 'Factures émises', value: n.toLocaleString('fr-FR'), state: t > 12.1 ? 'ok' : 'wait', pulse: win(t, 12.1, 12.9, 0.2)},
    {label: 'Flux e-reporting', value: t > 13.0 ? 'Transmis' : 'En attente', state: t > 13.0 ? 'ok' : 'wait', pulse: win(t, 13.0, 13.8, 0.2)},
  ];
  const zoom = 1.06 + 0.05 * ramp(t, 0, dur);
  const stamp = pop(t, 15.0, 0.55);
  return (
    <Scene dur={dur} fadeOut={0}>
      <Glow color={`rgba(88,196,141,${0.05 + 0.1 * ramp(t, 13, 16)})`} y="0%" />
      <Glow />
      {/* date */}
      <div style={{position: 'absolute', top: 40, left: 60, opacity: ramp(t, 0.3, 0.9)}}>
        <Label color={C.goldText} size={20}>Jour J · 08:00</Label>
        <div style={{fontFamily: SERIF, fontSize: 40, color: C.text, marginTop: 4}}>8 septembre 2026</div>
      </div>
      <AbsoluteFill style={{alignItems: 'center', paddingTop: 150, transform: `scale(${zoom})`, opacity: ramp(t, 0.8, 1.4), transformOrigin: '50% 30%'}}>
        <Dashboard
          title={t > 8.4 ? 'Go-live — bascule réalisée' : 'Go-live — bascule en cours'}
          pill={t > 8.4 ? 'EN PRODUCTION' : 'BASCULE'}
          pillColor={t > 8.4 ? C.green : C.gold}
          progress={ramp(t, 1.5, 8.4, 0, 1)}
          progressLabel="Bascule vers le nouveau dispositif"
          tiles={tiles}
        />
      </AbsoluteFill>

      {/* internal comms card */}
      <div style={{position: 'absolute', right: 70, top: 120, width: 520, opacity: ramp(t, 13.9, 14.3), transform: `translateX(${(1 - ramp(t, 13.9, 14.6, 0, 1, out)) * 80}px) rotate(1.5deg)`, background: C.paper, borderRadius: 16, padding: 30, boxShadow: '0 30px 80px rgba(0,0,0,.6)'}}>
        <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 15, letterSpacing: '.16em', color: '#8a7a3c'}}>COMMUNICATION INTERNE</div>
        <div style={{fontFamily: SERIF, fontSize: 40, color: C.ink, marginTop: 10, lineHeight: 1.1}}>Facturation électronique : projet réussi !</div>
        <div style={{fontFamily: SANS, fontSize: 19, color: '#4a463d', marginTop: 12, lineHeight: 1.4}}>Le comité projet salue trois années de mobilisation. Merci à toutes les équipes — finance, fiscalité, IT, achats.</div>
        <div style={{display: 'flex', gap: 10, marginTop: 16, fontFamily: SANS, fontSize: 17, color: '#6b6658'}}>
          <span>♥ {Math.round(212 * ramp(t, 14.4, 18))}</span><span>· {Math.round(48 * ramp(t, 14.6, 18))} commentaires</span>
        </div>
      </div>

      {/* confetti-ish gold sparks for the applause */}
      <AbsoluteFill style={{pointerEvents: 'none'}}>
        {Array.from({length: 60}).map((_, i) => {
          const a = 15.0 + random('ca' + i) * 0.6;
          const p = ramp(t, a, a + 2.6, 0, 1);
          if (p <= 0 || p >= 1) return null;
          const x = 960 + (random('cx' + i) - 0.5) * 1700 * p;
          const y = 520 - 420 * Math.sin(p * Math.PI) * (0.5 + random('cy' + i)) + 600 * p * p;
          return <div key={i} style={{position: 'absolute', left: x, top: y, width: 10, height: 18, background: i % 3 ? C.gold : C.green, opacity: 1 - p, transform: `rotate(${p * 720 * (random('cr' + i) - 0.5)}deg)`, borderRadius: 2}} />;
        })}
      </AbsoluteFill>

      {/* stamp */}
      {stamp > 0 ? (
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingBottom: 60}}>
          <div style={{transform: `scale(${2.2 - 1.2 * Math.min(1, stamp)}) rotate(-6deg)`, opacity: Math.min(1, stamp * 2), border: `6px solid ${C.green}`, borderRadius: 18, padding: '22px 48px', background: 'rgba(10,10,13,.82)', display: 'flex', alignItems: 'center', gap: 22}}>
            <Icon name="check" size={70} color={C.green} sw={3} />
            <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 84, letterSpacing: '.06em', color: C.green}}>GO-LIVE : SUCCÈS</div>
          </div>
        </AbsoluteFill>
      ) : null}
      <Captions cues={CUES} />
    </Scene>
  );
};
