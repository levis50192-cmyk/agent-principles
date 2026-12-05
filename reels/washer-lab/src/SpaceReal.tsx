import React, {useLayoutEffect, useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill, Easing, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import '@fontsource/noto-sans-tc/700.css';
import '@fontsource/noto-sans-tc/900.css';

export const FPS = 30;
export const DURATION = 24 * FPS;
const FONT = '"Noto Sans TC", sans-serif';
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = Easing.bezier(0.45, 0, 0.2, 1);
const out = Easing.bezier(0.22, 1, 0.36, 1);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
type V3 = [number, number, number];

// shots (seconds)
export const S = {hook: 0, iss: 1.8, burn: 3.2, water: 5.0, tumble: 8.5, spin: 11.5, works: 16.0, open: 17.6, end: 20.0};

// ---------------------------------------------------------------- motion model
const K_BODY = 0.16; // drum inertia / body inertia (illustrative)
function drumW(t: number) {
  if (t < S.tumble) return 0;
  if (t < S.spin) return 1.8 * ease(seg(t, S.tumble, S.tumble + 0.4));
  if (t < S.open - 0.3) return 1.8 + 52 * ease(seg(t, S.spin, S.spin + 2.6));
  return 53.8 * (1 - ease(seg(t, S.open - 0.3, S.open + 0.9)));
}
function drumAng(t: number) { let a = 0; for (let x = S.tumble; x < t; x += 1 / 60) a += drumW(x) / 60; return a; }

// ---------------------------------------------------------------- textures / geometry
function holeAlpha() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#000';
  for (let y = 10; y < 256; y += 18) for (let x = (y / 18) % 2 ? 9 : 0; x < 512; x += 18) { g.beginPath(); g.arc(x, y, 3.6, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
}
function earthTex() {
  const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#0b3d7a'); grd.addColorStop(0.5, '#1660b0'); grd.addColorStop(1, '#0b3d7a');
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 11; i++) { const cx = rnd(i) * W, cy = H * 0.2 + rnd(i + 9) * H * 0.6; for (let k = 0; k < 30; k++) { g.fillStyle = k % 3 ? '#2f5e33' : '#7a6b45'; g.beginPath(); g.arc(cx + (rnd(i * 50 + k) - 0.5) * 140, cy + (rnd(i * 50 + k + 7) - 0.5) * 70, 6 + rnd(k + i) * 22, 0, Math.PI * 2); g.fill(); } }
  g.globalAlpha = 0.28; g.fillStyle = '#fff';
  for (let i = 0; i < 1400; i++) { g.beginPath(); g.ellipse(rnd(i + 3000) * W, rnd(i + 5000) * H, 4 + rnd(i) * 22, 2 + rnd(i + 1) * 5, 0.15, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function panelTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const g = cv.getContext('2d')!;
  g.fillStyle = '#e8e4d8'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = (x + y) % 3 ? '#efece2' : '#dedacb'; g.fillRect(x * 128 + 5, y * 128 + 5, 118, 118);
    g.fillStyle = '#b8b3a3'; [[14, 14], [110, 14], [14, 110], [110, 110]].forEach(([a, b]) => { g.beginPath(); g.arc(x * 128 + a, y * 128 + b, 4, 0, 7); g.fill(); });
    if ((x * 7 + y * 3) % 5 === 0) { g.fillStyle = '#2b4a8b'; g.fillRect(x * 128 + 30, y * 128 + 50, 60, 16); g.fillStyle = '#c8c3b3'; g.fillRect(x * 128 + 30, y * 128 + 80, 40, 6); }
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function frontPanelGeo() {
  const s = new THREE.Shape(); s.moveTo(-0.3, -0.425); s.lineTo(0.3, -0.425); s.lineTo(0.3, 0.33); s.lineTo(-0.3, 0.33); s.lineTo(-0.3, -0.425);
  const h = new THREE.Path(); h.absarc(0, 0.025, 0.205, 0, Math.PI * 2, true); s.holes.push(h);
  return new THREE.ExtrudeGeometry(s, {depth: 0.012, bevelEnabled: false, curveSegments: 48});
}
function shirtGeo() {
  const s = new THREE.Shape(); const w = 0.06, h = 0.065;
  s.moveTo(-w * 0.55, -h); s.lineTo(w * 0.55, -h); s.lineTo(w * 0.55, h * 0.35); s.lineTo(w, h * 0.15); s.lineTo(w * 1.15, h * 0.55); s.lineTo(w * 0.45, h);
  s.quadraticCurveTo(0, h * 0.7, -w * 0.45, h); s.lineTo(-w * 1.15, h * 0.55); s.lineTo(-w, h * 0.15); s.lineTo(-w * 0.55, h * 0.35); s.lineTo(-w * 0.55, -h);
  const g = new THREE.ExtrudeGeometry(s, {depth: 0.014, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 3, curveSegments: 8}); g.center(); return g;
}

// ---------------------------------------------------------------- scene plumbing
const EnvCtx = React.createContext<THREE.Texture | null>(null);
const useEnv = () => React.useContext(EnvCtx);
const EnvProvider: React.FC<{exposure: number; children: React.ReactNode}> = ({exposure, children}) => {
  const {gl} = useThree();
  const env = useMemo(() => { const pm = new THREE.PMREMGenerator(gl); const e = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); return e; }, [gl]);
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = exposure; gl.outputColorSpace = THREE.SRGBColorSpace;
  return <EnvCtx.Provider value={env}>{children}</EnvCtx.Provider>;
};
const Cam: React.FC<{pos: V3; tgt: V3; fov: number}> = ({pos, tgt, fov}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => { camera.position.set(...pos); camera.fov = fov; camera.near = 0.02; camera.far = 200; camera.updateProjectionMatrix(); camera.lookAt(...tgt); }, [pos, tgt, fov, camera]);
  return null;
};

// ---------------------------------------------------------------- ISS interior module
const Module: React.FC = () => {
  const texs = useMemo(() => { const base = panelTex(); const mk = (w: number, h: number) => { const t2 = base.clone(); t2.needsUpdate = true; t2.repeat.set(w / 1.2, h / 1.2); return t2; }; return {sq: mk(2.4, 2.4), side: mk(5.5, 2.4), tb: mk(2.4, 5.5)}; }, []);
  const bagGeo = useMemo(() => new RoundedBoxGeometry(0.42, 0.3, 0.5, 2, 0.06), []);
  const wall = (pos: V3, rot: V3, w: number, h: number, key: string) => {
    const t2 = w === h ? texs.sq : w > h ? texs.side : texs.tb;
    return <mesh key={key} position={pos} rotation={rot}><planeGeometry args={[w, h]} /><meshLambertMaterial map={t2} /></mesh>;
  };
  const rails: V3[] = [[-1.05, 0.6, -0.6], [-1.05, -0.6, 0.4], [1.05, 0.5, -1.4], [1.05, -0.7, 0.2]];
  return (
    <group>
      {wall([0, 0, -3.5], [0, 0, 0], 2.4, 2.4, 'b')}
      {wall([-1.2, 0, -0.75], [0, Math.PI / 2, 0], 5.5, 2.4, 'l')}
      {wall([1.2, 0, -0.75], [0, -Math.PI / 2, 0], 5.5, 2.4, 'r')}
      {wall([0, 1.2, -0.75], [Math.PI / 2, 0, 0], 2.4, 5.5, 't')}
      {wall([0, -1.2, -0.75], [-Math.PI / 2, 0, 0], 2.4, 5.5, 'f')}
      {/* hatch on back wall */}
      <mesh position={[0, 0, -3.48]}><torusGeometry args={[0.55, 0.05, 16, 48]} /><meshStandardMaterial color="#b9bfc8" metalness={0.7} roughness={0.35} /></mesh>
      <mesh position={[0, 0, -3.49]}><circleGeometry args={[0.52, 48]} /><meshStandardMaterial color="#cfd3d8" roughness={0.6} /></mesh>
      {/* light strips */}
      {[-2.6, -1.2, 0.2].map((z) => [-1, 1].map((s) => (
        <mesh key={`${z}${s}`} position={[s * 0.7, 1.19, z]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[0.18, 0.7]} /><meshStandardMaterial color="#fff" emissive="#fff8e8" emissiveIntensity={2.2} /></mesh>
      )))}
      {/* handrails */}
      {rails.map((p, i) => (
        <group key={i} position={p}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.022, 0.022, 0.6, 12]} /><meshStandardMaterial color="#7f9fc6" metalness={0.3} roughness={0.4} /></mesh>
          {[-0.28, 0.28].map((z) => <mesh key={z} position={[Math.sign(-p[0]) * -0.04, 0, z]}><boxGeometry args={[0.08, 0.03, 0.03]} /><meshStandardMaterial color="#7f9fc6" /></mesh>)}
        </group>
      ))}
      {/* cargo bags */}
      {[[-0.95, -0.95, -2.4], [0.9, 0.95, -2.8], [0.95, -0.9, -1.8], [-0.9, 0.92, -1.6]].map((p, i) => (
        <mesh key={i} position={p as V3} geometry={bagGeo}><meshStandardMaterial color={['#e7dcc0', '#d9ccaa', '#e4e0d6', '#cdbf9c'][i]} roughness={0.95} /></mesh>
      ))}
      {/* laptop on the right wall */}
      <group position={[1.12, 0.15, -1.0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh><boxGeometry args={[0.42, 0.28, 0.02]} /><meshStandardMaterial color="#1b1e24" roughness={0.4} /></mesh>
        <mesh position={[0, 0, 0.012]}><planeGeometry args={[0.38, 0.24]} /><meshStandardMaterial color="#0a1a2a" emissive="#3a8fd8" emissiveIntensity={0.9} /></mesh>
      </group>
      {/* cable bundles */}
      {[[-1.12, 1.0], [1.12, -1.05], [-1.12, -1.08]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, -0.75]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 5.5, 10]} /><meshStandardMaterial color={['#2f2f33', '#6b5a3a', '#3d4a5c'][i]} roughness={0.8} /></mesh>
      ))}
      <pointLight position={[0, 0.9, 0.6]} intensity={2.2} distance={6} color="#fff6e6" />
      <pointLight position={[0, 0.8, -2]} intensity={1.6} distance={6} color="#fff6e6" />
    </group>
  );
};

// ---------------------------------------------------------------- washer
type Blob = {p: V3; r: number};
const Washer: React.FC<{t: number; drum: number; door: number; blobs: Blob[]; inDrum: Blob[]; clothesStick: number; drops: number}> = ({t, drum, door, blobs, inDrum, clothesStick, drops}) => {
  const alpha = useMemo(() => holeAlpha(), []);
  const front = useMemo(() => frontPanelGeo(), []);
  const shirt = useMemo(() => shirtGeo(), []);
  const shells = useMemo(() => [[[-0.294, 0, -0.006], [0.016, 0.85, 0.59]], [[0.294, 0, -0.006], [0.016, 0.85, 0.59]], [[0, 0, -0.296], [0.6, 0.85, 0.016]], [[0, 0.419, -0.006], [0.6, 0.016, 0.59]], [[0, -0.419, -0.006], [0.6, 0.016, 0.59]]].map(([p, s]) => ({p: p as V3, g: new RoundedBoxGeometry(s[0], s[1], s[2], 3, 0.007)})), []);
  const env = useEnv();
  const DY = 0.025; // drum centre relative to cabinet centre
  const cols = ['#d94848', '#3b6fd8', '#e8a530', '#2e9e72', '#9b59d0', '#e05a96'];
  return (
    <group>
      {shells.map((s, i) => <mesh key={i} position={s.p} geometry={s.g}><meshStandardMaterial color="#f3f4f6" roughness={0.3} /></mesh>)}
      <mesh geometry={front} position={[0, 0, 0.283]}><meshStandardMaterial color="#f3f4f6" roughness={0.3} /></mesh>
      <group position={[0, 0.375, 0.31]}>
        <mesh><boxGeometry args={[0.6, 0.1, 0.02]} /><meshStandardMaterial color="#e3e6eb" roughness={0.35} /></mesh>
        <mesh position={[0.17, 0, 0.018]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 0.025, 32]} /><meshStandardMaterial color="#b9c0ca" metalness={0.7} roughness={0.25} /></mesh>
        <mesh position={[0.02, 0, 0.012]}><boxGeometry args={[0.12, 0.04, 0.005]} /><meshStandardMaterial color="#0b1220" emissive="#22d3ee" emissiveIntensity={drum !== 0 ? 0.9 : 0.4} /></mesh>
        <mesh position={[-0.18, 0, 0.012]}><boxGeometry args={[0.16, 0.05, 0.006]} /><meshStandardMaterial color="#d5d9df" roughness={0.4} /></mesh>
      </group>
      {/* gasket + tub */}
      <mesh position={[0, DY, 0.285]}><torusGeometry args={[0.2, 0.024, 12, 64]} /><meshStandardMaterial color="#3d4450" roughness={0.85} /></mesh>
      <mesh position={[0, DY, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.25, 0.25, 0.42, 48, 1, true]} /><meshStandardMaterial color="#4b5563" roughness={0.6} side={THREE.BackSide} /></mesh>
      {/* drum */}
      <group position={[0, DY, 0.03]} rotation={[0, 0, drum]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.22, 0.22, 0.32, 64, 1, true]} /><meshStandardMaterial alphaMap={alpha} alphaTest={0.5} color="#d6dbe2" metalness={0.9} roughness={0.25} side={THREE.DoubleSide} envMap={env} /></mesh>
        <mesh position={[0, 0, -0.16]}><circleGeometry args={[0.22, 48]} /><meshStandardMaterial color="#aeb6c1" metalness={0.7} roughness={0.35} /></mesh>
        {[0, 1, 2].map((k) => { const a = k * Math.PI * 2 / 3; return <mesh key={k} position={[Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0]} rotation={[0, 0, a]}><boxGeometry args={[0.045, 0.03, 0.3]} /><meshStandardMaterial color="#e5e7eb" metalness={0.4} roughness={0.35} /></mesh>; })}
        {/* clothes: float in the middle, then pressed onto the wall and carried round */}
        {cols.map((c, i) => {
          const a = i * (Math.PI * 2 / 6) + 0.3;
          const fx = Math.cos(i * 2.1 + t * 0.4) * 0.07, fy = Math.sin(i * 1.7 + t * 0.5) * 0.07, fz = ((i % 3) - 1) * 0.08;
          const wx = Math.cos(a) * 0.185, wy = Math.sin(a) * 0.185;
          const k = clothesStick;
          // floating positions are given in world-ish frame, so undo drum rotation for them
          const ca = Math.cos(-drum), sa = Math.sin(-drum);
          const rx = fx * ca - fy * sa, ry = fx * sa + fy * ca;
          return <mesh key={i} geometry={shirt} position={[lerp(rx, wx, k), lerp(ry, wy, k), fz]} rotation={[lerp(t * 0.6 + i, 0, k), lerp(t * 0.4 + i * 2, Math.PI / 2, k), lerp(t * 0.3 + i, a + Math.PI / 2, k)]} scale={i % 2 ? 0.5 : 0.62}><meshStandardMaterial color={c} roughness={0.95} /></mesh>;
        })}
        {inDrum.map((b, i) => <mesh key={i} position={b.p} scale={[1, 1, 1]}><sphereGeometry args={[b.r, 18, 12]} /><meshStandardMaterial color="#bfe6ff" transparent opacity={0.55} roughness={0.05} metalness={0.1} envMapIntensity={1.8} depthWrite={false} envMap={env} /></mesh>)}
      </group>
      {/* free floating water inside the tub (not rotating) */}
      {blobs.map((b, i) => { const w = Math.sin(t * 5 + i * 1.3) * 0.08; return <mesh key={i} position={b.p} scale={[1 + w, 1 - w, 1]}><sphereGeometry args={[b.r, 18, 12]} /><meshStandardMaterial color="#bfe6ff" transparent opacity={0.55} roughness={0.05} metalness={0.1} envMapIntensity={1.8} depthWrite={false} envMap={env} /></mesh>; })}
      {/* droplets flung against the tub during spin */}
      {drops > 0 && Array.from({length: 40}, (_, i) => { const ph = (t * 2.2 + i * 0.137) % 1; const a = i * 2.39 + Math.floor(t * 2.2 + i * 0.137) * 0.7; const r = 0.215 + ph * 0.03; return <mesh key={i} position={[Math.cos(a) * r, DY + Math.sin(a) * r, ((i * 37) % 28) / 100 - 0.11]}><sphereGeometry args={[0.007, 6, 6]} /><meshStandardMaterial color="#9fdcff" transparent opacity={(1 - ph) * drops} /></mesh>; })}
      {/* door, hinged on the left */}
      <group position={[-0.2, DY, 0.325]} rotation={[0, -door * 1.9, 0]}>
        <group position={[0.2, 0, 0]}>
          <mesh><torusGeometry args={[0.2, 0.028, 16, 64]} /><meshStandardMaterial color="#d4d9e0" metalness={0.55} roughness={0.22} envMap={env} /></mesh>
          <mesh position={[0, 0, -0.01]}><circleGeometry args={[0.185, 64]} /><meshStandardMaterial color="#9fb3c6" transparent opacity={0.22} roughness={0.05} depthWrite={false} envMap={env} /></mesh>
          <mesh position={[0.205, 0, 0.01]}><boxGeometry args={[0.03, 0.09, 0.03]} /><meshStandardMaterial color="#cfd5df" metalness={0.6} roughness={0.3} /></mesh>
        </group>
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- exterior: Earth, ISS, capsule
const Stars: React.FC = () => {
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(); const p: number[] = []; for (let i = 0; i < 1500; i++) { const u = rnd(i) * 2 - 1, th = rnd(i + 9000) * Math.PI * 2, r = 80; p.push(Math.sqrt(1 - u * u) * Math.cos(th) * r, u * r, Math.sqrt(1 - u * u) * Math.sin(th) * r); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; }, []);
  return <points geometry={geo}><pointsMaterial color="#ffffff" size={0.25} sizeAttenuation /></points>;
};
const IssModel: React.FC = () => (
  <group>
    <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, 2.4, 8]} /><meshStandardMaterial color="#b8bec7" metalness={0.6} roughness={0.4} /></mesh>
    {[-1.0, -0.65, 0.65, 1.0].map((x) => [-1, 1].map((s) => (
      <mesh key={`${x}${s}`} position={[x, s * 0.38, 0]}><boxGeometry args={[0.26, 0.62, 0.01]} /><meshStandardMaterial color="#1e2f6b" metalness={0.5} roughness={0.25} emissive="#0a1440" emissiveIntensity={0.3} /></mesh>
    )))}
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.09, 0.09, 0.9, 20]} /><meshStandardMaterial color="#e9eaec" roughness={0.5} /></mesh>
    <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.08, 0.08, 0.5, 20]} /><meshStandardMaterial color="#dcdde0" roughness={0.5} /></mesh>
    {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 0, -0.35]}><boxGeometry args={[0.18, 0.05, 0.3]} /><meshStandardMaterial color="#e8e1c8" roughness={0.6} /></mesh>)}
  </group>
);
const Exterior: React.FC<{t: number}> = ({t}) => {
  const etex = useMemo(() => earthTex(), []);
  const burn = seg(t, S.burn, S.water);
  const cp: V3 = [lerp(0.2, -0.25, burn), lerp(0.45, -1.7, Math.pow(burn, 1.3)), lerp(-2.4, -3.2, burn)];
  const glow = seg(t, S.burn + 0.4, S.burn + 1.0);
  return (
    <group>
      <Stars />
      <directionalLight position={[5, 3, 4]} intensity={3.2} />
      <ambientLight intensity={0.08} />
      <group position={[0, -9.2, -4]} rotation={[-Math.PI / 2 + 0.25, 0, t * 0.03]}>
        <mesh><sphereGeometry args={[7.5, 96, 64]} /><meshStandardMaterial map={etex} roughness={0.85} /></mesh>
      </group>
      <mesh position={[0, -9.2, -4]}><sphereGeometry args={[7.85, 96, 64]} /><meshBasicMaterial color="#6fb6ff" transparent opacity={0.18} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      <group position={[0.25, 0.75, -2.6]} rotation={[0.35, -0.5 + t * 0.04, 0.12]} scale={0.75}><IssModel /></group>
      {t > S.burn - 0.2 && (
        <group position={cp} rotation={[0.2, 0, 0.25]} scale={0.7}>
          <mesh rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.07, 0.11, 24]} /><meshStandardMaterial color="#d8d8d4" metalness={0.3} roughness={0.5} /></mesh>
          {glow > 0 && <>
            <mesh position={[0, -0.03, 0]} scale={[1, 1 + glow * 3, 1]}><sphereGeometry args={[0.09, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshBasicMaterial color="#ff8a2a" transparent opacity={0.85 * glow} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
            <mesh position={[0, 0.25 * glow, 0]}><coneGeometry args={[0.07, 0.6 * glow + 0.01, 20, 1, true]} /><meshBasicMaterial color="#ffb347" transparent opacity={0.55 * glow} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>
            <mesh position={[0, -0.04, 0]}><sphereGeometry args={[0.13 + glow * 0.05, 20, 14]} /><meshBasicMaterial color="#ffd37a" transparent opacity={0.35 * glow} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
          </>}
        </group>
      )}
    </group>
  );
};

// ---------------------------------------------------------------- interior shot logic
const BL = Array.from({length: 9}, (_, i) => ({x: (rnd(i + 11) * 2 - 1) * 0.12, y: (rnd(i + 23) * 2 - 1) * 0.12, z: (rnd(i + 31) * 2 - 1) * 0.08, r: 0.025 + rnd(i + 5) * 0.03}));
const SPRAY = Array.from({length: 26}, (_, i) => { const th = rnd(i + 70) * Math.PI * 2, ph = rnd(i + 80) * 0.9; return {d: [Math.cos(th) * Math.sin(ph) * 0.8, Math.sin(th) * Math.sin(ph) * 0.8, Math.cos(ph) * 1.2 + 0.4] as V3, sp: 0.6 + rnd(i + 90) * 1.0, r: 0.02 + rnd(i + 30) * 0.05}; });

const Interior: React.FC<{t: number}> = ({t}) => {
  const env = useEnv();
  const drum = drumAng(t);
  const body = -K_BODY * drum;
  const door = t < S.water - 0.3 ? 0 : 0;
  const doorOpen = ease(seg(t, S.open, S.open + 0.5));
  const fill = seg(t, S.water + 0.3, S.water + 1.9);
  const spinK = ease(seg(t, S.spin + 0.3, S.spin + 1.6));
  const free: Blob[] = [], inDrum: Blob[] = [];
  const DY = 0.025;
  BL.forEach((b, i) => {
    const appear = seg(fill, i / BL.length, i / BL.length + 0.25);
    if (appear <= 0) return;
    const r = b.r * out(appear);
    const p: V3 = [b.x + Math.sin(t * 0.7 + i) * 0.03, DY + b.y + Math.cos(t * 0.6 + i) * 0.03, 0.03 + b.z];
    if (t < S.spin + 0.3) free.push({p, r});
    else if (t < S.open) { const a = i * 0.7; const rr = lerp(Math.hypot(b.x, b.y), 0.19, spinK); inDrum.push({p: [Math.cos(a) * rr, Math.sin(a) * rr, b.z], r: r * (1 - 0.55 * spinK)}); }
  });
  // spray after the door opens (in washer-local frame, flying toward +z)
  const sprayK = seg(t, S.open + 0.15, S.end + 4);
  const spray: Blob[] = sprayK > 0 ? SPRAY.map((s, i) => { const e = out(sprayK); return {p: [s.d[0] * s.sp * e * 1.6, DY + s.d[1] * s.sp * e * 1.6, 0.25 + s.d[2] * s.sp * e * 1.4] as V3, r: s.r * (0.5 + e)}; }) : [];
  const clothesStick = ease(seg(t, S.tumble + 0.1, S.tumble + 0.9));
  const drops = t > S.spin + 1.2 && t < S.open ? 1 : 0;
  // washer drift
  const enter = out(seg(t, 0, 1.4));
  const wp: V3 = [lerp(0.9, 0, enter) + Math.sin(t * 0.5) * 0.03, Math.sin(t * 0.8) * 0.03, lerp(-1.2, 0, enter)];
  const wr: V3 = [Math.sin(t * 0.4) * 0.08 + (t > S.end ? (t - S.end) * 0.1 : 0), lerp(0.9, 0.35, enter) + Math.sin(t * 0.3) * 0.05, body + Math.sin(t * 0.5) * 0.04];
  return (
    <group>
      <Module />
      <hemisphereLight args={['#fffaf0', '#b8b0a0', 1.1]} />
      <directionalLight position={[1, 2, 3]} intensity={1.5} />
      <group position={wp} rotation={wr}>
        <Washer t={t} drum={drum} door={doorOpen} blobs={[...free, ...spray]} inDrum={inDrum} clothesStick={clothesStick} drops={drops} />
      </group>
      {/* blobs drifting through the cabin at the end */}
      {t > S.end - 0.5 && Array.from({length: 12}, (_, i) => { const p: V3 = [(rnd(i + 300) * 2 - 1) * 0.9 + Math.sin(t * 0.3 + i) * 0.1, (rnd(i + 330) * 2 - 1) * 0.8 + Math.cos(t * 0.25 + i) * 0.1, (rnd(i + 360) * 2 - 1) * 1.0 + 0.2]; const w = Math.sin(t * 4 + i) * 0.07; return <mesh key={i} position={p} scale={[1 + w, 1 - w, 1]}><sphereGeometry args={[0.03 + rnd(i) * 0.06, 24, 16]} /><meshStandardMaterial color="#bfe6ff" transparent opacity={0.5 * seg(t, S.end - 0.5, S.end + 0.5)} roughness={0.05} metalness={0.1} envMapIntensity={1.8} depthWrite={false} envMap={env} /></mesh>; })}
    </group>
  );
};

// camera per shot
function camFor(t: number): {pos: V3; tgt: V3; fov: number} {
  const d = (a: number) => Math.sin(t * a) * 0.03;
  if (t < S.iss) return {pos: [0.7 + d(0.7), 0.22, 2.25 - t * 0.12], tgt: [0, 0.0, -0.1], fov: 42};
  if (t < S.water) return {pos: [0, 0.2, 1.2 - (t - S.iss) * 0.06], tgt: [0, -0.1, -2.6], fov: 50};
  if (t < S.tumble) return {pos: [0.22 + d(0.6), 0.1, 1.3 - (t - S.water) * 0.06], tgt: [0, 0.02, 0], fov: 38};
  if (t < S.spin) return {pos: [-0.3 + d(0.6), 0.08, 1.15], tgt: [0, 0.02, 0], fov: 38};
  if (t < S.works) { const u = ease(seg(t, S.spin, S.spin + 1.5)); return {pos: [lerp(0.2, 0.35, u), lerp(0.08, 0.2, u), lerp(1.0, 2.0, u)], tgt: [0, 0, 0], fov: 42}; }
  if (t < S.end) { const u = ease(seg(t, S.open - 0.2, S.open + 0.8)); return {pos: [lerp(0.3, 0.15, u), lerp(0.15, 0.08, u), lerp(1.4, 1.9, u)], tgt: [0, 0.02, 0], fov: 44}; }
  return {pos: [0.4 + d(0.4), 0.1, 2.3 + (t - S.end) * 0.05], tgt: [0, 0, -0.3], fov: 46};
}

// ---------------------------------------------------------------- overlay text (documentary style)
const Title: React.FC<{t: number; a: number; b: number; lines: {txt: string; hi?: boolean; size?: number}[]; y?: number}> = ({t, a, b, lines, y = 230}) => {
  const k = out(seg(t, a, a + 0.25)) * (1 - seg(t, b - 0.15, b));
  if (k <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: y, textAlign: 'center', opacity: k, transform: `translateY(${(1 - k) * 24}px)`}}>
      {lines.map((l, i) => (
        <div key={i} style={{font: `900 ${l.size ?? 86}px/1.22 ${FONT}`, color: l.hi ? '#ffd400' : '#fff', textShadow: '0 4px 18px rgba(0,0,0,0.75), 0 0 2px rgba(0,0,0,0.9)', letterSpacing: 2}}>{l.txt}</div>
      ))}
    </div>
  );
};
const Sub: React.FC<{t: number; a: number; b: number; txt: string}> = ({t, a, b, txt}) => {
  const k = seg(t, a, a + 0.15) * (1 - seg(t, b - 0.12, b));
  if (k <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1560, textAlign: 'center', opacity: k}}>
      <span style={{display: 'inline-block', background: 'rgba(0,0,0,0.62)', color: '#fff', font: `700 50px/1.3 ${FONT}`, padding: '14px 34px', borderRadius: 14}}>{txt}</span>
    </div>
  );
};

export const SpaceReal: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const ext = t >= S.iss && t < S.water;
  const c = camFor(t);
  // quick white flash on cuts
  const cuts = [S.iss, S.water, S.tumble, S.spin, S.end];
  const flash = Math.max(0, ...cuts.map((x) => 1 - Math.abs(t - x) / 0.12)) * 0.35;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <ThreeCanvas width={1080} height={1920} dpr={0.62} gl={{antialias: false, localClippingEnabled: true}}>
        <EnvProvider exposure={ext ? 1.0 : 1.05}>
          <Cam pos={c.pos} tgt={c.tgt} fov={c.fov} />
          {ext ? <Exterior t={t} /> : <Interior t={t} />}
        </EnvProvider>
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
      <Title t={t} a={0} b={S.iss} lines={[{txt: '在太空用滾筒洗衣機', size: 84}, {txt: '會發生什麼事？', hi: true, size: 112}]} />
      <Title t={t} a={S.iss} b={S.burn} lines={[{txt: '其實太空站上', size: 80}, {txt: '沒有洗衣機', hi: true, size: 110}]} />
      <Title t={t} a={S.burn} b={S.water} lines={[{txt: '髒衣服直接丟掉', size: 80}, {txt: '跟貨運船一起燒掉', hi: true, size: 96}]} />
      <Title t={t} a={S.water + 0.6} b={S.tumble} lines={[{txt: '加水之後…', size: 80}, {txt: '全變成水球', hi: true, size: 110}]} />
      <Sub t={t} a={S.water + 1.0} b={S.tumble} txt="沒有重力，水不會沉到底" />
      <Title t={t} a={S.tumble} b={S.spin} lines={[{txt: '衣服不會摔下來', hi: true, size: 100}]} />
      <Sub t={t} a={S.tumble + 0.3} b={S.spin} txt="滾筒靠衣服摔落來洗，這裡等於沒洗" />
      <Title t={t} a={S.spin} b={S.spin + 1.6} lines={[{txt: '開始脫水…', size: 90}]} />
      <Title t={t} a={S.spin + 1.6} b={S.works} lines={[{txt: '整台洗衣機', size: 84}, {txt: '反著轉起來！', hi: true, size: 112}]} />
      <Sub t={t} a={S.spin + 1.8} b={S.works} txt="沒固定住，機身就往反方向轉" />
      <Title t={t} a={S.works} b={S.end} lines={[{txt: '但脫水居然有效', hi: true, size: 104}]} />
      <Sub t={t} a={S.works + 0.2} b={S.open} txt="旋轉本身就能把水甩出去，不需要重力" />
      <Sub t={t} a={S.open + 0.2} b={S.end} txt="只是一開門，水球飄滿整個艙" />
      <Title t={t} a={S.end} b={24.2} lines={[{txt: '難怪太空站上', size: 84}, {txt: '不放洗衣機', hi: true, size: 112}]} />
      <Title t={t} a={S.end + 1.4} b={24.2} y={1460} lines={[{txt: '下一集把洗衣機帶去哪？', size: 58}, {txt: '留言告訴我', hi: true, size: 66}]} />
      <AbsoluteFill style={{background: '#fff', opacity: flash}} />
      <div style={{position: 'absolute', left: 60, top: 60, font: `700 30px ${FONT}`, color: 'rgba(255,255,255,0.85)', letterSpacing: 3}}>洗衣機實驗室</div>
    </AbsoluteFill>
  );
};
