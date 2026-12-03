import React from 'react';
import {AbsoluteFill, random} from 'remotion';
import {C, SANS, SERIF, Label, Scene, Captions, Icon, useT, ramp, win, pop, out, shake, Glow} from '../lib';

export const CUES: [number, number, string][] = [
  [0.4, 2.0, 'En quelques semaines :'],
  [2.2, 4.6, '8 % des factures sont rejetées.'],
  [4.9, 6.7, 'Les paiements ralentissent.'],
  [6.9, 8.6, "Les équipes s'épuisent."],
  [8.8, 11.6, 'Les clients commencent à perdre confiance.'],
  [15.0, 17.4, "Le problème n'est pas la plateforme."],
  [17.7, 19.6, 'Le problème est ailleurs.'],
];

const Card: React.FC<{children: React.ReactNode; style?: React.CSSProperties; hl?: number}> = ({children, style, hl = 0}) => (
  <div style={{background: C.surface, border: `1px solid ${hl ? C.red : C.line}`, borderRadius: 20, padding: 32, boxShadow: `0 30px 80px rgba(0,0,0,.5), 0 0 ${50 * hl}px rgba(224,101,93,.35)`, ...style}}>{children}</div>
);

const Montage: React.FC<{t: number}> = ({t}) => {
  const rate = 0.4 + 7.6 * ramp(t, 1.0, 4.4, 0, 1, out);
  const shift = t * 70; // ledger scroll px
  const z = 1 + 0.08 * ramp(t, 0, 11.8);
  const k = shake(t, 11.0, 6, 0.8);
  // cash curve
  const pts = Array.from({length: 24}).map((_, i) => {
    const x = (i / 23) * 460;
    const drop = i > 6 ? Math.pow((i - 6) / 17, 1.3) * 190 : 0;
    const y = 40 + drop + Math.sin(i * 1.7) * 10;
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(' ');
  const draw = ramp(t, 4.6, 7.2);
  return (
    <AbsoluteFill style={{flexDirection: 'row', gap: 32, padding: '110px 70px 220px', transform: `scale(${z}) translate(${k.x}px,${k.y}px)`}}>
      <Card style={{flex: 1, opacity: ramp(t, 0.2, 0.6)}} hl={win(t, 2.2, 4.8, 0.3)}>
        <Label>Taux de rejet</Label>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 168, color: rate > 4 ? C.red : C.amber, fontVariantNumeric: 'tabular-nums', marginTop: 20, lineHeight: 1}}>{rate.toFixed(1).replace('.', ',')}<span style={{fontSize: 90}}> %</span></div>
        <div style={{height: 14, background: C.surface3, borderRadius: 99, marginTop: 34, overflow: 'hidden'}}><div style={{width: `${(rate / 10) * 100}%`, height: '100%', background: C.red}} /></div>
        <div style={{fontFamily: SANS, fontSize: 22, color: C.text2, marginTop: 18}}>Objectif : &lt; 1 %</div>
        <div style={{marginTop: 40, opacity: ramp(t, 6.9, 7.3), padding: '18px 22px', borderRadius: 14, background: C.surface2, border: `1px solid ${C.amber}66`}}>
          <div style={{fontFamily: SANS, fontSize: 18, color: C.text3}}>Corrections manuelles en attente</div>
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 46, color: C.amber, fontVariantNumeric: 'tabular-nums'}}>{Math.round(1180 + 2400 * ramp(t, 6.9, 11.8)).toLocaleString('fr-FR')}</div>
        </div>
      </Card>

      <Card style={{flex: 1.15, opacity: ramp(t, 0.4, 0.8), overflow: 'hidden', padding: 0}}>
        <div style={{padding: '28px 32px 14px'}}><Label>Factures émises · flux temps réel</Label></div>
        <div style={{position: 'relative', height: 640, overflow: 'hidden'}}>
          {Array.from({length: 40}).map((_, i) => {
            const y = i * 64 - (shift % 64) - Math.floor(shift / 64) * 0;
            const id = i + Math.floor(shift / 64);
            const rejected = random('rj' + id) < 0.12 + 0.35 * ramp(t, 1, 11);
            const vanish = rejected && random('vn' + id) < 0.5 ? Math.max(0, 1 - ramp(t, 3 + random('vt' + id) * 8, 3.4 + random('vt' + id) * 8)) : 1;
            if (y > 660) return null;
            return (
              <div key={i} style={{position: 'absolute', left: 0, right: 0, top: y, height: 56, padding: '0 26px', display: 'flex', alignItems: 'center', gap: 16, fontFamily: SANS, fontSize: 20, color: C.text2, borderTop: `1px solid ${C.line}`, opacity: vanish, filter: vanish < 1 ? `blur(${(1 - vanish) * 6}px)` : 'none'}}>
                <span style={{color: C.text, fontVariantNumeric: 'tabular-nums', width: 180, flexShrink: 0, whiteSpace: 'nowrap'}}>FA-2026-{String(11000 + id * 7).padStart(5, '0')}</span>
                <span style={{flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{['Logistique Nord', 'Batiplus SAS', 'Medica France', 'Agri Ouest', 'Transports Rivière', 'Optima Retail'][id % 6]}</span>
                <span style={{fontVariantNumeric: 'tabular-nums', width: 110, flexShrink: 0, whiteSpace: 'nowrap', textAlign: 'right'}}>{(1000 + random('am' + id) * 48000).toFixed(0)} €</span>
                <span style={{width: 110, flexShrink: 0, textAlign: 'right', fontWeight: 700, fontSize: 16, letterSpacing: '.1em', color: rejected ? C.red : C.green}}>{rejected ? 'REJETÉE' : 'ACCEPTÉE'}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card style={{flex: 1, opacity: ramp(t, 0.6, 1.0)}} hl={win(t, 4.9, 7.0, 0.3)}>
        <Label>Encaissements hebdomadaires</Label>
        <svg width="460" height="300" style={{marginTop: 30, overflow: 'visible'}}>
          {[0, 1, 2, 3].map((i) => <line key={i} x1={0} x2={460} y1={20 + i * 80} y2={20 + i * 80} stroke={C.line} />)}
          <path d={pts} fill="none" stroke={C.red} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
        </svg>
        <div style={{display: 'flex', gap: 18, marginTop: 20}}>
          <div style={{flex: 1, padding: '16px 18px', borderRadius: 14, background: C.surface2}}>
            <div style={{fontFamily: SANS, fontSize: 17, color: C.text3}}>DSO</div>
            <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 40, color: C.red}}>+{Math.round(11 * ramp(t, 4.9, 7.5))} j</div>
          </div>
          <div style={{flex: 1, padding: '16px 18px', borderRadius: 14, background: C.surface2}}>
            <div style={{fontFamily: SANS, fontSize: 17, color: C.text3}}>Cash retardé</div>
            <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 40, color: C.red}}>{(18.4 * ramp(t, 4.9, 8)).toFixed(1).replace('.', ',')} M€</div>
          </div>
        </div>
        <div style={{marginTop: 26, opacity: ramp(t, 8.8, 9.2), padding: '16px 18px', borderRadius: 14, border: `1px solid ${C.red}66`, background: C.surface2, display: 'flex', alignItems: 'center', gap: 14}}>
          <Icon name="user" color={C.red} size={30} />
          <div><div style={{fontFamily: SANS, fontSize: 17, color: C.text3}}>Réclamations clients</div><div style={{fontFamily: SANS, fontWeight: 700, fontSize: 36, color: C.red}}>+{Math.round(340 * ramp(t, 8.8, 11.5))} %</div></div>
        </div>
      </Card>
    </AbsoluteFill>
  );
};

const RGB: React.FC<{text: string; t: number; size?: number}> = ({text, t, size = 220}) => {
  const f = Math.floor(t * 30);
  const j = (s: string) => (random(s + f) - 0.5) * 24;
  const base: React.CSSProperties = {position: 'absolute', fontFamily: SANS, fontWeight: 800, fontSize: size, letterSpacing: '-.01em', whiteSpace: 'nowrap'};
  return (
    <div style={{position: 'relative', display: 'grid', placeItems: 'center', width: '100%', height: '100%'}}>
      <div style={{...base, color: '#ff2b2b', transform: `translate(${j('r')}px, ${j('r2') / 3}px)`, mixBlendMode: 'screen'}}>{text}</div>
      <div style={{...base, color: '#22e0ff', transform: `translate(${j('c')}px, ${j('c2') / 3}px)`, mixBlendMode: 'screen'}}>{text}</div>
      <div style={{...base, color: '#fff', opacity: 0.85}}>{text}</div>
    </div>
  );
};

const Alarm: React.FC<{t: number}> = ({t}) => {
  const flash = Math.floor(t * 4) % 2 === 0;
  return (
    <AbsoluteFill style={{background: flash ? '#2a0606' : '#120203'}}>
      <AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,.04) 0 2px, transparent 2px 5px)'}} />
      <div style={{position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 16, alignItems: 'center'}}>
        <Icon name="alert" color={C.red} size={40} sw={2.4} />
        <Label color={C.red} size={28} style={{letterSpacing: '.4em'}}>Incident majeur</Label>
      </div>
      {t < 13.2 ? <RGB t={t} text="CYBERATTAQUE ?" /> : <RGB t={t} text="PANNE ?" size={260} />}
    </AbsoluteFill>
  );
};

const Status: React.FC<{t: number}> = ({t}) => {
  const rows: [string, string][] = [['Disponibilité', '99,98 %'], ['Flux transmis', '100 %'], ['Temps de réponse', 'Nominal'], ['Incidents ouverts', '0']];
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingBottom: 150}}>
      <Glow color="rgba(88,196,141,0.10)" y="40%" />
      <div style={{width: 900, background: C.surface, border: `1px solid ${C.line}`, borderRadius: 22, padding: 44, transform: `scale(${0.96 + 0.04 * ramp(t, 14.6, 16, 0, 1, out)})`}}>
        <Label>État de la plateforme agréée</Label>
        <div style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: 14}}>
          <div style={{width: 22, height: 22, borderRadius: 99, background: C.green, boxShadow: `0 0 24px ${C.green}`}} />
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 64, color: C.green, letterSpacing: '.03em'}}>OPÉRATIONNELLE</div>
        </div>
        <div style={{marginTop: 26}}>
          {rows.map(([k, v], i) => (
            <div key={k} style={{display: 'flex', justifyContent: 'space-between', padding: '16px 0', borderTop: `1px solid ${C.line}`, fontFamily: SANS, fontSize: 26, opacity: ramp(t, 15 + i * 0.25, 15.3 + i * 0.25)}}>
              <span style={{color: C.text2}}>{k}</span><span style={{color: C.text, fontWeight: 700, display: 'flex', gap: 12, alignItems: 'center'}}><Icon name="check" color={C.green} size={26} sw={2.6} />{v}</span>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const FIELDS: {label: string; v: string; tag: string; y: number; at: number}[] = [
  {label: 'SIREN acheteur', v: '552 100 55', tag: 'SIREN erronés', y: 228, at: 20.4},
  {label: 'Code fournisseur', v: 'FRN-0042  ≠  FRN-042 (ERP)', tag: 'Référentiels incohérents', y: 330, at: 21.8},
  {label: 'N° de commande · adresse', v: '— non renseigné —', tag: 'Données incomplètes', y: 432, at: 23.2},
  {label: 'Prix unitaire', v: '12,50 €   (contrat : 11,90 €)', tag: 'Prix incorrects', y: 534, at: 24.6},
];

const Invoice: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill style={{background: C.bg}}>
    <Glow color="rgba(224,101,93,0.10)" y="50%" />
    <div style={{position: 'absolute', left: 170, top: 90, width: 820, height: 760, background: C.paper, borderRadius: 10, padding: '44px 52px', boxShadow: '0 40px 120px rgba(0,0,0,.7)', transform: `rotate(-1.5deg) scale(${1 + 0.04 * ramp(t, 19.6, 28)})`, opacity: ramp(t, 19.6, 20.0)}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
        <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 46, color: C.ink}}>FACTURE</div>
        <div style={{fontFamily: SANS, fontSize: 20, color: '#6b6658'}}>FA-2026-11240 · Factur-X</div>
      </div>
      <div style={{height: 2, background: C.ink, margin: '18px 0 28px', opacity: 0.8}} />
      {FIELDS.map((f) => {
        const on = ramp(t, f.at, f.at + 0.15);
        return (
          <div key={f.label} style={{position: 'absolute', left: 52, right: 52, top: f.y, height: 82, padding: '10px 16px', borderRadius: 8, outline: `${4 * on}px solid rgba(224,101,93,${on})`, background: `rgba(224,101,93,${0.12 * on})`}}>
            <div style={{fontFamily: SANS, fontSize: 18, color: '#6b6658', letterSpacing: '.06em', textTransform: 'uppercase'}}>{f.label}</div>
            <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 30, color: on > 0.5 ? '#b3261e' : C.ink, marginTop: 4}}>{f.v}</div>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 52, right: 52, bottom: 50, display: 'flex', justifyContent: 'space-between', fontFamily: SANS, fontSize: 24, color: C.ink, borderTop: `1px solid #c9c2b0`, paddingTop: 20}}>
        <span>Total TTC</span><span style={{fontWeight: 700}}>14 760,00 €</span>
      </div>
    </div>
    {FIELDS.map((f, i) => {
      const p = pop(t, f.at, 0.45);
      if (p <= 0) return null;
      return (
        <div key={f.tag} style={{position: 'absolute', left: 1050, top: 150 + i * 150, display: 'flex', alignItems: 'center', gap: 24, opacity: Math.min(1, p * 2), transform: `translateX(${(1 - Math.min(1, p)) * 60}px) scale(${0.9 + 0.1 * p})`}}>
          <div style={{width: 18, height: 18, borderRadius: 99, background: C.red, boxShadow: `0 0 20px ${C.red}`}} />
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 64, color: C.text, letterSpacing: '-.01em'}}>{f.tag}</div>
        </div>
      );
    })}
    <div style={{position: 'absolute', left: 1050, right: 60, top: 780, opacity: ramp(t, 25.8, 26.4), fontFamily: SERIF, fontStyle: 'italic', fontSize: 40, color: C.goldText, lineHeight: 1.25}}>
      La réforme ne crée pas ces faiblesses.<br />Elle les révèle.
    </div>
  </AbsoluteFill>
);

export const Accel: React.FC<{dur: number}> = ({dur}) => {
  const t = useT();
  return (
    <Scene dur={dur} fadeIn={0} fadeOut={0.5}>
      {t < 11.8 ? <Montage t={t} /> : null}
      {t >= 11.8 && t < 14.6 ? <Alarm t={t} /> : null}
      {t >= 14.6 && t < 19.6 ? <Status t={t} /> : null}
      {t >= 19.6 ? <Invoice t={t} /> : null}
      <Captions cues={CUES} />
    </Scene>
  );
};
