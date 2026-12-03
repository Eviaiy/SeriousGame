import React from 'react';
import {C, SANS, Icon} from '../lib';

export const ROLES = [
  {name: 'Directeur fiscal', icon: 'scales', quote: 'Quel est notre risque TVA réel ?'},
  {name: 'DAF', icon: 'cash', quote: 'Combien de cash perdons-nous chaque semaine ?'},
  {name: 'DSI', icon: 'cpu', quote: 'Je peux corriger le système ce soir.'},
  {name: 'Juridique', icon: 'legal', quote: 'Tout ce que nous écrivons nous engage.'},
  {name: 'Relation client', icon: 'chat', quote: 'Que répondons-nous aux clients ?'},
  {name: 'Direction générale', icon: 'crown', quote: 'Nous devons décider maintenant.', dg: true},
];

/** Top-down crisis table; lit[i] in 0..1, active = index spotlighted. */
export const Table: React.FC<{lit: number[]; active?: number; rx?: number; ry?: number; labels?: boolean}> = ({lit, active = -1, rx = 330, ry = 210, labels = true}) => {
  const W = rx * 2 + 300, H = ry * 2 + 300;
  const cx = W / 2, cy = H / 2;
  return (
    <div style={{position: 'relative', width: W, height: H}}>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        <defs><radialGradient id="tb" cx="50%" cy="40%"><stop offset="0" stopColor="#23262f" /><stop offset="1" stopColor="#14151b" /></radialGradient></defs>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#tb)" stroke={C.gold} strokeOpacity={0.55} strokeWidth={3} />
        <ellipse cx={cx} cy={cy} rx={rx - 26} ry={ry - 26} fill="none" stroke={C.line2} strokeWidth={1} />
      </svg>
      {ROLES.map((r, i) => {
        const a = -Math.PI / 2 + (i / ROLES.length) * Math.PI * 2 + Math.PI / 6;
        const x = cx + Math.cos(a) * (rx + 70);
        const y = cy + Math.sin(a) * (ry + 70);
        const l = lit[i] ?? 0;
        const col = r.dg ? C.gold : C.goldText;
        const on = i === active;
        return (
          <div key={i} style={{position: 'absolute', left: x - 50, top: y - 50, width: 100, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <div style={{width: 100, height: 100, borderRadius: 99, display: 'grid', placeItems: 'center', background: l > 0 ? (r.dg ? `rgba(212,175,55,${0.25 * l})` : `rgba(26,28,35,1)`) : '#101217', border: `3px solid ${l > 0 ? col : C.line}`, boxShadow: on ? `0 0 60px rgba(212,175,55,.55)` : l > 0 ? '0 0 20px rgba(212,175,55,.15)' : 'none', opacity: 0.35 + 0.65 * l, transform: `scale(${on ? 1.12 : 1})`}}>
              <Icon name={r.icon} size={48} color={l > 0 ? col : C.text3} sw={1.7} />
            </div>
            {labels ? <div style={{marginTop: 12, fontFamily: SANS, fontWeight: 600, fontSize: 18, color: l > 0 ? C.text : C.text3, whiteSpace: 'nowrap', opacity: 0.4 + 0.6 * l}}>{r.name}</div> : null}
          </div>
        );
      })}
    </div>
  );
};
