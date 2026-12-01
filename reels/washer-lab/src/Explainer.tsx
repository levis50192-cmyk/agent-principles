import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ease, back, seg, clamp, FONT} from './Bullet';

export const DURATION = 15 * 30;
const K = '#262626';
const PAPER = '#eadfc6';
const RED = '#d8343c';
const F = (s: number) => Math.round(s * 30);

// beats (frames)
const B = {intro: 0, p1: F(3), p2: F(5), p3: F(7), p4: F(9), sum: F(11.2), cta: F(13.6)};

// ---------------------------------------------------------------- primitives
// sticker look: white halo under a dark outline
const Stk: React.FC<{children: React.ReactNode; halo?: number}> = ({children, halo = 16}) => (
  <g>
    <g stroke="#fff" strokeWidth={halo} strokeLinejoin="round" fill="#fff">{children}</g>
    <g>{children}</g>
  </g>
);
const Tag: React.FC<{x: number; y: number; text: string; k: number; rot?: number; size?: number}> = ({x, y, text, k, rot = -3, size = 40}) => {
  if (k <= 0) return null;
  const w = [...text].length * size + 36;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${back(k)})`} opacity={clamp(k * 3)}>
      <rect x={4} y={-size * 0.95 + 4} width={w} height={size * 1.5} fill="rgba(0,0,0,0.25)" />
      <rect x={0} y={-size * 0.95} width={w} height={size * 1.5} fill="#fff" stroke={K} strokeWidth={5} />
      <text x={w / 2} y={size * 0.18} fontSize={size} fill={K} textAnchor="middle" fontFamily={FONT} fontWeight={900}>{text}</text>
    </g>
  );
};
const Banner: React.FC<{x: number; y: number; text: string; k: number; w?: number; size?: number; rot?: number}> = ({x, y, text, k, w = 520, size = 76, rot = 2}) => {
  if (k <= 0) return null;
  return (
    <g transform={`translate(${x},${y + (1 - ease(k)) * -60}) rotate(${rot})`} opacity={clamp(k * 2)}>
      <rect x={-w / 2 + 8} y={-62 + 10} width={w} height={124} fill="rgba(0,0,0,0.35)" />
      <rect x={-w / 2} y={-62} width={w} height={124} fill="#2c3550" stroke="#11162a" strokeWidth={6} />
      <rect x={-w / 2 + 10} y={-52} width={w - 20} height={104} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={3} />
      <text x={0} y={size * 0.34} fontSize={size} fill="#fff" textAnchor="middle" fontFamily={FONT} fontWeight={900} letterSpacing={4}>{text}</text>
    </g>
  );
};
const Stamp: React.FC<{x: number; y: number; text: string; f: number; at: number; size?: number; rot?: number}> = ({x, y, text, f, at, size = 50, rot = -7}) => {
  const k = seg(f, at, at + 6);
  if (k <= 0) return null;
  const sc = 2.2 - 1.2 * Math.pow(k, 2);
  const w = [...text].length * size + 48;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${sc})`} opacity={clamp(k * 2)}>
      <rect x={-w / 2} y={-size * 0.95} width={w} height={size * 1.75} rx={10} fill="rgba(255,255,255,0.85)" stroke={RED} strokeWidth={7} />
      <rect x={-w / 2 + 9} y={-size * 0.95 + 9} width={w - 18} height={size * 1.75 - 18} rx={6} fill="none" stroke={RED} strokeWidth={3} />
      <text x={0} y={size * 0.38} fontSize={size} fill={RED} textAnchor="middle" fontFamily={FONT} fontWeight={900}>{text}</text>
    </g>
  );
};

// flat washer icon (centre origin, ~200 x 240)
const WasherIcon: React.FC<{face?: 'ok' | 'shock' | 'dizzy' | 'sad'; door?: React.ReactNode; f?: number}> = ({face = 'ok', door, f = 0}) => (
  <g>
    <Stk>
      <rect x={-100} y={-120} width={200} height={240} rx={22} fill="#f6f4ee" stroke={K} strokeWidth={6} />
    </Stk>
    <rect x={-100} y={60} width={200} height={60} rx={0} fill="#dcd8cc" opacity={0.6} />
    <line x1={-98} y1={-72} x2={98} y2={-72} stroke={K} strokeWidth={5} />
    <rect x={-82} y={-106} width={56} height={22} rx={4} fill="#25303c" />
    <circle cx={70} cy={-95} r={13} fill="#d9dce2" stroke={K} strokeWidth={4} />
    {face === 'dizzy'
      ? [-20, 20].map((x) => <path key={x} d={`M ${x - 7} -55 l 14 14 M ${x + 7} -55 l -14 14`} stroke={K} strokeWidth={4} />)
      : face === 'shock'
      ? [-20, 20].map((x) => <circle key={x} cx={x} cy={-48} r={7} fill="#fff" stroke={K} strokeWidth={3} />)
      : [-20, 20].map((x) => <circle key={x} cx={x} cy={-48} r={4.5} fill={K} />)}
    {face === 'sad' && <path d="M -10 -30 q 10 -8 20 0" stroke={K} strokeWidth={4} fill="none" />}
    <circle cx={0} cy={25} r={66} fill="#c9ced7" stroke={K} strokeWidth={6} />
    <circle cx={0} cy={25} r={50} fill="#cfe8f6" stroke={K} strokeWidth={4} />
    <g transform="translate(0,25)">{door}</g>
    <path d="M -30 -2 a 40 40 0 0 1 22 -16" stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.8} />
  </g>
);
const WaterBlob: React.FC<{x: number; y: number; r: number; f: number; i: number}> = ({x, y, r, f, i}) => {
  const w = Math.sin(f * 0.2 + i) * 0.1;
  return (
    <g transform={`translate(${x},${y})`}>
      <ellipse rx={r * (1 + w)} ry={r * (1 - w)} fill="#6fbff0" stroke={K} strokeWidth={4} />
      <ellipse cx={-r * 0.35} cy={-r * 0.35} rx={r * 0.25} ry={r * 0.15} fill="#fff" />
    </g>
  );
};
const Shirt: React.FC<{x: number; y: number; rot: number; c: string; s?: number}> = ({x, y, rot, c, s = 1}) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <path d="M -22 -16 L -8 -22 Q 0 -16 8 -22 L 22 -16 L 28 -4 L 16 0 L 16 22 L -16 22 L -16 0 L -28 -4 Z" fill={c} stroke={K} strokeWidth={4} strokeLinejoin="round" />
  </g>
);

// panel with halftone background
const Panel: React.FC<{x: number; y: number; w: number; h: number; bg: string; dot: string; id: string; k: number; children?: React.ReactNode}> = ({x, y, w, h, bg, dot, id, k, children}) => {
  if (k <= 0) return null;
  const e = back(k);
  return (
    <g transform={`translate(${x + w / 2},${y + h / 2 + (1 - e) * 120}) scale(${0.9 + 0.1 * e})`} opacity={clamp(k * 2.5)}>
      <defs>
        <pattern id={`ht-${id}`} width={18} height={18} patternUnits="userSpaceOnUse"><circle cx={9} cy={9} r={3.2} fill={dot} /></pattern>
        <clipPath id={`pc-${id}`}><rect x={-w / 2} y={-h / 2} width={w} height={h} /></clipPath>
      </defs>
      <rect x={-w / 2 + 8} y={-h / 2 + 10} width={w} height={h} fill="rgba(0,0,0,0.3)" />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={bg} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={`url(#ht-${id})`} />
      <g clipPath={`url(#pc-${id})`}>{children}</g>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" stroke={K} strokeWidth={8} />
      <rect x={-w / 2 + 8} y={-h / 2 + 8} width={w - 16} height={h - 16} fill="none" stroke="#fff" strokeWidth={4} opacity={0.8} />
    </g>
  );
};

const SUBS: [number, number, string][] = [
  [0, B.p1, '如果把滾筒洗衣機帶上太空站…'],
  [B.p1, B.p2, '水不會沉到底，全部聚成水球'],
  [B.p2, B.p3, '衣服黏在筒壁跟著轉，根本摔不下來'],
  [B.p3, B.p4, '沒固定的話，滾筒一轉，機身就往反方向轉'],
  [B.p4, B.sum, '但旋轉能把水甩出去，脫水反而有效'],
  [B.sum, B.cta, '所以太空站上沒有洗衣機，髒衣服直接燒掉'],
  [B.cta, F(15), '下一集想看什麼丟進洗衣機？留言告訴我'],
];

export const Explainer: React.FC = () => {
  const f = useCurrentFrame();
  const top = 540, H = 880; // content box
  const pw = 236, ph = 500, py = top + 170, gap = 14, px0 = (1080 - (pw * 4 + gap * 3)) / 2;
  const sumK = ease(seg(f, B.sum, B.sum + 10));
  const introOut = ease(seg(f, B.p1 - 8, B.p1 + 4));
  const sub = SUBS.find(([a, b]) => f >= a && f < b);
  const subK = sub ? seg(f, sub[0], sub[0] + 5) : 0;
  const panels = [
    {id: 'a', at: B.p1, bg: '#dbe8f3', dot: '#c3d6e8', tag: '變水球', draw: () => <g>{[[-45, -40, 32], [40, -10, 26], [-20, 50, 38], [55, 70, 20], [10, -95, 18]].map(([x, y, r], i) => <WaterBlob key={i} x={x + Math.sin(f * 0.05 + i) * 8} y={y + Math.cos(f * 0.06 + i) * 8} r={r} f={f} i={i} />)}</g>},
    {id: 'b', at: B.p2, bg: '#efe2c8', dot: '#e0cfab', tag: '不會掉', draw: () => <g><circle r={92} fill="#cfe8f6" stroke={K} strokeWidth={6} /><g transform={`rotate(${f * 4})`}>{['#e05a5a', '#3f73d6', '#eaa83a'].map((c, i) => { const a = (i / 3) * Math.PI * 2; return <Shirt key={i} x={Math.cos(a) * 66} y={Math.sin(a) * 66} rot={(a * 180) / Math.PI + 90} c={c} />; })}</g><path d="M 0 118 l 0 30 M -12 136 l 12 12 l 12 -12" stroke={RED} strokeWidth={6} fill="none" opacity={0.0} /></g>},
    {id: 'c', at: B.p3, bg: '#f2d9dc', dot: '#e8c2c7', tag: '反著轉', draw: () => { const a = -(f - B.p3) * 2.2; return <g><g transform={`rotate(${a}) scale(0.5)`}><WasherIcon face={f - B.p3 > 30 ? 'dizzy' : 'shock'} door={<g transform={`rotate(${(f - B.p3) * 12})`}><Shirt x={0} y={-28} rot={0} c="#e05a5a" s={0.8} /></g>} /></g>{[0, 180].map((o) => <path key={o} transform={`rotate(${a + o})`} d="M 0 -104 A 104 104 0 0 0 -74 -74" stroke={K} strokeWidth={7} fill="none" markerEnd="" />)}{[0, 180].map((o) => <path key={'h' + o} transform={`rotate(${a + o}) translate(-74,-74) rotate(-45)`} d="M -14 -10 L 0 10 L 14 -10" stroke={K} strokeWidth={7} fill="none" strokeLinejoin="round" />)}</g>; }},
    {id: 'd', at: B.p4, bg: '#e2def3', dot: '#cfc9ea', tag: '居然有效', draw: () => <g><circle r={70} fill="#cfe8f6" stroke={K} strokeWidth={6} /><g transform={`rotate(${f * 12})`}>{[0, 1, 2, 3].map((i) => <rect key={i} x={-6} y={-70} width={12} height={16} fill="#9aa4b4" transform={`rotate(${i * 90})`} />)}</g>{Array.from({length: 12}, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.2, p = ((f * 0.04 + i * 0.37) % 1); return <circle key={i} cx={Math.cos(a) * (76 + p * 50)} cy={Math.sin(a) * (76 + p * 50)} r={9 * (1 - p) + 3} fill="#6fbff0" stroke={K} strokeWidth={3} opacity={1 - p} />; })}</g>},
  ];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs>
          <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={3} /><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.2  0 0 0 0.16 0" /></filter>
        </defs>
        {/* fixed title */}
        <text x={540} y={395} fontSize={72} fill="#ffd21f" textAnchor="middle" fontFamily={FONT} fontWeight={900} stroke="#000" strokeWidth={8} paintOrder="stroke">15秒看懂《太空洗衣機》</text>
        <text x={540} y={485} fontSize={56} fill="#fff" textAnchor="middle" fontFamily={FONT} fontWeight={900} stroke="#000" strokeWidth={7} paintOrder="stroke">在太空用滾筒洗衣機會怎樣？</text>
        {/* paper box */}
        <rect x={0} y={top} width={1080} height={H} fill={PAPER} />
        <rect x={0} y={top} width={1080} height={H} filter="url(#grain)" />
        {/* intro: banner + washer + stamp */}
        {introOut < 1 && (
          <g opacity={1 - introOut} transform={`translate(0,${introOut * -40})`}>
            <Banner x={520} y={top + 120} text="太空洗衣機" k={seg(f, 2, 14)} />
            <Stamp x={860} y={top + 110} text="實驗中" f={f} at={20} size={44} rot={-8} />
            <g transform={`translate(540,${top + 470 + Math.sin(f * 0.08) * 14}) rotate(${Math.sin(f * 0.06) * 8}) scale(${1.25 * back(seg(f, 6, 20))})`}><WasherIcon face="ok" door={<g transform={`rotate(${f * 2})`}><Shirt x={-14} y={-6} rot={20} c="#3f73d6" s={0.8} /><Shirt x={16} y={10} rot={-30} c="#e05a5a" s={0.7} /></g>} /></g>
            {[[230, 330], [860, 380], [180, 760], [900, 800], [300, 560]].map(([x, y], i) => <g key={i} transform={`translate(${x},${top - 250 + y})`}><path d="M 0 -14 L 4 -4 L 14 0 L 4 4 L 0 14 L -4 4 L -14 0 L -4 -4 Z" fill="#fff" stroke={K} strokeWidth={3} opacity={0.5 + 0.5 * Math.abs(Math.sin(f * 0.1 + i))} /></g>)}
          </g>
        )}
        {/* four panels */}
        {f >= B.p1 - 2 && (
          <g opacity={1 - 0.75 * sumK} transform={`translate(0,${sumK * 40})`}>
            <Banner x={540} y={top + 92} text="太空洗衣機" k={seg(f, B.p1 - 4, B.p1 + 6)} w={460} size={64} rot={-1.5} />
            {panels.map((p, i) => (
              <g key={p.id}>
                <Panel x={px0 + i * (pw + gap)} y={py} w={pw} h={ph} bg={p.bg} dot={p.dot} id={p.id} k={seg(f, p.at, p.at + 12)}>{f >= p.at ? p.draw() : null}</Panel>
                <Tag x={px0 + i * (pw + gap) + 14} y={py + 52} text={p.tag} k={seg(f, p.at + 10, p.at + 18)} rot={i % 2 ? 3 : -3} size={i === 3 ? 34 : 40} />
              </g>
            ))}
          </g>
        )}
        {/* summary */}
        {sumK > 0 && (
          <g>
            <Banner x={540} y={top + 330} text="所以太空站上" k={seg(f, B.sum, B.sum + 10)} w={600} size={70} rot={-2} />
            <Stamp x={540} y={top + 520} text="沒有洗衣機" f={f} at={B.sum + 14} size={84} rot={-6} />
            <g opacity={ease(seg(f, B.sum + 26, B.sum + 36))} transform={`translate(540,${top + 700})`}>
              <Tag x={-300} y={14} text="髒衣服" k={seg(f, B.sum + 26, B.sum + 34)} rot={-3} size={40} />
              <path d="M -100 0 L 20 0 M 0 -16 L 20 0 L 0 16" stroke={K} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <Tag x={50} y={14} text="直接燒掉" k={seg(f, B.sum + 32, B.sum + 40)} rot={3} size={40} />
              <path transform={`translate(270,${-10 + Math.sin(f * 0.6) * 3})`} d="M 0 -40 Q 22 -14 14 8 Q 26 0 22 -14 Q 40 10 22 32 Q 0 44 -22 32 Q -36 12 -16 -10 Q -14 6 -4 8 Q -14 -16 0 -40 Z" fill="#ff8a2a" stroke={K} strokeWidth={4} opacity={seg(f, B.sum + 38, B.sum + 44)} />
            </g>
          </g>
        )}
        {/* subtitle inside the paper box */}
        {sub && (
          <text x={540} y={top + H - 52} fontSize={50} fill="#2a2a2a" textAnchor="middle" fontFamily={FONT} fontWeight={900} opacity={subK} stroke={PAPER} strokeWidth={10} paintOrder="stroke">{sub[2]}</text>
        )}
      </svg>
    </AbsoluteFill>
  );
};
