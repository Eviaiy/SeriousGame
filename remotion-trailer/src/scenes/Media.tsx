import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, SANS, SERIF, Label, Scene, Captions, useT, ramp, out} from '../lib';

const CUES: [number, number, string][] = [
  [0.8, 3.0, 'Un mois après le go-live…'],
  [3.6, 6.0, "Ce n'est plus un problème informatique."],
  [6.4, 8.6, "Ce n'est plus un sujet fiscal."],
  [9.2, 12.4, "C'est devenu une crise d'entreprise."],
];
const HEAD = 'UN GRAND GROUPE EN DIFFICULTÉ SUR LA FACTURATION ÉLECTRONIQUE';
const POSTS: [number, string, string, string, string][] = [
  [3.6, 'Marc D. · Dirigeant PME', '@marc_pme', 'Troisième relance. Toujours pas payés par notre plus gros client. On nous parle de « rejets de factures »…', '1,2 k'],
  [5.0, 'Le Fil Éco', '@lefileco', 'Facturation électronique : des milliers de factures rejetées chez un grand donneur d\'ordres.', '3,4 k'],
  [6.4, 'Sophie L.', '@sophie_dafi', 'Comment un groupe de cette taille a-t-il pu rater sa bascule ? #facturationelectronique', '860'],
  [7.8, 'Fédération des fournisseurs', '@fed_fourn', 'Nous demandons des garanties sur les délais de paiement de nos adhérents.', '2,1 k'],
];
const TICK = 'Facturation électronique : un grand groupe face à une vague de rejets  ·  Les fournisseurs PME s\'inquiètent des retards de paiement  ·  L\'administration fiscale demande des explications  ·  Le cours de bourse recule de 4 %  ·  ';

export const Media: React.FC<{dur: number}> = ({dur}) => {
  const t = useT();
  const chars = Math.round(HEAD.length * ramp(t, 0.3, 2.4, 0, 1, (x) => x));
  const push = ramp(t, 9.2, 13, 0, 1, out);
  return (
    <Scene dur={dur} fadeIn={0.2} fadeOut={0.5}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 30%, rgba(224,101,93,${0.06 + 0.18 * push}), transparent 70%)`}} />
      <AbsoluteFill style={{transform: `scale(${1 + 0.1 * push})`, transformOrigin: '32% 34%'}}>
        {/* newspaper */}
        <div style={{position: 'absolute', left: 70, top: 60, width: 1080, height: 820, background: C.paper, borderRadius: 6, padding: '36px 48px', boxShadow: '0 40px 120px rgba(0,0,0,.7)', transform: 'rotate(-1deg)'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SANS, fontSize: 16, color: '#5d584c', borderBottom: `2px solid ${C.ink}`, paddingBottom: 10}}><span>Mercredi 7 octobre 2026</span><span>ÉDITION SPÉCIALE</span></div>
          <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 64, textAlign: 'center', color: C.ink, margin: '14px 0', letterSpacing: '.02em'}}>Le Quotidien de l'Économie</div>
          <div style={{height: 2, background: C.ink, marginBottom: 26}} />
          <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 84, lineHeight: 1.02, color: C.ink, minHeight: 430}}>
            {HEAD.slice(0, chars)}<span style={{opacity: t < 2.6 && Math.floor(t * 4) % 2 ? 1 : 0}}>|</span>
          </div>
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24, opacity: ramp(t, 2.4, 3)}}>
            {[0, 1, 2].map((c) => <div key={c}>{[1, 0.9, 0.95, 0.7, 0.85].map((w, i) => <div key={i} style={{height: 9, width: `${w * 100}%`, background: '#cdc5b3', borderRadius: 3, marginTop: 12}} />)}</div>)}
          </div>
        </div>
      </AbsoluteFill>
      {/* social posts */}
      <div style={{position: 'absolute', right: 50, top: 50, width: 640, opacity: 1 - 0.6 * push}}>
        <Label color={C.text3} size={16} style={{marginBottom: 14}}>Tendances · #facturationelectronique</Label>
        {POSTS.map(([a, name, handle, txt, likes], i) => {
          const p = ramp(t, a, a + 0.4, 0, 1, out);
          return (
            <div key={i} style={{opacity: p, transform: `translateY(${(1 - p) * 30}px)`, background: C.surface, border: `1px solid ${C.line}`, borderRadius: 16, padding: '18px 22px', marginBottom: 14}}>
              <div style={{display: 'flex', gap: 12, alignItems: 'center', fontFamily: SANS, fontSize: 18}}>
                <div style={{width: 38, height: 38, borderRadius: 99, background: [C.blue, C.amber, C.red, C.green][i] + '55'}} />
                <span style={{color: C.text, fontWeight: 700}}>{name}</span><span style={{color: C.text3}}>{handle}</span>
              </div>
              <div style={{fontFamily: SANS, fontSize: 21, color: C.text2, marginTop: 10, lineHeight: 1.35}}>{txt}</div>
              <div style={{fontFamily: SANS, fontSize: 16, color: C.text3, marginTop: 8}}>↻ {likes}</div>
            </div>
          );
        })}
      </div>
      {/* TV ticker */}
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 64, background: '#14151b', borderTop: `3px solid ${C.red}`, display: 'flex', alignItems: 'center', overflow: 'hidden'}}>
        <div style={{background: C.red, height: '100%', display: 'flex', alignItems: 'center', padding: '0 26px', fontFamily: SANS, fontWeight: 800, fontSize: 22, color: '#fff', letterSpacing: '.1em', zIndex: 2, flexShrink: 0}}>EN DIRECT · ÉCO</div>
        <div style={{whiteSpace: 'nowrap', fontFamily: SANS, fontWeight: 600, fontSize: 24, color: C.text, transform: `translateX(${-t * 160}px)`, paddingLeft: 30}}>{TICK + TICK + TICK}</div>
      </div>
      <Captions cues={CUES} bottom={110} />
    </Scene>
  );
};
