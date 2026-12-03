import React from 'react';
import {interpolate, Easing, useCurrentFrame, random, AbsoluteFill} from 'remotion';
import {FPS} from './timeline';

export const C = {
  bg: '#0a0a0d', surface: '#14151b', surface2: '#1a1c23', surface3: '#23262f',
  line: '#2b2e38', line2: '#3d414e',
  text: '#f5f1e6', text2: '#bab3a4', text3: '#948d7e',
  gold: '#d4af37', gold2: '#c9a227', goldText: '#d9b74a', onGold: '#16140c',
  red: '#e0655d', amber: '#e5a83e', blue: '#6fa5db', green: '#58c48d',
  paper: '#efeadf', ink: '#1d1b17',
};
export const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
export const SANS = 'Inter, ui-sans-serif, -apple-system, "Segoe UI", sans-serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const useT = () => useCurrentFrame() / FPS;
export const ramp = (t: number, a: number, b: number, from = 0, to = 1, ease = Easing.bezier(0.25, 0.1, 0.25, 1)) =>
  interpolate(t, [a, b], [from, to], {...clamp, easing: ease});
export const out = Easing.bezier(0.16, 1, 0.3, 1);
/** opacity 0→1 at a, 1→0 at b */
export const win = (t: number, a: number, b: number, f = 0.35) =>
  Math.max(0, Math.min(ramp(t, a, a + f), 1 - ramp(t, b - f, b)));
/** damped spring-ish pop 0→1 with slight overshoot */
export const pop = (t: number, a: number, d = 0.5) => {
  if (t <= a) return 0;
  const x = Math.min(1, (t - a) / d);
  return 1 - Math.exp(-6 * x) * Math.cos(x * 7.5);
};
export const shake = (t: number, a: number, amp = 14, dur = 0.45) => {
  if (t < a || t > a + dur) return {x: 0, y: 0};
  const k = 1 - (t - a) / dur;
  const f = Math.floor(t * FPS);
  return {x: (random('sx' + f) - 0.5) * 2 * amp * k, y: (random('sy' + f) - 0.5) * 2 * amp * k};
};

export const Label: React.FC<{children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties}> = ({children, color = C.text3, size = 20, style}) => (
  <div style={{fontFamily: SANS, fontWeight: 600, fontSize: size, letterSpacing: '0.16em', textTransform: 'uppercase', color, ...style}}>{children}</div>
);

/** Documentary subtitles — stand-in for the future voice-over. */
export const Captions: React.FC<{cues: [number, number, string][]; bottom?: number}> = ({cues, bottom = 84}) => {
  const t = useT();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {cues.map(([a, b, s], i) => {
        const o = win(t, a, b, 0.25);
        if (o <= 0) return null;
        return (
          <div key={i} style={{position: 'absolute', left: 0, right: 0, bottom, display: 'flex', justifyContent: 'center', opacity: o, transform: `translateY(${(1 - ramp(t, a, a + 0.4, 0, 1, out)) * 12}px)`}}>
            <div style={{maxWidth: 1380, textAlign: 'center', fontFamily: SERIF, fontStyle: 'italic', fontSize: 46, lineHeight: 1.28, color: C.text, textShadow: '0 2px 18px rgba(0,0,0,.95), 0 0 4px rgba(0,0,0,.9)'}}>{s}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const Scene: React.FC<{children: React.ReactNode; dur: number; fadeIn?: number; fadeOut?: number; bg?: string}> = ({children, dur, fadeIn = 0.25, fadeOut = 0.25, bg = C.bg}) => {
  const t = useT();
  const o = Math.min(fadeIn ? ramp(t, 0, fadeIn) : 1, fadeOut ? 1 - ramp(t, dur - fadeOut, dur) : 1);
  return <AbsoluteFill style={{background: bg, opacity: o, overflow: 'hidden'}}>{children}</AbsoluteFill>;
};

export const Glow: React.FC<{color?: string; y?: string; o?: number}> = ({color = 'rgba(212,175,55,0.16)', y = '-10%', o = 1}) => (
  <AbsoluteFill style={{opacity: o, background: `radial-gradient(ellipse 70% 55% at 50% ${y}, ${color}, transparent 70%)`}} />
);

export const Grain: React.FC = () => {
  const f = Math.floor(useCurrentFrame() / 2);
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay', opacity: 0.09}}>
      <svg width="100%" height="100%">
        <filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 50} /></filter>
        <rect width="100%" height="100%" filter="url(#n)" />
      </svg>
    </AbsoluteFill>
  );
};
export const Vignette: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse 85% 80% at 50% 50%, transparent 55%, rgba(0,0,0,.65) 100%)'}} />
);

/* ---------- icons (24×24 stroke) ---------- */
const P: Record<string, React.ReactNode> = {
  scales: <><path d="M12 3v17M7 21h10M4 7c3 .5 5-1 8-1s5 1.5 8 1" /><path d="M4 7l-2.5 6h5zM20 7l-2.5 6h5z" /></>,
  cash: <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="3" /><path d="M6 9v.01M18 15v.01" /></>,
  cpu: <><rect x="6" y="6" width="12" height="12" rx="2" /><rect x="9.5" y="9.5" width="5" height="5" /><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" /></>,
  legal: <><path d="M6 2h9l4 4v16H6z" /><path d="M15 2v4h4M9 11h7M9 15h7M9 19h4" /></>,
  chat: <><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" /><path d="M9 11h.01M12.5 11h.01M16 11h.01" /></>,
  crown: <><path d="M3 18h18M4 8l4 4 4-7 4 7 4-4-2 10H6z" /></>,
  alert: <><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18v.01" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  phone: <><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z" /></>,
  block: <><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></>,
  check: <><path d="M5 12.5l4.5 4.5L19 7" /></>,
  x: <><path d="M6 6l12 12M18 6L6 18" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
};
export const Icon: React.FC<{name: string; size?: number; color?: string; sw?: number}> = ({name, size = 24, color = 'currentColor', sw = 1.8}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">{P[name]}</svg>
);

export const Logo: React.FC<{size?: number}> = ({size = 120}) => (
  <svg width={size} height={size} viewBox="0 0 32 32">
    <defs><linearGradient id="lg" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#d4af37" /><stop offset="1" stopColor="#c9a227" /></linearGradient></defs>
    <rect width="32" height="32" rx="8" fill="url(#lg)" />
    <g transform="translate(4 4)">
      <g fill="none" stroke="#16140c" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.3 7.3C7 7.6 9.3 5.9 12 5.9s5 1.7 7.7 1.4" strokeWidth="1.3" />
        <path d="M4.3 7.6L1.8 13.4M4.3 7.6l2.5 5.8M19.7 7.6l-2.5 5.8M19.7 7.6l2.5 5.8" strokeWidth="0.8" />
      </g>
      <g fill="#16140c">
        <path d="M12 1.2l1 1.7-.6.8.5.7-.5.6.5 1.2-.4.5.4 12.3h-1.8l.4-12.3-.4-.5.5-1.2-.5-.6.5-.7-.6-.8z" />
        <circle cx="12" cy="6.3" r="1.1" /><circle cx="4.3" cy="7.3" r="0.95" /><circle cx="19.7" cy="7.3" r="0.95" />
        <path d="M1.2 13.4h6.2c0 1.6-1.4 2.6-3.1 2.6S1.2 15 1.2 13.4z" /><path d="M16.6 13.4h6.2c0 1.6-1.4 2.6-3.1 2.6s-3.1-1-3.1-2.6z" />
        <path d="M10.4 18.2h3.2l.5 1.4h-4.2z" /><rect x="8.6" y="19.8" width="6.8" height="1.2" rx=".5" /><rect x="7.4" y="21.2" width="9.2" height="1.4" rx=".6" />
      </g>
    </g>
  </svg>
);

/** Notification toast (mail / Teams / platform). */
export const Toast: React.FC<{app: string; title: string; sub?: string; color?: string; icon?: string; style?: React.CSSProperties; w?: number}> = ({app, title, sub, color = C.red, icon = 'alert', style, w = 520}) => (
  <div style={{width: w, background: 'rgba(26,28,35,.96)', border: `1px solid ${C.line2}`, borderRadius: 18, padding: '18px 22px', display: 'flex', gap: 18, alignItems: 'flex-start', boxShadow: '0 20px 50px rgba(0,0,0,.55)', ...style}}>
    <div style={{width: 46, height: 46, borderRadius: 12, background: color + '26', display: 'grid', placeItems: 'center', flexShrink: 0}}><Icon name={icon} size={26} color={color} /></div>
    <div style={{flex: 1, minWidth: 0}}>
      <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: SANS, fontSize: 16, color: C.text3, letterSpacing: '.04em'}}><span>{app}</span><span>à l'instant</span></div>
      <div style={{fontFamily: SANS, fontWeight: 650, fontSize: 24, color: C.text, marginTop: 4}}>{title}</div>
      {sub ? <div style={{fontFamily: SANS, fontSize: 18, color: C.text2, marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{sub}</div> : null}
    </div>
  </div>
);
