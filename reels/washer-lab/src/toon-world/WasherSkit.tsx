// 太空洗衣機（互動短劇版）：太空人和洗衣機在太空站裡的一場洗衣災難。
// Look modules (ink / lens blur / grade / two-tone / card shading / Pen) adapted from
// mromidev/claude-animated-shorts (MIT, see src/toon/LICENSE). Story, characters and world are our own.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {AbsoluteFill, getInputProps, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import {BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode} from 'postprocessing';
import {InkPass, NOINK, noInkFallback} from './toon/ink';
import {LensBlur} from './toon/lensblur';
import {GradeEffect, GRADES} from './toon/grade';
import {twoTone, TONE} from './toon/shade';
import {cardShade, CARD_K} from './toon/cardshade';
import {ctex, rep, jit} from './toon/paint';
import {Pen, bodyFront, INK, mix, Expr} from './toon/toon';
import '@fontsource/noto-sans-tc/900.css';

export const FPS = 30;
export const DURATION = 30 * FPS;
const FONT = '"Noto Sans TC", sans-serif';
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const sm = (x: number) => x * x * x * (x * (6 * x - 15) + 10);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
type V3 = [number, number, number];
type P2 = [number, number];

// ---------------------------------------------------------------- story timeline (seconds)
export const T = {enter: 0, water: 3.2, blobFly: 4.0, blobOff: 7.4, tumble: 8.2, spin: 12.6, grab: 13.6, burst: 18.6, drink: 20.2, end: 23.6, cta: 28.4};

// ---------------------------------------------------------------- painted textures
const panelTex = (seed: string) => ctex('issPanel' + seed, 1024, 1024, (g, r) => {
  g.fillStyle = '#e6e1d3'; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    const x0 = x * 512, y0 = y * 512;
    g.fillStyle = jit(r, '#ebe6d9', 0.035, 3, 0.2); g.fillRect(x0 + 6, y0 + 6, 500, 500);
    // soft painted strokes
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.06})`; g.fillRect(x0 + 10 + r() * 480, y0 + 10 + r() * 480, 40 + r() * 140, 6 + r() * 10); }
    for (let k = 0; k < 18; k++) { g.fillStyle = `rgba(120,105,90,${0.03 + r() * 0.04})`; g.fillRect(x0 + 10 + r() * 480, y0 + 10 + r() * 480, 30 + r() * 120, 5 + r() * 8); }
    // rivets
    g.fillStyle = 'rgba(70,60,60,0.55)';
    for (const [a, b] of [[30, 30], [482, 30], [30, 482], [482, 482]]) { g.beginPath(); g.arc(x0 + a, y0 + b, 7, 0, 7); g.fill(); }
    // velcro patches / labels
    if (r() < 0.75) { g.fillStyle = '#cfc6ae'; const w = 70 + r() * 60; g.fillRect(x0 + 80 + r() * 300, y0 + 80 + r() * 300, w, w * 0.5); }
    if (r() < 0.5) { g.fillStyle = '#3d5fa6'; g.fillRect(x0 + 60 + r() * 300, y0 + 330 + r() * 100, 120, 26); g.fillStyle = '#f2f2ee'; g.fillRect(x0 + 70 + 0, y0 + 0, 0, 0); }
    if (r() < 0.3) { g.fillStyle = '#d9b23a'; g.fillRect(x0 + 300 + r() * 120, y0 + 60 + r() * 100, 26, 90); }
  }
  // seams painted in as dark tints
  g.strokeStyle = 'rgba(45,35,45,0.75)'; g.lineWidth = 9;
  for (const v of [3, 512, 1021]) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, 1024); g.stroke(); g.beginPath(); g.moveTo(0, v); g.lineTo(1024, v); g.stroke(); }
});
const bagTex = (col: string) => ctex('bag' + col, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.07})`; g.fillRect(r() * 512, r() * 512, 60 + r() * 120, 4 + r() * 6); }
  g.strokeStyle = 'rgba(60,45,40,0.6)'; g.setLineDash([14, 10]); g.lineWidth = 5; g.strokeRect(26, 26, 460, 460); g.setLineDash([]);
  g.fillStyle = '#f4f1e6'; g.fillRect(170, 200, 170, 90); g.fillStyle = 'rgba(40,40,60,0.7)'; for (let i = 0; i < 4; i++) g.fillRect(185, 215 + i * 18, 60 + r() * 80, 7);
});
const earthTex = () => ctex('earthWin', 1024, 1024, (g, r) => {
  const grd = g.createLinearGradient(0, 0, 0, 1024); grd.addColorStop(0, '#071027'); grd.addColorStop(0.42, '#0d1d44'); grd.addColorStop(0.55, '#7cc4ff'); grd.addColorStop(0.6, '#2f7fd8'); grd.addColorStop(1, '#1b4f9c');
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 70; i++) { g.fillStyle = '#fff'; g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(r() * 1024, r() * 420, 3, 3); }
  g.globalAlpha = 1;
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#4f9a54' : '#8a8a52'; g.beginPath(); g.ellipse(r() * 1024, 650 + r() * 330, 80 + r() * 160, 30 + r() * 50, r() * 0.4, 0, 7); g.fill(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(r() * 1024, 600 + r() * 420, 30 + r() * 90, 8 + r() * 16, 0.1, 0, 7); g.fill(); }
});

// ---------------------------------------------------------------- 2D characters (Pen, plum ink)
type WState = {rpm: number; drum: number; fill: number; stick: number; expr: 'happy' | 'neutral' | 'worried' | 'shock' | 'dizzy' | 'wink'; sweat: number; open: number; t: number};
const rr = (x0: number, y0: number, x1: number, y1: number, r: number): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= 8; i++) { const an = ((a + (90 * i) / 8) * Math.PI) / 180; pts.push([cx + r * Math.cos(an), cy + r * Math.sin(an)]); }
  return pts;
};
const circ = (cx: number, cy: number, r: number, n = 64): P2[] => Array.from({length: n}, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)] as P2);
const LIGHT = (-120 * Math.PI) / 180;

function drawWasher(p: Pen, s: WState) {
  const g = p.g; g.clearRect(0, 0, 800, 1000);
  const body = rr(110, 110, 690, 930, 64);
  // feet
  p.poly(rr(170, 905, 260, 960, 14), '#3a3346', 9); p.poly(rr(540, 905, 630, 960, 14), '#3a3346', 9);
  p.gradFill(body, '#fbfaf6', '#c9cad6', LIGHT, 0.3);
  p.inkRing(body, 15, 1.1, 0.45);
  // control strip
  p.stroke([[118, 232], [682, 232]], 9);
  p.poly(rr(150, 140, 330, 205, 12), '#1d2a36', 8);
  g.fillStyle = s.expr === 'dizzy' || s.expr === 'shock' ? '#ff6b6b' : '#7cf2d0'; g.font = '700 40px monospace'; g.textAlign = 'center';
  g.fillText(String(Math.round(s.rpm)), 240, 188);
  p.ell(610, 172, 42, 42, '#dfe2e8', 9); p.stroke([[610, 172], [610 + 26 * Math.cos(s.t * 3), 172 + 26 * Math.sin(s.t * 3)]], 8);
  p.poly(rr(370, 150, 520, 196, 10), '#e4e6ea', 7);
  // face (deadpan dot eyes with lids, brows, small mouth)
  const ey = 300, ex = [340, 460];
  ex.forEach((x, i) => {
    if (s.expr === 'happy' || (s.expr === 'wink' && i === 1)) p.arc(x, ey + 6, 20, 16, 200, 340, 9);
    else if (s.expr === 'dizzy') { const pts: P2[] = []; for (let k = 0; k < 30; k++) { const a = k * 0.55 + s.t * 6 * (i ? 1 : -1), r = 1 + k * 0.8; pts.push([x + Math.cos(a) * r, ey + Math.sin(a) * r]); } p.stroke(pts, 6); }
    else if (s.expr === 'shock') { p.ell(x, ey, 24, 28, '#ffffff', 7); p.dot(x, ey + 2, 7); }
    else { p.ell(x, ey, 8, 11, INK, 0); p.stroke([[x - 18, ey - 6], [x + 18, ey - 6]], 7); }
  });
  const by = s.expr === 'worried' ? [[-6, 8], [8, -6]] : s.expr === 'shock' ? [[-18, -18], [-18, -18]] : [[0, 0], [0, 0]];
  p.stroke([[ex[0] - 26, ey - 40 + by[0][1]], [ex[0] + 22, ey - 44 + by[0][0]]], 9);
  p.stroke([[ex[1] - 22, ey - 44 + by[1][0]], [ex[1] + 26, ey - 40 + by[1][1]]], 9);
  if (s.expr === 'shock' || s.expr === 'dizzy') p.ell(400, 360, 16, 20, '#5a1e28', 6);
  else if (s.expr === 'worried') p.stroke([[376, 362], [392, 354], [408, 362], [424, 354]], 7);
  else p.arc(400, 346, 30, 18, 20, 160, 8);
  // door
  const dc: P2 = [400, 640];
  p.poly(circ(dc[0], dc[1], 236), '#2c3242', 10); // opening
  const drawDrum = () => {
    p.clip(circ(dc[0], dc[1], 196), () => {
      g.fillStyle = '#c9e7f6'; g.fillRect(180, 420, 440, 440);
      // drum holes rotate
      for (let k = 0; k < 18; k++) { const a = s.drum * 0.0015 + (k / 18) * Math.PI * 2; p.dot(dc[0] + Math.cos(a) * 168, dc[1] + Math.sin(a) * 168, 9, '#9ec5dc'); }
      // clothes: float in middle -> stuck on the wall and carried round
      const cols = ['#e05a5a', '#3f73d6', '#eaa83a', '#38a074'];
      cols.forEach((c, k) => {
        const fa = s.t * 0.6 + k * 1.7, fx = Math.cos(fa) * 50, fy = Math.sin(fa * 1.3) * 40;
        const wa = s.drum * 0.0015 + k * 1.57 + 0.4, wx = Math.cos(wa) * 140, wy = Math.sin(wa) * 140;
        const x = dc[0] + lerp(fx, wx, s.stick), y = dc[1] + lerp(fy, wy, s.stick);
        const rot = lerp(s.t * 0.8 + k, wa + Math.PI / 2, s.stick);
        p.rot = [rot, x, y];
        p.poly([[x - 34, y - 26], [x + 34, y - 26], [x + 44, y - 4], [x + 24, y + 2], [x + 24, y + 30], [x - 24, y + 30], [x - 24, y + 2], [x - 44, y - 4]], c, 6);
        p.rot = null;
      });
      // water blobs (fill 0..1)
      const n = Math.floor(s.fill * 7 + 0.001);
      for (let k = 0; k < n; k++) {
        const r = 26 + ((k * 37) % 30);
        let x = dc[0] + Math.cos(k * 2.1 + s.t * 0.5) * 90, y = dc[1] + Math.sin(k * 1.7 + s.t * 0.6) * 80;
        if (s.rpm > 300) { const a = s.drum * 0.0015 + k * 0.9; x = dc[0] + Math.cos(a) * 160; y = dc[1] + Math.sin(a) * 160; }
        const w = Math.sin(s.t * 5 + k) * 0.1;
        p.ell(x, y, r * (1 + w), r * (1 - w), '#7fc6f0', 5); p.ell(x - r * 0.35, y - r * 0.35, r * 0.22, r * 0.14, '#ffffff', 0);
      }
      // glass sheen
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 18; g.lineCap = 'round'; g.beginPath(); g.arc(dc[0], dc[1], 150, Math.PI * 1.1, Math.PI * 1.4); g.stroke();
    });
  };
  if (s.open < 0.5) {
    drawDrum();
    g.beginPath(); g.arc(dc[0], dc[1], 214, 0, Math.PI * 2); g.arc(dc[0], dc[1], 194, 0, Math.PI * 2, true); g.fillStyle = '#cfd4dc'; g.fill('evenodd');
    p.inkRing(circ(dc[0], dc[1], 216), 11, 1.1); p.inkRing(circ(dc[0], dc[1], 194), 8, 1.1);
    p.poly(rr(598, 600, 626, 690, 10), '#cfd4dc', 7);
  } else {
    p.clip(circ(dc[0], dc[1], 196), () => { g.fillStyle = '#4a5466'; g.fillRect(180, 420, 440, 440); for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; p.dot(dc[0] + Math.cos(a) * 168, dc[1] + Math.sin(a) * 168, 9, '#384152'); } });
    // door swung open to the left (foreshortened)
    const pts = circ(dc[0] - 300, dc[1], 216).map(([x, y]) => [dc[0] - 300 + (x - (dc[0] - 300)) * 0.32, y] as P2);
    p.poly(pts, '#cfd4dc', 10);
  }
  if (s.sweat > 0) for (const [x, y, o] of [[118, 300, 0], [690, 260, 0.4], [700, 420, 0.7]]) {
    const ph = ((s.t * 1.2 + o) % 1); const yy = y + ph * 60;
    g.globalAlpha = 1 - ph; p.poly([[x, yy - 26], [x + 16, yy + 2], [x, yy + 20], [x - 16, yy + 2]], '#8fd6ff', 6); g.globalAlpha = 1;
  }
}


const hatchTex = () => ctex('hatchDoor', 512, 512, (g) => {
  g.fillStyle = '#d9d6cc'; g.fillRect(0, 0, 512, 512);
  for (let i = -8; i < 16; i++) { g.fillStyle = i % 2 ? '#2a2a2e' : '#f0c419'; g.beginPath(); g.moveTo(i * 48, 0); g.lineTo(i * 48 + 48, 0); g.lineTo(i * 48 + 48 - 80, 80); g.lineTo(i * 48 - 80, 80); g.fill(); }
  g.fillStyle = '#9aa0a8'; g.beginPath(); g.arc(256, 300, 60, 0, 7); g.fill(); g.fillStyle = '#6b7079'; g.fillRect(196, 290, 120, 20);
});
const labelTex = () => ctex('hatchLabel', 512, 128, (g) => {
  g.fillStyle = '#2d4f9a'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.font = '900 64px "Noto Sans TC", sans-serif'; g.textAlign = 'center'; g.fillText('貨運艙 CARGO', 256, 88);
});
function drawBag(p: Pen, t: number) {
  const g = p.g; g.clearRect(0, 0, 500, 500);
  const sack: P2[] = Array.from({length: 48}, (_, i) => { const a = (i / 48) * Math.PI * 2; const r = 150 + 12 * Math.sin(a * 3 + 1) + (Math.sin(a) > 0 ? 25 : 0); return [250 + Math.cos(a) * r * 1.05, 290 + Math.sin(a) * r * 0.9] as P2; });
  p.gradFill(sack, '#e3d2a6', '#b39c6c', LIGHT, 0.3); p.inkRing(sack, 11, 1.1, 0.4);
  p.poly([[205, 130], [295, 130], [280, 160], [220, 160]], '#c9b17c', 8);
  p.poly([[160, 120], [215, 80], [235, 135], [190, 165]], '#ff8fa3', 8);
  p.poly([[290, 140], [330, 70], [370, 95], [325, 165]], '#7fc28a', 8);
  for (let k = 0; k < 3; k++) { const pts: P2[] = []; for (let j = 0; j < 12; j++) pts.push([130 + k * 120 + Math.sin(j * 0.9 + t * 6 + k) * 14, 60 - j * 6 + ((t * 40) % 20)]); p.stroke(pts, 9, '#6aa84f'); }
}

// ---------------------------------------------------------------- card actor (camera-facing billboard, lit, NOINK)
class Card {
  canvas = document.createElement('canvas');
  tex: THREE.CanvasTexture;
  mesh: THREE.Mesh;
  pen: Pen;
  constructor(cw: number, ch: number, w: number, h: number, dw = cw > 700 ? 800 : 600, dh = 1000) {
    this.canvas.width = cw; this.canvas.height = ch;
    const g = this.canvas.getContext('2d')!; g.scale(cw / dw, ch / dh);
    this.pen = new Pen(g);
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const mat = cardShade(new THREE.MeshLambertMaterial({map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide}));
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.5});
    this.mesh.castShadow = true; this.mesh.layers.set(NOINK);
  }
  redraw(fn: (p: Pen) => void) { fn(this.pen); this.tex.needsUpdate = true; }
  face(cam: THREE.Camera, pos: V3, roll = 0) { this.mesh.position.set(...pos); this.mesh.quaternion.copy(cam.quaternion); this.mesh.rotateZ(roll); }
}

// ---------------------------------------------------------------- world
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));
class World {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight(0xffffff, 1);
  washer = new Card(800, 1000, 1.05, 1.31);
  astro = new Card(600, 1000, 0.95, 1.58);
  blobs: THREE.Mesh[] = [];
  bag!: Card; faceBlob!: THREE.Mesh; drink!: THREE.Mesh; hatchDoor!: THREE.Group;
  constructor() {
    const W = 2.4, H = 2.4, L = 11, z0 = 2.5;
    const wall = (w: number, h: number, pos: V3, rot: V3, seed: string) => {
      const t = rep(panelTex(seed), w / 1.25, h / 1.25);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({map: t}));
      m.position.set(...pos); m.rotation.set(...rot); m.receiveShadow = true; this.root.add(m); return m;
    };
    const zc = z0 - L / 2;
    wall(L, H, [-W / 2, 0, zc], [0, Math.PI / 2, 0], 'L');
    wall(L, H, [W / 2, 0, zc], [0, -Math.PI / 2, 0], 'R');
    wall(W, L, [0, H / 2, zc], [Math.PI / 2, 0, 0], 'T');
    wall(W, L, [0, -H / 2, zc], [-Math.PI / 2, 0, 0], 'F');
    // corner chamfers (ISS racks make the module look octagonal)
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, L), lam({map: rep(panelTex('C'), 0.4, L / 1.25)}));
      m.position.set(sx * (W / 2 - 0.17), sy * (H / 2 - 0.17), zc); m.rotation.set(0, 0, 0);
      m.lookAt(0, 0, zc); m.rotateX(Math.PI / 2); m.rotateY(0);
      m.receiveShadow = true; this.root.add(m);
    }
    // far hatch + next module
    const hatch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 16, 48), lam({color: '#b9bec6'})); hatch.position.set(0, 0, z0 - L + 0.05); this.root.add(hatch);
    const endWall = wall(W, H, [0, 0, z0 - L], [0, 0, 0], 'E');
    const beyond = new THREE.Mesh(new THREE.CircleGeometry(0.6, 48), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff4dc').multiplyScalar(1.6), toneMapped: true}));
    beyond.position.set(0, 0, z0 - L + 0.03); this.root.add(beyond); void endWall;
    // ceiling light panels (HDR for bloom)
    for (let z = 1.5; z > z0 - L + 0.6; z -= 1.8) for (const sx of [-0.55, 0.55]) {
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.9), new THREE.MeshBasicMaterial({color: new THREE.Color('#fff6e2').multiplyScalar(2.4)}));
      lp.position.set(sx, H / 2 - 0.01, z); lp.rotation.x = Math.PI / 2; this.root.add(lp);
    }
    // handrails, cable bundles, bags, laptop, round window
    const rail = lam({color: '#86a4c8'});
    for (const [x, y, z] of [[-1.13, 0.55, -1.5], [-1.13, -0.6, -4.2], [1.13, 0.6, -3.2], [1.13, -0.55, 0.2], [-1.13, -0.5, 0.8]]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 10), rail); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); m.castShadow = true; this.root.add(m);
      for (const dz of [-0.33, 0.33]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.035), rail); s.position.set(x + Math.sign(x) * 0.045, y, z + dz); this.root.add(s); }
    }
    for (const [x, y, c] of [[-1.15, 1.0, '#3b3a40'], [1.15, -1.02, '#7a5f3a'], [1.15, 1.0, '#4a5a6e']] as [number, number, string][]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, L, 10), lam({color: c})); m.rotation.x = Math.PI / 2; m.position.set(x, y, zc); this.root.add(m);
    }
    const bags: [V3, string, V3][] = [[[-0.95, -0.98, -2.6], '#e2d4b0', [0.45, 0.32, 0.6]], [[0.95, 0.95, -5.2], '#d6c9a6', [0.42, 0.3, 0.5]], [[0.97, -0.95, -1.4], '#c9d3d9', [0.38, 0.34, 0.55]], [[-0.95, 0.95, -4.4], '#e8e2d2', [0.42, 0.3, 0.5]], [[-0.97, -0.92, 0.6], '#d8b98a', [0.36, 0.3, 0.45]]];
    bags.forEach(([p, c, s]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), lam({map: bagTex(c)})); m.position.set(...p); m.castShadow = true; m.receiveShadow = true; this.root.add(m); });
    const lap = new THREE.Group(); lap.position.set(1.17, 0.12, -2.2); lap.rotation.y = -Math.PI / 2;
    const lb = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.025), lam({color: '#25262c'})); lap.add(lb);
    const ls = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.25), new THREE.MeshBasicMaterial({color: new THREE.Color('#5fb4ff').multiplyScalar(1.15)})); ls.position.z = 0.014; lap.add(ls); this.root.add(lap);
    // round window on the left wall with Earth outside
    const win = new THREE.Group(); win.position.set(-1.19, 0.15, -0.9); win.rotation.y = Math.PI / 2;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 16, 48), lam({color: '#aab0b9'})); win.add(frame);
    const view = new THREE.Mesh(new THREE.CircleGeometry(0.34, 48), new THREE.MeshBasicMaterial({map: earthTex()})); view.position.z = -0.01; view.layers.set(NOINK); win.add(view);
    this.root.add(win);
    // light: the "sun" is the ceiling key, slightly in front, casting soft card shadows onto the walls
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = -3; sc.right = 3; sc.top = 3; sc.bottom = -3; sc.near = 0.1; sc.far = 20; this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.02;
    this.root.add(this.sun); this.root.add(this.sun.target);
    this.root.add(this.washer.mesh); this.root.add(this.astro.mesh);
    // 3D water blobs that fly out when the door opens (inked world objects)
    const bm = twoTone(new THREE.MeshPhongMaterial({color: '#86cdf5', shininess: 90, specular: new THREE.Color('#ffffff')}));
    for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), bm); m.visible = false; m.castShadow = true; this.blobs.push(m); this.root.add(m); }
    // ---- skit props
    this.bag = new Card(500, 500, 0.55, 0.55, 500, 500); this.root.add(this.bag.mesh);
    const wmat = twoTone(new THREE.MeshPhongMaterial({color: '#86cdf5', shininess: 90, specular: new THREE.Color('#ffffff')}));
    this.faceBlob = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), wmat); this.faceBlob.visible = false; this.root.add(this.faceBlob);
    this.drink = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), wmat); this.drink.visible = false; this.root.add(this.drink);
    // cargo hatch on the right wall
    const cargo = new THREE.Group(); cargo.position.set(1.18, -0.02, -0.75); cargo.rotation.y = -Math.PI / 2;
    const hf = lam({color: '#b7bcc4'});
    for (const [x, y, w, h] of [[0, 0.33, 0.76, 0.08], [0, -0.33, 0.76, 0.08], [-0.34, 0, 0.08, 0.74], [0.34, 0, 0.08, 0.74]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), hf); m.position.set(x, y, 0.02); cargo.add(m); }
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.58), new THREE.MeshBasicMaterial({color: '#20242c'})); hole.position.z = 0.005; cargo.add(hole);
    this.hatchDoor = new THREE.Group(); this.hatchDoor.position.set(-0.3, 0, 0.03);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.58, 0.03), lam({map: hatchTex()})); door.position.x = 0.3; this.hatchDoor.add(door); cargo.add(this.hatchDoor);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.13), new THREE.MeshLambertMaterial({map: labelTex()})); plate.position.set(0, 0.47, 0.01); cargo.add(plate);
    this.root.add(cargo);
    // interior palette for the two-tone shader
    TONE.uLitCol.value.set(1.42, 1.38, 1.3); TONE.uShadeCol.value.set(0.66, 0.64, 0.82); TONE.uShadeLift.value.set(0.04, 0.04, 0.08); TONE.uSat.value = 1.05;
  }
  update(t: number, cam: THREE.PerspectiveCamera) {
    const sh = shotAt(t);
    cam.position.set(...sh.pos); cam.fov = sh.fov; cam.near = 0.05; cam.far = 60; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(...sh.look); cam.rotateZ(sh.roll); cam.updateMatrixWorld();
    const RT = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), UP = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), FW = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2); // toward the camera
    const off = (base: V3, x: number, y: number, z = 0): V3 => { const v = new THREE.Vector3(...base).addScaledVector(RT, x).addScaledVector(UP, y).addScaledVector(FW, z); return [v.x, v.y, v.z]; };
    this.sun.position.set(0.6, 1.05, sh.pos[2] + 0.8); this.sun.target.position.set(-0.2, -1.2, sh.pos[2] - 2.5); this.sun.intensity = 1;
    // ---- washer
    const ws = washerState(t);
    this.washer.redraw((p) => drawWasher(p, ws));
    const wp: V3 = [0.25 + Math.sin(t * 0.6) * 0.03, -0.05 + Math.sin(t * 0.9) * 0.04, -1.6];
    this.washer.face(cam, wp, ws.body + Math.sin(t * 0.7) * 0.04);
    // ---- astronaut: position, pose, expression per beat
    const a = astroState(t, ws.body);
    let ap: V3;
    if (a.grab) { const r = -0.62, bx = Math.cos(ws.body) * r, by = Math.sin(ws.body) * r; ap = off(wp, bx, by + 0.08, 0.15); }
    else ap = [a.x + Math.sin(t * 0.5) * 0.03, a.y + Math.sin(t * 0.8 + 1) * 0.04, a.z];
    this.astro.redraw((p) => { p.g.clearRect(0, 0, 600, 1000); bodyFront(p, {jacket: '#2f5aa8', pants: '#4b5160', boots: '#ece8dc', hat: 'hair', hair: '#3b2a20'}, {mode: a.mode, expr: a.expr, look: a.look, light: LIGHT, seed: 4, wave: a.wave ? Math.sin(t * 14) : undefined, blink: !a.noBlink && ((t * 0.7) % 1.9) < 0.12}); });
    this.astro.face(cam, ap, a.grab ? ws.body - 0.6 : a.roll + Math.sin(t * 0.6) * 0.05);
    // ---- laundry bag: held -> handed into the washer (t 0..3.2); a fresh bag for the cargo hatch at the end
    const bag = this.bag.mesh;
    if (t < T.water) {
      const give = sm(seg(t, 2.3, 3.1));
      const held = off(ap, 0.3, -0.12, 0.05);
      const into = off(wp, 0, -0.18, 0.05);
      const p: V3 = [lerp(held[0], into[0], give), lerp(held[1], into[1], give), lerp(held[2], into[2], give)];
      bag.visible = true; this.bag.redraw((pp) => drawBag(pp, t)); this.bag.face(cam, p, Math.sin(t * 2) * 0.1); bag.scale.setScalar(1 - give * 0.8);
    } else if (t > T.end) {
      const s2 = sm(seg(t, T.end + 2.2, T.end + 3.2));
      const held = off(ap, 0.3, -0.12, 0.05), hatch: V3 = [1.12, -0.02, -0.75];
      const p: V3 = [lerp(held[0], hatch[0], s2), lerp(held[1], hatch[1], s2), lerp(held[2], hatch[2], s2)];
      bag.visible = s2 < 0.98; this.bag.redraw((pp) => drawBag(pp, t)); this.bag.face(cam, p, Math.sin(t * 2) * 0.1); bag.scale.setScalar(1 - s2 * 0.5);
    } else bag.visible = false;
    this.hatchDoor.rotation.y = -1.6 * sm(seg(t, T.end + 1.2, T.end + 2.0)) * (1 - sm(seg(t, T.end + 3.4, T.end + 4.0)));
    // ---- the blob that escapes and sticks to the astronaut's face
    const fb = this.faceBlob;
    if (t > T.blobFly && t < T.blobOff + 1.2) {
      fb.visible = true;
      const start = off(wp, 0.05, 0.42, 0.05), face = off(ap, 0.02, 0.24, 0.12);
      const k = sm(seg(t, T.blobFly, T.blobFly + 1.0)), away = sm(seg(t, T.blobOff, T.blobOff + 1.2));
      const p = new THREE.Vector3(lerp(start[0], face[0], k), lerp(start[1], face[1], k) + Math.sin(k * Math.PI) * 0.12, lerp(start[2], face[2], k));
      p.addScaledVector(RT, -away * 0.9).addScaledVector(UP, away * 0.5);
      fb.position.copy(p);
      const r = lerp(0.04, 0.1, sm(seg(t, T.blobFly, T.blobFly + 1.0))) * (1 - away * 0.4), w = Math.sin(t * 7) * 0.1;
      fb.scale.set(r * (1 + w), r * (1 - w), r * 0.7);
    } else fb.visible = false;
    // ---- spray of blobs when the door bursts
    const k = seg(t, T.burst + 0.05, T.end + 2.5);
    const door = off(wp, 0, -0.18, 0.05);
    this.blobs.forEach((m, i) => {
      if (k <= 0 || t > T.end) { m.visible = false; return; }
      m.visible = true;
      const ang = i * 2.39996, el = ((i * 37) % 100) / 100 - 0.5, sp = 0.8 + ((i * 53) % 100) / 100 * 1.4, e = 1 - Math.pow(1 - k, 2.2);
      m.position.set(door[0] + Math.cos(ang) * sp * e * 1.1, door[1] + el * sp * e * 1.3, door[2] + Math.sin(ang) * 0.3 * e + e * 0.7 * sp);
      const r = (0.035 + ((i * 29) % 100) / 100 * 0.07) * Math.min(1, 0.3 + e * 2), w = Math.sin(t * 5 + i) * 0.08;
      m.scale.set(r * (1 + w), r * (1 - w), r);
    });
    // ---- the blob the astronaut drinks
    const dk = this.drink;
    if (t > T.drink && t < T.drink + 1.0) {
      dk.visible = true; const u = sm(seg(t, T.drink, T.drink + 0.9));
      const from = off(ap, 0.5, 0.45, 0.1), mouth = off(ap, 0.0, 0.22, 0.12);
      dk.position.set(lerp(from[0], mouth[0], u), lerp(from[1], mouth[1], u), lerp(from[2], mouth[2], u));
      const r = 0.07 * (1 - sm(seg(t, T.drink + 0.65, T.drink + 0.95))); dk.scale.set(r, r, r);
    } else dk.visible = false;
    return sh;
  }
}

// ---------------------------------------------------------------- per-time states
function drumRpm(t: number) {
  if (t < T.tumble) return 0;
  if (t < T.spin + 0.6) return 40;
  if (t < T.burst - 0.3) return 40 + 1360 * sm(seg(t, T.spin + 0.6, T.spin + 3.6));
  return 1400 * (1 - sm(seg(t, T.burst - 0.3, T.burst + 0.6)));
}
function drumAngle(t: number) { let a = 0; for (let x = T.tumble; x < t; x += 1 / 60) a += (drumRpm(x) / 60) * 360 / 60; return a; }
function washerState(t: number): WState & {body: number} {
  const rpm = drumRpm(t);
  const ang = drumAngle(Math.min(t, T.burst + 0.7));
  const expr: WState['expr'] = t < T.blobFly ? 'happy' : t < T.tumble ? 'wink' : t < T.spin ? 'worried' : t < T.grab + 1.4 ? 'shock' : t < T.end ? 'dizzy' : t < T.cta ? 'worried' : 'wink';
  // body counter-rotates while the drum spins (angular momentum). The astronaut holding on adds inertia (slower).
  const spinAng = Math.max(0, ang - drumAngle(T.spin + 0.6));
  const raw = -0.11 * (spinAng * Math.PI / 180);
  const settle = sm(seg(t, T.end, T.end + 1.5));
  // after the burst the astronaut steadies the washer back upright
  const up = sm(seg(t, T.drink + 1.2, T.end + 1.0));
  const body = lerp(raw, Math.round(raw / (Math.PI * 2)) * Math.PI * 2, up) + settle * 0;
  return {rpm, drum: rpm < 1 && t < T.tumble ? 0 : ang * 10, fill: seg(t, T.water + 0.3, T.water + 2.2), stick: sm(seg(t, T.tumble + 0.2, T.tumble + 1.2)),
    expr, sweat: (t > T.tumble + 1 && t < T.burst) || (t > T.end + 1 && t < T.cta) ? 1 : 0, open: t > T.burst ? 1 : 0, t, body};
}
type AState = {x: number; y: number; z: number; roll: number; expr: Expr; mode: 'stand' | 'fall'; look: number; wave?: boolean; grab?: boolean; noBlink?: boolean};
function astroState(t: number, body: number): AState {
  void body;
  const base = {x: -0.5, y: 0.2, z: -1.25, roll: -0.1, look: 1, mode: 'stand' as const};
  if (t < T.water) { const e = sm(seg(t, 0, 1.6)); return {...base, x: lerp(-1.5, -0.5, e), roll: lerp(-0.4, -0.1, e), expr: t < 1.4 ? 'smile' : 'grin'}; }
  if (t < T.blobFly + 0.9) return {...base, x: -0.42, expr: t < T.blobFly ? 'smile' : 'nervous'};
  if (t < T.blobOff) return {...base, x: -0.42, expr: 'shock', wave: true, roll: Math.sin(t * 9) * 0.08};
  if (t < T.tumble) return {...base, x: -0.45, expr: 'relief'};
  if (t < T.spin) return {...base, x: -0.55, expr: t < T.tumble + 2.2 ? 'neutral' : 'nervous'};
  if (t < T.grab) return {...base, x: -0.45, expr: 'grin'};
  if (t < T.burst) return {...base, expr: t < T.grab + 1.6 ? 'shock' : 'dazed', grab: true, wave: true, noBlink: true};
  if (t < T.drink) { const e = sm(seg(t, T.burst, T.burst + 0.8)); return {...base, x: lerp(-0.7, -0.5, e), y: lerp(0.0, 0.18, e), roll: lerp(-0.9, -0.1, e), expr: 'shock', wave: true}; }
  if (t < T.end) return {...base, expr: t < T.drink + 0.95 ? 'whistle' : 'smile_closed'};
  const e = sm(seg(t, T.end, T.end + 2.0));
  return {...base, x: lerp(-0.5, 0.62, e), y: lerp(0.2, 0.05, e), z: lerp(-1.25, -0.85, e), roll: 0.05, look: e > 0.5 ? 1 : 0, expr: t < T.end + 3.4 ? 'grin' : 'smile'};
}
type Shot = {pos: V3; look: V3; fov: number; roll: number; cInf: number; focus: number};
function shotAt(t: number): Shot {
  const push = (a: number) => (t - a) * 0.06;
  const kick = (at: number) => { const fr = Math.round((t - at) * 30); return fr >= 0 && fr < 8 ? (fr % 2 ? 1 : -1) * 0.035 * (1 - fr / 8) : 0; };
  if (t < T.water) return {pos: [-0.05, 0.12, 1.75 - push(0)], look: [-0.15, 0.0, -1.45], fov: 46, roll: 0.05, cInf: 8, focus: 3.2};
  if (t < T.tumble) return {pos: [-0.4, 0.2, 1.15 - push(T.water) * 0.6], look: [-0.28, 0.1, -1.4], fov: 42, roll: -0.04 + kick(T.blobFly + 1.0), cInf: 11, focus: 2.1};
  if (t < T.spin) return {pos: [0.3, -0.02, 0.5 - push(T.tumble) * 0.6], look: [0.25, 0.04, -1.6], fov: 40, roll: 0.04, cInf: 14, focus: 2.1};
  if (t < T.burst) return {pos: [0.0, 0.15, 1.55 - push(T.spin) * 0.4], look: [-0.1, 0.0, -1.5], fov: 46, roll: 0.06 + kick(T.grab), cInf: 6, focus: 3.0};
  if (t < T.end) return {pos: [0.15, 0.08, 1.05 - push(T.burst) * 0.4], look: [-0.2, 0.02, -1.4], fov: 46, roll: -0.05 + kick(T.burst), cInf: 9, focus: 2.4};
  return {pos: [-0.25, 0.12, 1.9 - push(T.end) * 0.3], look: [0.35, 0.0, -1.1], fov: 50, roll: 0.03, cInf: 6, focus: 2.9};
}

// ---------------------------------------------------------------- R3F scene + post chain
const makeBloom = () => new BloomEffect({blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6});
const Inner: React.FC<{t: number}> = ({t}) => {
  const {camera, scene, gl} = useThree();
  const world = useMemo(() => new World(), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({maxCoC: 24, nearScale: 1.2}),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({mode: ToneMappingMode.ACES_FILMIC}),
    grade: new GradeEffect(GRADES.day, 1),
  }), [camera, scene]);
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  CARD_K.uPx.value = gl.domElement.height / 1920;
  const cam = camera as THREE.PerspectiveCamera;
  const sh = world.update(t, cam);
  noInkFallback(world.root);
  fx.lens.focus = sh.focus; fx.lens.cInf = sh.cInf;
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, {frameBufferType: THREE.HalfFloatType, multisampling: 0});
    c.addPass(new RenderPass(scene, camera));
    c.addPass(fx.ink);
    c.addPass(new EffectPass(camera, fx.lens.pre));
    c.addPass(new EffectPass(camera, fx.lens.main));
    c.addPass(new EffectPass(camera, fx.bloom, fx.tone, fx.grade));
    c.setSize(gl.domElement.width, gl.domElement.height, false);
    return c;
  }, [gl, scene, camera, fx]);
  const nopost = (getInputProps() as {nopost?: boolean}).nopost;
  useFrame(() => { if (nopost) gl.render(scene, camera); else composer.render(); }, 1);
  const post = null;
  return <><primitive object={world.root} dispose={null} /></>;
};

// ---------------------------------------------------------------- overlay: speech bubbles + keyword captions
const Bubble: React.FC<{t: number; a: number; b: number; x: number; y: number; text: string; tail: 'l' | 'r'; who: 'w' | 'a'}> = ({t, a, b, x, y, text, tail, who}) => {
  const k = seg(t, a, a + 0.15) * (1 - seg(t, b - 0.12, b));
  if (k <= 0) return null;
  const pop = 0.6 + 0.4 * Math.min(1.08, seg(t, a, a + 0.15) * 1.08);
  const n = Math.min([...text].length, Math.ceil((t - a) / 0.06));
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-100%) scale(${pop})`, transformOrigin: tail === 'l' ? '20% 100%' : '80% 100%', opacity: k}}>
      <div style={{position: 'relative', background: who === 'w' ? '#fffdf5' : '#ffffff', border: '7px solid #1d1622', borderRadius: 40, padding: '18px 34px', font: `900 56px/1.25 ${FONT}`, color: '#1d1622', whiteSpace: 'nowrap', boxShadow: '0 8px 0 rgba(0,0,0,0.25)'}}>
        <span>{[...text].slice(0, n).join('')}</span><span style={{opacity: 0}}>{[...text].slice(n).join('')}</span>
        <div style={{position: 'absolute', bottom: -38, [tail === 'l' ? 'left' : 'right']: 46, width: 0, height: 0, borderLeft: '22px solid transparent', borderRight: '22px solid transparent', borderTop: '40px solid #1d1622'}} />
        <div style={{position: 'absolute', bottom: -26, [tail === 'l' ? 'left' : 'right']: 54, width: 0, height: 0, borderLeft: '14px solid transparent', borderRight: '14px solid transparent', borderTop: '28px solid #fff'}} />
      </div>
    </div>
  );
};
const Key: React.FC<{t: number; a: number; b: number; lines: {s: string; size?: number; hi?: boolean}[]; top?: number}> = ({t, a, b, lines, top = 230}) => {
  const k = seg(t, a, a + 0.2) * (1 - seg(t, b - 0.15, b));
  if (k <= 0) return null;
  const pop = 0.85 + 0.15 * Math.min(1, seg(t, a, a + 0.18) * 1.15);
  return (
    <div style={{position: 'absolute', left: 30, right: 30, top, textAlign: 'center', opacity: k, transform: `scale(${pop})`}}>
      {lines.map((l, i) => <div key={i} style={{font: `900 ${l.size ?? 72}px/1.25 ${FONT}`, color: l.hi ? '#ffd23f' : '#fff', WebkitTextStroke: `${Math.round((l.size ?? 72) / 9)}px #111`, paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.35)'}}>{l.s}</div>)}
    </div>
  );
};
export const LINES: {a: number; b: number; who: 'w' | 'a'; text: string; x: number; y: number; tail: 'l' | 'r'}[] = [
  {a: 1.5, b: 3.1, who: 'w', text: '交給我！', x: 760, y: 700, tail: 'l'},
  {a: 3.4, b: 4.6, who: 'w', text: '開始加水～', x: 760, y: 640, tail: 'l'},
  {a: 5.1, b: 6.9, who: 'a', text: '咕嚕嚕嚕！', x: 330, y: 560, tail: 'l'},
  {a: 8.6, b: 10.2, who: 'w', text: '嘿咻…嘿咻…', x: 700, y: 560, tail: 'r'},
  {a: 10.4, b: 12.4, who: 'w', text: '衣服掉不下來…', x: 600, y: 560, tail: 'r'},
  {a: 12.8, b: 13.9, who: 'a', text: '那就脫水！', x: 330, y: 620, tail: 'l'},
  {a: 15.0, b: 16.8, who: 'a', text: '哇啊啊啊——', x: 330, y: 560, tail: 'l'},
  {a: 21.3, b: 23.3, who: 'a', text: '嗯…還不錯喝', x: 360, y: 600, tail: 'l'},
  {a: 25.3, b: 28.2, who: 'w', text: '我…也要被丟掉嗎？', x: 470, y: 640, tail: 'l'},
];
export const WasherSkit: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  return (
    <AbsoluteFill style={{background: '#d9d3c4'}}>
      <ThreeCanvas width={1080} height={1920} dpr={1} shadows gl={{antialias: false, stencil: false}} camera={{fov: 44, near: 0.05, far: 60}}>
        <Inner t={t} />
      </ThreeCanvas>
      <Key t={t} a={0} b={2.8} lines={[{s: '在太空洗衣服', size: 84}, {s: '會發生什麼事？', size: 104, hi: true}]} />
      <Key t={t} a={5.0} b={8.0} lines={[{s: '沒有重力', size: 60}, {s: '水會黏在臉上', size: 78, hi: true}]} />
      <Key t={t} a={9.0} b={12.4} lines={[{s: '衣服摔不下來', size: 60}, {s: '＝根本洗不到', size: 78, hi: true}]} />
      <Key t={t} a={14.2} b={18.5} lines={[{s: '滾筒一轉', size: 60}, {s: '機身就反著轉', size: 78, hi: true}]} />
      <Key t={t} a={18.7} b={20.5} lines={[{s: '但脫水居然有效', size: 82, hi: true}]} />
      <Key t={t} a={23.8} b={28.3} lines={[{s: '太空站真的沒有洗衣機', size: 66}, {s: '髒衣服直接丟掉', size: 78, hi: true}]} />
      <Key t={t} a={T.cta} b={30.2} top={760} lines={[{s: '下一集想看什麼', size: 80}, {s: '丟進洗衣機？', size: 96, hi: true}, {s: '留言告訴我 👇', size: 64}]} />
      {LINES.map((l, i) => <Bubble key={i} t={t} {...l} />)}
    </AbsoluteFill>
  );
};
export const _unused = mix;
