import React from 'react';
import {AbsoluteFill, Audio, staticFile, random, useCurrentFrame} from 'remotion';
import {C, SERIF, SANS, Label, Logo, Icon, Grain, ramp, win, pop, out, shake} from '../lib';
import {VoTrack, makeDuck, VoClip} from '../VoTrack';

export const T_FPS = 30;
export const T_TOTAL = 57;
const TAU = Math.PI * 2;
const BAR = 132; // letterbox (2.39:1)

// When each narrated line starts (seconds). Order matches the ElevenLabs take.
export const VO_AT = [1.5, 4.6, 9.3, 13.4, 19.8, 23.6, 30.2, 34.6, 41.2, 47.4];
const load = (): {file: string; lines: [number, number][]} | null => { try { return require('../vo/teaser.json'); } catch { return null; } };
const vo = load();
export const T_CLIPS: VoClip[] = vo ? vo.lines.slice(0, VO_AT.length).map(([a, b], i) => ({file: vo.file, a, b, at: VO_AT[i]})) : [];

/* ---------------- the river of invoices ---------------- */
const N = 230;
const P = Array.from({length: N}, (_, i) => ({
  ph: random('ph' + i), sp: 0.045 + random('sp' + i) * 0.05,
  lane: (random('l1' + i) + random('l2' + i) - 1) * 80, sz: 0.55 + random('sz' + i) * 0.9,
  rot: (random('ro' + i) - 0.5) * 50,
  red: i === 41 ? 9.0 : random('rr' + i) < 0.6 ? 13.1 + Math.pow(random('ra' + i), 1.4) * 5 : 99,
}));
const riverY = (u: number, t: number) => Math.sin(u * TAU * 1.5 + t * 0.5) * 46;

const River: React.FC<{t: number; y: number; reds: boolean; sag?: number; allRed?: number; speed?: number}> = ({t, y, reds, sag = 0, allRed = 99, speed = 1}) => {
  const items = P.map((p, i) => {
    const redAt = reds ? Math.min(p.red, allRed + random('ar' + i) * 1.2) : allRed + random('ar' + i) * 1.2;
    const isRed = t >= redAt;
    const tt = isRed ? redAt : t;
    const u = p.ph + tt * p.sp * speed;
    let x = (u % 1) * 2300 - 190;
    const xr = x / 1920;
    let yy = y + p.lane * (1 - 0.25 * Math.sin(xr * Math.PI)) + riverY(xr, tt) + sag * Math.sin(Math.min(1, Math.max(0, xr)) * Math.PI);
    let o = 0.9, s = p.sz, glow = 0;
    if (isRed) {
      const hover = i === 41 && reds ? 1.6 : 0.25;
      const d = t - redAt;
      x += d * p.sp * 2300 * 0.25;
      const f = Math.max(0, d - hover);
      yy += 520 * f * f;
      glow = Math.max(0, 1 - d / 2.5);
      if (i === 41 && reds) s = p.sz * (1 + 1.4 * win(t, 9.0, 11.2, 0.3));
      o = yy > 1100 ? 0 : 1;
    }
    return {x, y: yy, o, s, rot: p.rot + (isRed ? (t - redAt) * 200 * (p.rot > 0 ? 1 : -1) : 0), isRed, glow};
  });
  const rect = (q: (typeof items)[0], k: number, blur = false) => (
    <rect key={k} x={-8 * q.s} y={-10.5 * q.s} width={16 * q.s} height={21 * q.s} rx={2} fill={q.isRed ? C.red : C.gold} opacity={q.o * (blur ? 0.7 : 0.95)} transform={`translate(${q.x} ${q.y}) rotate(${q.rot})`} />
  );
  return (
    <>
      <svg width={1920} height={1080} style={{position: 'absolute', filter: 'blur(9px)', opacity: 0.8}}>{items.map((q, k) => rect(q, k, true))}</svg>
      <svg width={1920} height={1080} style={{position: 'absolute'}}>{items.map((q, k) => rect(q, k))}</svg>
    </>
  );
};

/* ---------------- helpers ---------------- */
const Big: React.FC<{children: React.ReactNode; o: number; size?: number; color?: string; top?: number; style?: React.CSSProperties}> = ({children, o, size = 96, color = C.text, top, style}) =>
  o <= 0 ? null : (
    <AbsoluteFill style={{justifyContent: top === undefined ? 'center' : 'flex-start', alignItems: 'center', paddingTop: top, opacity: o}}>
      <div style={{fontFamily: SERIF, fontSize: size, color, textAlign: 'center', lineHeight: 1.08, textShadow: '0 4px 40px rgba(0,0,0,.9)', ...style}}>{children}</div>
    </AbsoluteFill>
  );

const RGB: React.FC<{text: string; t: number; size?: number}> = ({text, t, size = 210}) => {
  const f = Math.floor(t * 30);
  const j = (s: string) => (random(s + f) - 0.5) * 30;
  const base: React.CSSProperties = {position: 'absolute', fontFamily: SANS, fontWeight: 800, fontSize: size, whiteSpace: 'nowrap'};
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
      <div style={{...base, color: '#ff2b2b', transform: `translate(${j('r')}px,${j('q') / 3}px)`, mixBlendMode: 'screen'}}>{text}</div>
      <div style={{...base, color: '#22e0ff', transform: `translate(${j('c')}px,${j('w') / 3}px)`, mixBlendMode: 'screen'}}>{text}</div>
      <div style={{...base, color: '#fff', opacity: 0.85}}>{text}</div>
    </AbsoluteFill>
  );
};

/* ---------------- 1+2 : flow, then the rejects ---------------- */
const Flow: React.FC<{t: number}> = ({t}) => {
  const k = shake(t, 13.4, 8, 0.5);
  const quake = ramp(t, 13, 17.6) * 7;
  const qx = (random('qx' + Math.floor(t * 30)) - 0.5) * quake, qy = (random('qy' + Math.floor(t * 30)) - 0.5) * quake;
  const stamps = Array.from({length: 26}, (_, i) => ({a: 13.6 + i * 0.15, x: 160 + random('sx' + i) * 1500, y: 200 + random('sy' + i) * 640, r: (random('sr' + i) - 0.5) * 40, s: 0.7 + random('ss' + i) * 0.8}));
  return (
    <AbsoluteFill style={{opacity: ramp(t, 0.8, 2.4), transform: `translate(${k.x + qx}px,${k.y + qy}px)`}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 70% 35% at 50% 47%, rgba(212,175,55,${0.13 * (1 - ramp(t, 13, 17))}), transparent 70%)`}} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 60% at 50% 60%, rgba(224,101,93,${0.22 * ramp(t, 13, 17.5)}), transparent 70%)`}} />
      <River t={t} y={500} reds={true} />
      {stamps.map((s, i) => {
        const p = pop(t, s.a, 0.3);
        if (p <= 0) return null;
        return <div key={i} style={{position: 'absolute', left: s.x, top: s.y, transform: `rotate(${s.r}deg) scale(${(2 - Math.min(1, p)) * s.s})`, opacity: Math.min(1, p * 2) * 0.9, border: `4px solid ${C.red}`, borderRadius: 8, padding: '4px 16px', fontFamily: SANS, fontWeight: 800, fontSize: 34, letterSpacing: '.12em', color: C.red}}>REJETÉ</div>;
      })}
      <Big o={win(t, 1.6, 7.6, 0.6)} top={BAR + 50} size={30} style={{fontFamily: SANS, fontWeight: 600, letterSpacing: '.5em', color: C.goldText}}>8 SEPTEMBRE 2026</Big>
      <Big o={win(t, 2.4, 8.2, 0.8)} size={190} style={{fontWeight: 700, letterSpacing: '.02em', marginTop: 560}}>GO-LIVE</Big>
      <Big o={win(t, 4.6, 8.2, 0.5)} top={BAR + 110} size={54} style={{fontStyle: 'italic', color: C.text2}}>Tout fonctionne.</Big>
      {/* the single reject */}
      <Big o={win(t, 9.4, 12.6, 0.4)} top={BAR + 60} size={64} style={{fontStyle: 'italic'}}>Puis… un rejet.</Big>
      <Big o={win(t, 13.4, 16.8, 0.15)} size={250} color={C.red} style={{fontFamily: SANS, fontWeight: 800, transform: `scale(${1.2 - 0.2 * ramp(t, 13.4, 14, 0, 1, out)})`}}>× 1 000</Big>
    </AbsoluteFill>
  );
};

const Glitch: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill style={{background: Math.floor(t * 8) % 2 ? '#2a0606' : '#0e0203'}}>
    <AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,.05) 0 2px, transparent 2px 5px)'}} />
    <RGB t={t} text={t < 18.4 ? 'CYBERATTAQUE ?' : 'PANNE ?'} size={t < 18.4 ? 210 : 260} />
  </AbsoluteFill>
);

/* ---------------- 3 : the river holds, the foundations crack ---------------- */
const BLOCKS = ['SIREN', 'RÉFÉRENTIELS', 'DONNÉES', 'PRIX'];
const crackPath = (i: number) => {
  let x = 60 + random('cx' + i) * 260, y = 0; const pts = [`M${x} ${y}`];
  while (y < 170) { y += 18 + random('cy' + i + y) * 26; x += (random('cdx' + i + y) - 0.5) * 70; pts.push(`L${x.toFixed(0)} ${Math.min(170, y).toFixed(0)}`); }
  return pts.join(' ');
};
const Reveal: React.FC<{t: number}> = ({t}) => {
  const cam = 300 * (1 - ramp(t, 20.8, 23.2, 0, 1, Easing3));
  const fall = ramp(t, 27.0, 29.6);
  const sag = 260 * ramp(t, 27.2, 29.8, 0, 1, (x) => x * x);
  const k = shake(t, 27.0, 18, 1.2);
  return (
    <AbsoluteFill style={{transform: `translate(${k.x}px, ${cam + k.y}px)`}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 70% 30% at 50% 40%, rgba(212,175,55,${0.15 * (1 - fall)}), transparent 70%)`}} />
      {/* pillars */}
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        {BLOCKS.map((_, i) => { const cx = 155 + i * 410 + 190; return <line key={i} x1={cx} x2={cx} y1={470} y2={700} stroke={C.gold} strokeOpacity={0.25 * (1 - fall)} strokeWidth={2} strokeDasharray="6 8" />; })}
      </svg>
      <River t={t} y={410} reds={false} sag={sag} allRed={27.3} speed={0.7} />
      {BLOCKS.map((b, i) => {
        const x = 155 + i * 410, cr = ramp(t, 24.0 + i * 0.6, 24.4 + i * 0.6);
        const fr = Math.max(0, t - 27.0 - i * 0.12);
        const dy = 600 * fr * fr, rot = fr * 40 * (i % 2 ? 1 : -1);
        const jit = cr > 0 && t < 27 ? (random('bj' + i + Math.floor(t * 30)) - 0.5) * 3 : 0;
        return (
          <div key={b} style={{position: 'absolute', left: x + jit, top: 700 + dy, width: 380, height: 170, transform: `rotate(${rot}deg)`, borderRadius: 6, background: 'linear-gradient(160deg, #2b2a28, #171614 70%)', border: '1px solid #3a3833', boxShadow: `inset 0 2px 0 rgba(255,255,255,.06), 0 30px 60px rgba(0,0,0,.7), 0 0 ${60 * cr}px rgba(224,101,93,${0.35 * cr})`, display: 'grid', placeItems: 'center', overflow: 'hidden'}}>
            <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: b.length > 8 ? 40 : 52, letterSpacing: '.14em', color: '#8d877a', textShadow: '0 -1px 0 #000, 0 1px 0 rgba(255,255,255,.08)'}}>{b}</div>
            <svg width={380} height={170} style={{position: 'absolute', inset: 0}}>
              <path d={crackPath(i)} fill="none" stroke={C.red} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - cr} style={{filter: 'drop-shadow(0 0 6px #ff4b3e)'}} />
              <path d={crackPath(i + 10)} fill="none" stroke={C.red} strokeWidth={2.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ramp(t, 24.3 + i * 0.6, 24.8 + i * 0.6)} style={{filter: 'drop-shadow(0 0 6px #ff4b3e)'}} />
            </svg>
          </div>
        );
      })}
      <div style={{position: 'absolute', left: 0, right: 0, top: BAR + 40 - cam, textAlign: 'center'}}>
        <div style={{opacity: win(t, 19.8, 23.2, 0.4), fontFamily: SERIF, fontSize: 70, color: C.text}}>Ce n'est pas la plateforme.</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: BAR + 40 - cam, textAlign: 'center'}}>
        <div style={{opacity: win(t, 23.6, 26.9, 0.4), fontFamily: SERIF, fontSize: 80, color: C.text}}>Ce sont vos <span style={{color: C.red}}>données</span>.</div>
      </div>
    </AbsoluteFill>
  );
};
const Easing3 = (x: number) => 1 - Math.pow(1 - x, 3);

/* ---------------- 4 : the seal, then the crisis ---------------- */
const Seal: React.FC<{t: number}> = ({t}) => {
  const p = pop(t, 32.3, 0.35);
  const k = shake(t, 32.35, 26, 0.7);
  const words: [number, string, number, number][] = [[34.6, 'RETARDS DE PAIEMENT', -420, -150], [35.0, 'TVA', 460, -60], [35.4, 'RÉPUTATION', -300, 170], [35.8, 'CLIENTS', 380, 200], [36.2, 'TRÉSORERIE', 0, -230]];
  return (
    <AbsoluteFill style={{background: '#050506', transform: `translate(${k.x}px,${k.y}px)`}}>
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, rgba(194,38,30,${0.28 * win(t, 32.3, 37.5, 0.2)}), transparent 55%)`}} />
      <Big o={win(t, 30.3, 32.3, 0.3)} size={64} style={{fontStyle: 'italic', color: C.text2}}>Et quand l'administration frappe à la porte…</Big>
      {/* shockwaves */}
      {[0, 1, 2].map((i) => {
        const q = ramp(t, 32.35 + i * 0.12, 33.6 + i * 0.12);
        if (q <= 0 || q >= 1) return null;
        const d = 300 + q * 2200;
        return <div key={i} style={{position: 'absolute', left: 960 - d / 2, top: 540 - d / 2, width: d, height: d, borderRadius: '50%', border: `${10 * (1 - q) + 1}px solid rgba(224,101,93,${0.8 * (1 - q)})`}} />;
      })}
      {p > 0 ? (
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: Math.min(1, p * 2) * (1 - ramp(t, 34.4, 35.2)), transform: `scale(${(2.6 - 1.6 * Math.min(1, p)) * (1 + 0.04 * ramp(t, 32.6, 35))}) rotate(-8deg)`}}>
          <svg width={520} height={520} viewBox="0 0 520 520">
            <defs><path id="ring" d="M260 260 m-200 0 a200 200 0 1 1 400 0 a200 200 0 1 1 -400 0" /></defs>
            <circle cx={260} cy={260} r={240} fill="none" stroke="#c2261e" strokeWidth={14} />
            <circle cx={260} cy={260} r={160} fill="none" stroke="#c2261e" strokeWidth={6} />
            <text fill="#c2261e" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={30} letterSpacing={9}><textPath href="#ring">ADMINISTRATION FISCALE · CONTRÔLE FISCAL ·</textPath></text>
            <text x={260} y={285} textAnchor="middle" fill="#c2261e" fontFamily="Inter, sans-serif" fontWeight={800} fontSize={84}>DGFiP</text>
          </svg>
        </AbsoluteFill>
      ) : null}
      {words.map(([a, w, x, y]) => {
        const q = ramp(t, a, a + 1.6, 0, 1, (v) => v * v);
        if (q <= 0 || q >= 1) return null;
        return <div key={w} style={{position: 'absolute', left: 960, top: 540, transform: `translate(-50%,-50%) translate(${x * (0.2 + q * 2)}px, ${y * (0.2 + q * 2)}px) scale(${0.2 + q * 3.2})`, opacity: Math.min(1, q * 4) * (1 - ramp(q, 0.7, 1)), fontFamily: SERIF, fontWeight: 700, fontSize: 60, color: C.text, whiteSpace: 'nowrap', filter: `blur(${q > 0.6 ? (q - 0.6) * 12 : 0}px)`}}>{w}</div>;
      })}
      <Big o={win(t, 34.6, 36.9, 0.3)} top={1080 - BAR - 110} size={52} style={{fontStyle: 'italic', color: C.text2}}>Ce n'est plus un projet.</Big>
      <Big o={ramp(t, 37.0, 37.12) * (1 - ramp(t, 39.6, 40))} size={330} color={C.red} style={{fontFamily: SANS, fontWeight: 800, letterSpacing: '.02em', transform: `scale(${1.5 - 0.5 * ramp(t, 37, 37.5, 0, 1, out) + 0.03 * ramp(t, 37.5, 40)})`}}>CRISE</Big>
    </AbsoluteFill>
  );
};

/* ---------------- 5 : six directions, one decision ---------------- */
const ROLES: [string, string][] = [['scales', 'Fiscalité'], ['cash', 'Trésorerie'], ['cpu', 'Systèmes'], ['legal', 'Juridique'], ['chat', 'Clients'], ['crown', 'Direction']];
const Ring: React.FC<{t: number}> = ({t}) => {
  const R = 285, cx = 960, cy = 540;
  const rot = ramp(t, 40, 47) * 20;
  const lp = pop(t, 45.0, 0.5);
  return (
    <AbsoluteFill style={{background: C.bg}}>
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, rgba(212,175,55,${0.06 + 0.2 * ramp(t, 44.6, 46)}), transparent 50%)`}} />
      <svg width={1920} height={1080} style={{position: 'absolute'}}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={C.gold} strokeOpacity={0.25 * ramp(t, 40.3, 41.2)} strokeWidth={2} />
        {ROLES.map((_, i) => {
          const a = -Math.PI / 2 + (i / 6) * TAU + (rot * Math.PI) / 180;
          return <line key={i} x1={cx + Math.cos(a) * (R - 52)} y1={cy + Math.sin(a) * (R - 52)} x2={cx} y2={cy} stroke={C.gold} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - ramp(t, 44.2 + i * 0.05, 44.9 + i * 0.05)} style={{filter: 'drop-shadow(0 0 6px #d4af37)'}} />;
        })}
      </svg>
      {ROLES.map(([ic, name], i) => {
        const a = -Math.PI / 2 + (i / 6) * TAU + (rot * Math.PI) / 180;
        const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        const on = pop(t, 41.0 + i * 0.45, 0.45);
        return (
          <div key={name} style={{position: 'absolute', left: x - 52, top: y - 52, width: 104, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(1, on * 2)}}>
            <div style={{width: 104, height: 104, borderRadius: 99, display: 'grid', placeItems: 'center', background: '#16171d', border: `3px solid ${C.gold}`, boxShadow: `0 0 ${50 * Math.min(1, on)}px rgba(212,175,55,.5)`, transform: `scale(${0.6 + 0.4 * on})`}}><Icon name={ic} size={50} color={C.gold} /></div>
            <div style={{position: 'absolute', top: y > cy ? 116 : -40, fontFamily: SANS, fontWeight: 600, fontSize: 22, letterSpacing: '.18em', textTransform: 'uppercase', color: C.text, whiteSpace: 'nowrap'}}>{name}</div>
          </div>
        );
      })}
      {lp > 0 ? <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}><div style={{transform: `scale(${lp})`, filter: 'drop-shadow(0 0 40px rgba(212,175,55,.6))'}}><Logo size={130} /></div></AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

/* ---------------- 6 : end ---------------- */
const End: React.FC<{t: number}> = ({t}) => {
  const k = shake(t, 54.6, 10, 0.4);
  return (
    <AbsoluteFill style={{background: C.bg}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 50% at 50% 30%, rgba(212,175,55,0.2), transparent 70%)', opacity: ramp(t, 47, 48.5)}} />
      <Big o={win(t, 47.4, 51.0, 0.5)} size={100}>Le vrai match commence<br /><span style={{color: C.gold}}>après le go-live.</span></Big>
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: ramp(t, 51.1, 51.7), transform: `translateY(${-110 * ramp(t, 53.0, 53.6, 0, 1, out)}px)`}}>
        <Logo size={96} />
        <Label color={C.goldText} size={22} style={{letterSpacing: '.5em', marginTop: 22}}>Serious game</Label>
        <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 92, color: C.text, marginTop: 8}}>Facturation électronique</div>
        <div style={{marginTop: 20, fontFamily: SANS, fontWeight: 700, fontSize: 22, letterSpacing: '.2em', color: C.gold, border: `1.5px solid ${C.gold}`, borderRadius: 999, padding: '10px 28px'}}>ACTE 1 · COMITÉ DE CRISE</div>
      </AbsoluteFill>
      <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: BAR + 40, transform: `translate(${k.x}px,${k.y}px)`}}>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 58, letterSpacing: '.05em', color: C.text, opacity: ramp(t, 53.3, 53.5)}}>CHOISISSEZ VOTRE STRATÉGIE.</div>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 44, letterSpacing: '.07em', color: C.red, marginTop: 8, opacity: ramp(t, 54.6, 54.7), transform: `scale(${1.2 - 0.2 * ramp(t, 54.6, 55, 0, 1, out)})`}}>OU SUBISSEZ LES CONSÉQUENCES.</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const Teaser: React.FC<{music?: boolean; voice?: boolean}> = ({music = true, voice = true}) => {
  const t = useCurrentFrame() / T_FPS;
  const fadeOut = 1 - ramp(t, T_TOTAL - 1.0, T_TOTAL - 0.1);
  const cut = (a: number, b: number) => t >= a && t < b;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <AbsoluteFill style={{opacity: fadeOut}}>
        {cut(0, 17.6) ? <Flow t={t} /> : null}
        {cut(17.6, 19.3) ? <Glitch t={t} /> : null}
        {cut(19.3, 30) ? <AbsoluteFill style={{opacity: ramp(t, 19.3, 19.7) * (1 - ramp(t, 29.6, 30))}}><Reveal t={t} /></AbsoluteFill> : null}
        {cut(30, 40) ? <Seal t={t} /> : null}
        {cut(40, 47) ? <AbsoluteFill style={{opacity: ramp(t, 40, 40.4) * (1 - ramp(t, 46.6, 47))}}><Ring t={t} /></AbsoluteFill> : null}
        {cut(47, T_TOTAL) ? <End t={t} /> : null}
      </AbsoluteFill>
      <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse 85% 80% at 50% 50%, transparent 50%, rgba(0,0,0,.75) 100%)'}} />
      <Grain />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: BAR, background: '#000'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR, background: '#000'}} />
      {music ? <Audio src={staticFile('audio/teaser.wav')} volume={voice ? makeDuck(T_CLIPS, T_FPS, 0.5) : 1} /> : null}
      {voice ? <VoTrack clips={T_CLIPS} fps={T_FPS} /> : null}
    </AbsoluteFill>
  );
};
