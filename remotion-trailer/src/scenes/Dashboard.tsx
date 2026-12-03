import React from 'react';
import {C, SANS, SERIF, Label, Icon} from '../lib';

export type TileState = 'wait' | 'ok' | 'warn' | 'bad';
export type Tile = {label: string; value: string; state: TileState; note?: string; pulse?: number};
const col = (s: TileState) => (s === 'ok' ? C.green : s === 'warn' ? C.amber : s === 'bad' ? C.red : C.text3);

export const Dashboard: React.FC<{title: string; pill: string; pillColor: string; progress?: number; progressLabel?: string; tiles: Tile[]; style?: React.CSSProperties}> = ({title, pill, pillColor, progress, progressLabel, tiles, style}) => (
  <div style={{width: 1340, background: C.surface, border: `1px solid ${C.line}`, borderRadius: 22, padding: 40, boxShadow: '0 40px 120px rgba(0,0,0,.6)', ...style}}>
    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
      <div>
        <Label size={16}>Pilotage · Réforme facturation électronique</Label>
        <div style={{fontFamily: SERIF, fontSize: 44, color: C.text, marginTop: 6}}>{title}</div>
      </div>
      <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 18, letterSpacing: '.12em', color: pillColor, border: `1.5px solid ${pillColor}`, background: pillColor + '18', borderRadius: 999, padding: '10px 20px'}}>{pill}</div>
    </div>
    {progress !== undefined ? (
      <div style={{marginTop: 30}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SANS, fontSize: 18, color: C.text2, marginBottom: 10}}><span>{progressLabel}</span><span style={{fontVariantNumeric: 'tabular-nums'}}>{Math.round(progress * 100)} %</span></div>
        <div style={{height: 12, background: C.surface3, borderRadius: 99, overflow: 'hidden'}}>
          <div style={{height: '100%', width: `${progress * 100}%`, background: progress >= 1 ? C.green : `linear-gradient(90deg, ${C.gold2}, ${C.gold})`, borderRadius: 99}} />
        </div>
      </div>
    ) : null}
    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22, marginTop: 30}}>
      {tiles.map((tl, i) => {
        const c = col(tl.state);
        return (
          <div key={i} style={{background: C.surface2, border: `1px solid ${tl.state === 'wait' ? C.line : c + '88'}`, borderRadius: 16, padding: '24px 28px', display: 'flex', alignItems: 'center', gap: 22, boxShadow: tl.pulse ? `0 0 ${40 * tl.pulse}px ${c}55` : 'none'}}>
            <div style={{width: 58, height: 58, borderRadius: 14, background: c + '22', display: 'grid', placeItems: 'center'}}>
              <Icon name={tl.state === 'ok' ? 'check' : tl.state === 'wait' ? 'block' : tl.state === 'bad' ? 'x' : 'alert'} size={30} color={c} sw={2.4} />
            </div>
            <div style={{flex: 1}}>
              <div style={{fontFamily: SANS, fontSize: 20, color: C.text2}}>{tl.label}</div>
              <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 38, color: tl.state === 'wait' ? C.text3 : C.text, fontVariantNumeric: 'tabular-nums'}}>{tl.value}</div>
            </div>
            {tl.note ? <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 16, color: c, letterSpacing: '.08em', textTransform: 'uppercase'}}>{tl.note}</div> : null}
          </div>
        );
      })}
    </div>
  </div>
);
