import React from 'react';
import {AbsoluteFill, random} from 'remotion';
import {C, Scene, Captions, Toast, Label, SERIF, useT, ramp, out, shake} from '../lib';
import {Dashboard, Tile} from './Dashboard';

export const CUES: [number, number, string][] = [
  [0.6, 3.6, 'Puis les premiers signaux faibles apparaissent.'],
  [4.0, 5.3, 'Quelques rejets.'],
  [5.5, 6.8, 'Quelques erreurs.'],
  [7.0, 9.0, 'Quelques corrections manuelles.'],
  [10.0, 11.8, 'Rien de dramatique.'],
  [12.6, 14.6, 'Du moins au début.'],
];
const TOASTS: [number, string, string, string, string, string][] = [
  [2.0, 'Plateforme agréée', 'Facture rejetée', 'FA-2026-10482 · motif : SIREN destinataire inconnu', 'x', C.red],
  [4.0, 'Outlook · Trésorerie', 'Paiement bloqué', 'Client Logistique Nord — facture non reçue', 'block', C.amber],
  [5.5, 'Contrôle de cohérence', 'Anomalie détectée', 'Taux de TVA incohérent sur 14 factures', 'alert', C.red],
  [7.0, 'Teams · Comptabilité', 'Correction manuelle requise', '« On refait les 40 factures à la main ? »', 'chat', C.blue],
  [9.2, 'Portail client', 'Client mécontent', '« Troisième relance. Toujours aucune facture conforme. »', 'user', C.red],
  [12.9, 'Plateforme agréée', 'Facture rejetée', 'FA-2026-11207 · données incomplètes', 'x', C.red],
  [13.3, 'Outlook', 'RE: Paiement bloqué', 'Escalade — direction achats', 'mail', C.amber],
  [13.7, 'Plateforme agréée', 'Facture rejetée', 'FA-2026-11219 · prix non conforme', 'x', C.red],
  [14.1, 'Teams', '@DAF urgent', 'Encaissements en baisse cette semaine', 'chat', C.blue],
  [14.5, 'Plateforme agréée', 'Facture rejetée', 'FA-2026-11240 · référentiel fournisseur', 'x', C.red],
];

export const Reality: React.FC<{dur: number}> = ({dur}) => {
  const t = useT();
  const c = (a: number, b: number, n: number) => Math.round(n * ramp(t, a, b));
  const tiles: Tile[] = [
    {label: 'Factures rejetées', value: String(c(2, 15, 412)), state: t > 9.2 ? 'bad' : t > 2 ? 'warn' : 'ok', note: t > 2 ? '▲' : ''},
    {label: 'Paiements bloqués', value: String(c(4, 15, 87)), state: t > 12.9 ? 'bad' : t > 4 ? 'warn' : 'ok'},
    {label: 'Anomalies détectées', value: String(c(5.5, 15, 236)), state: t > 5.5 ? 'warn' : 'ok'},
    {label: 'Corrections manuelles', value: String(c(7, 15, 1180)), state: t > 12 ? 'bad' : t > 7 ? 'warn' : 'ok'},
  ];
  const red = ramp(t, 2, 15);
  const g = t > 15.2 ? shake(t, 15.2, 30, 0.8) : {x: 0, y: 0};
  const glitch = t > 15.2;
  return (
    <Scene dur={dur} fadeIn={0} fadeOut={0}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 70% at 50% 40%, rgba(224,101,93,${0.18 * red}), transparent 70%)`}} />
      <div style={{position: 'absolute', top: 40, left: 60, opacity: ramp(t, 0.2, 0.8)}}>
        <Label color={C.red} size={20}>J+12</Label>
        <div style={{fontFamily: SERIF, fontSize: 40, color: C.text, marginTop: 4}}>20 septembre 2026</div>
      </div>
      <AbsoluteFill style={{alignItems: 'center', paddingTop: 150, transform: `translate(${g.x}px,${g.y}px) scale(${1.1 - 0.06 * ramp(t, 0, dur)})`, transformOrigin: '50% 30%', filter: `saturate(${1 - 0.3 * red})`}}>
        <Dashboard title="Exploitation — semaine 2" pill={t > 9.2 ? 'ALERTE' : 'EN PRODUCTION'} pillColor={t > 9.2 ? C.red : C.green} tiles={tiles} />
      </AbsoluteFill>
      <AbsoluteFill>
        {TOASTS.map(([a, app, title, sub, icon, color], i) => {
          const p = ramp(t, a, a + 0.35, 0, 1, out);
          if (p <= 0) return null;
          // stack from top-right; newer push older down
          const newer = TOASTS.filter(([b]) => b <= t && b > a).length;
          const y = 40 + newer * 128;
          return <Toast key={i} app={app} title={title} sub={sub} icon={icon} color={color} w={600} style={{position: 'absolute', right: 40, top: y, opacity: p * (newer > 5 ? 0 : 1), transform: `translateX(${(1 - p) * 120}px)`}} />;
        })}
      </AbsoluteFill>
      {glitch ? (
        <AbsoluteFill style={{mixBlendMode: 'screen'}}>
          {Array.from({length: 14}).map((_, i) => {
            const f = Math.floor(t * 30);
            return <div key={i} style={{position: 'absolute', left: 0, right: 0, top: random('gt' + i + f) * 1080, height: 4 + random('gh' + i + f) * 40, background: i % 2 ? 'rgba(224,101,93,.5)' : 'rgba(111,165,219,.35)', transform: `translateX(${(random('gx' + i + f) - 0.5) * 200}px)`}} />;
          })}
        </AbsoluteFill>
      ) : null}
      <Captions cues={CUES} />
    </Scene>
  );
};
