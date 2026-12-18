// The Driftwing livery for the 2026 shell: two decal atlases (white lettering/logo, and accent
// shapes that the game tints with each car's accent colour) and where each decal is projected.
import * as THREE from 'three';
import { projectDecal } from './bake.js';

const FONT = (px) => `italic 900 ${px}px "Fira Sans", "Archivo Black", sans-serif`;
const WING = 'M52 116 C 64 74, 116 40, 204 30 C 178 52, 146 62, 122 68 L 200 58 C 174 80, 142 88, 116 92 L 186 90 C 158 108, 118 118, 52 116 Z';
const WING_EDGE = 'M52 116 C 64 74, 116 40, 204 30 C 150 46, 96 72, 52 116 Z';
const S = 2048;

// atlas rectangles [u0, v0, u1, v1] (v up, as a texture with flipY reads it)
const rows = (i, n = 8) => [0, 1 - (i + 1) / n, 1, 1 - i / n];
export const WHITE = {
  word: rows(0), // DRIFTWING, wide
  word2: rows(1), // DRIFTWING with the wing mark in front
  wing: [0, 0, 0.25, 0.25], // the wing mark alone
  wing2: [0.25, 0, 0.5, 0.25],
};
export const ACCENT = {
  pod: [0, 0.5, 1, 1], // sidepod sweep
  nose: [0, 0.25, 1, 0.5], // nose stripe
  top: [0, 0, 0.5, 0.25], // airbox and engine-cover top
  plate: [0.5, 0, 1, 0.25], // rear-wing endplate stripe
};

function canvas() { const c = document.createElement('canvas'); c.width = S; c.height = S; return c; }
// draws inside a rect given in uv (v up): ctx space with (0,0) top-left of the rect and size w x h px
function inRect(ctx, r, fn) {
  const x = r[0] * S, y = (1 - r[3]) * S, w = (r[2] - r[0]) * S, h = (r[3] - r[1]) * S;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y); fn(w, h); ctx.restore();
}
function word(ctx, w, h, text, fill, xFrom = 0.04, xTo = 0.96, hh = 0.62) {
  ctx.font = FONT(200);
  const m = ctx.measureText(text);
  ctx.save();
  ctx.translate(w * xFrom, h * 0.5);
  ctx.scale((w * (xTo - xFrom)) / m.width, (h * hh) / 150);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 6);
  ctx.restore();
}
function wingMark(ctx, cx, cy, size, fill = '#ffffff') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 152, size / 152);
  ctx.translate(-128, -73);
  ctx.fillStyle = fill;
  ctx.fill(new Path2D(WING));
  ctx.restore();
}

export function whiteAtlas() {
  const c = canvas(), ctx = c.getContext('2d');
  inRect(ctx, WHITE.word, (w, h) => word(ctx, w, h, 'DRIFTWING', '#fff'));
  inRect(ctx, WHITE.word2, (w, h) => { wingMark(ctx, h * 0.62, h * 0.5, h * 1.05); word(ctx, w, h, 'DRIFTWING', '#fff', 0.2, 0.97); });
  inRect(ctx, WHITE.wing, (w, h) => wingMark(ctx, w / 2, h / 2, w * 0.86));
  inRect(ctx, WHITE.wing2, (w, h) => { wingMark(ctx, w / 2, h / 2, w * 0.86); });
  return c;
}

// accent shapes: white (the game tints them). In each rect u = 0 is the FRONT of the car.
export function accentAtlas() {
  const c = canvas(), ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  // sidepod: a sweep from low at the front, rising to the top of the engine cover at the back, with a
  // thin pinstripe above it
  inRect(ctx, ACCENT.pod, (w, h) => {
    const P = (u, v) => [u * w, (1 - v) * h];
    const band = (pts) => { ctx.beginPath(); pts.forEach(([u, v], i) => { const [x, y] = P(u, v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.fill(); };
    const curve = (u0, v0, u1, v1, k) => Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [u0 + (u1 - u0) * t, v0 + (v1 - v0) * (t * t * (3 - 2 * t)) + k * Math.sin(Math.PI * t)]; });
    const lo = curve(0.02, 0.2, 1, 0.66, -0.04), hi = curve(0.02, 0.27, 1, 0.7, -0.03);
    band([...hi, ...lo.slice().reverse()]);
    const lo2 = curve(0.08, 0.31, 1, 0.73, -0.03), hi2 = curve(0.08, 0.325, 1, 0.745, -0.03);
    band([...hi2, ...lo2.slice().reverse()]);
  });
  // nose: a stripe that starts wide at the tip and tapers back along the lower edge of the nose
  inRect(ctx, ACCENT.nose, (w, h) => {
    ctx.beginPath();
    ctx.moveTo(0, h * 0.25); ctx.quadraticCurveTo(w * 0.5, h * 0.55, w, h * 0.62);
    ctx.lineTo(w, h * 0.66); ctx.quadraticCurveTo(w * 0.45, h * 0.78, 0, h * 0.78);
    ctx.closePath(); ctx.fill();
  });
  // engine cover top: a chevron pointing forward over the airbox, and two stripes running back
  inRect(ctx, ACCENT.top, (w, h) => {
    // rect: u across the car (0 = car's right ... 1 = left), v along it (1 = front)
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.95, h * 0.22); ctx.lineTo(w * 0.95, h * 0.32); ctx.lineTo(w * 0.5, h * 0.12);
    ctx.lineTo(w * 0.05, h * 0.32); ctx.lineTo(w * 0.05, h * 0.22); ctx.closePath(); ctx.fill();
    ctx.fillRect(w * 0.18, h * 0.3, w * 0.07, h * 0.7);
    ctx.fillRect(w * 0.75, h * 0.3, w * 0.07, h * 0.7);
  });
  inRect(ctx, ACCENT.plate, (w, h) => {
    ctx.beginPath();
    ctx.moveTo(0, h * 0.78); ctx.quadraticCurveTo(w * 0.55, h * 0.7, w, h * 0.2);
    ctx.lineTo(w, h * 0.34); ctx.quadraticCurveTo(w * 0.55, h * 0.82, 0, h * 0.9);
    ctx.closePath(); ctx.fill();
  });
  return c;
}

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const flipU = (r) => [r[2], r[1], r[0], r[3]];

/** Decal geometries, per atlas. `slots` holds the merged shell geometries by slot name. */
export function buildDecals(slots, xs = 1) {
  const white = [], accent = [];
  const paint = slots.F1_Paint, carbon = slots.F1_Carbon, acc = slots.F1_Accent;
  for (const side of [1, -1]) {
    const into = v3(-side, 0, 0);
    // shapes keep their front at the car's front on both sides; words read normally on both sides
    const shape = (r) => (side > 0 ? r : flipU(r));
    // sidepod: the sweep, then the name over it
    accent.push(projectDecal(paint, { pos: v3(side * 0.5 * xs, 0.5, -0.32), dir: into, up: v3(0, 1, 0), w: 1.85, h: 0.52, depth: 0.42, rect: shape(ACCENT.pod), facing: 0.3, lift: 0.002 }));
    white.push(projectDecal(paint, { pos: v3(side * 0.62 * xs, 0.5, 0.1), dir: into, up: v3(0, 1, 0), w: 0.84, h: 0.12, depth: 0.12, rect: WHITE.word, facing: 0.6, lift: 0.003 }));
    // nose stripe and wing mark
    accent.push(projectDecal(paint, { pos: v3(side * 0.14 * xs, 0.38, 1.72), dir: into, up: v3(0, 1, 0), w: 1.4, h: 0.3, depth: 0.2, rect: shape(ACCENT.nose), facing: 0.25, lift: 0.002 }));
    white.push(projectDecal(paint, { pos: v3(side * 0.16 * xs, 0.47, 1.38), dir: into, up: v3(0, 1, 0), w: 0.26, h: 0.13, depth: 0.15, rect: shape(WHITE.wing), facing: 0.3, lift: 0.003 }));
    // engine fin: the wing mark and the name
    white.push(projectDecal(paint, { pos: v3(side * 0.03, 0.76, -0.9), dir: into, up: v3(0, 1, 0), w: 0.8, h: 0.135, depth: 0.045, rect: WHITE.word2, facing: 0.8, lift: 0.003 }));
    // rear-wing endplates (carbon): stripe and name
    accent.push(projectDecal(carbon, { pos: v3(side * 0.52, 0.63, -1.95), dir: into, up: v3(0, 1, 0), w: 0.52, h: 0.5, depth: 0.04, rect: shape(ACCENT.plate), facing: 0.4, lift: 0.002 }));
    white.push(projectDecal(carbon, { pos: v3(side * 0.52, 0.72, -1.96), dir: into, up: v3(0, 1, 0), w: 0.46, h: 0.09, depth: 0.04, rect: WHITE.word, facing: 0.4, lift: 0.003 }));
    // front-wing endplates (carbon): an accent sweep and the wing mark in white
    accent.push(projectDecal(acc, { pos: v3(side * 0.83 * xs, 0.23, 2.13), dir: into, up: v3(0, 1, 0), w: 0.55, h: 0.3, depth: 0.08, rect: shape(ACCENT.plate), facing: 0.4, lift: 0.002 }));
    white.push(projectDecal(acc, { pos: v3(side * 0.83 * xs, 0.25, 2.1), dir: into, up: v3(0, 1, 0), w: 0.24, h: 0.12, depth: 0.08, rect: shape(WHITE.wing), facing: 0.4, lift: 0.003 }));
  }
  // airbox and engine-cover top, from above (v along the car, 1 = front)
  accent.push(projectDecal(paint, { pos: v3(0, 1.3, -0.62), dir: v3(0, -1, 0), up: v3(0, 0, 1), w: 0.62, h: 1.5, depth: 0.75, rect: ACCENT.top, facing: 0.45, lift: 0.002 }));
  // the name across the top flap of the rear wing, read from in front
  white.push(projectDecal(paint, { pos: v3(0, 0.82, -2.02), dir: v3(0, -0.5, -1), up: v3(0, 1, 0), w: 0.94, h: 0.11, depth: 0.12, rect: WHITE.word, facing: 0.2, lift: 0.003 }));
  return { white, accent };
}
