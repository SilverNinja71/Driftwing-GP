// The building blocks Lake Kagami's props are drawn from (props.ts and its neighbours): a part (a
// shape, its colour and how much it glows after dark), boxes, posts, beams, a hipped roof with
// upturned corners, a shoji window, and the shared colours.

import * as THREE from 'three';

/** A part of a prop: a shape, its colour (sRGB hex, or a linear colour) and how much it glows
 *  after dark (0..1; above 1 for lanterns that light their surroundings). `glowY` fades the glow
 *  from g0 at height y0 to g1 at y1 instead (an uplit post). */
export interface Part { geo: THREE.BufferGeometry; colour: string | THREE.Color; glow?: number; glowY?: [number, number, number, number] }

export const VERMILION = '#dc5230', BLACK = '#1c1a1a', GRANITE = '#9a978f', TILE = '#3b3f46', TIMBER = '#3f2d22';
export const BRONZE = '#5b4a32', GOLD = '#b08d3a', DARK_WOOD = '#2e2018', ROPE = '#c9b88a';
/** Shoji paper: pale by day, warm amber when lit from inside. */
export const SHOJI = '#ece0c6';

export const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
/** A cylinder from y0 up to y1. */
export const post = (r0: number, r1: number, y0: number, y1: number, sides: number, x = 0, z = 0, open = true) =>
  new THREE.CylinderGeometry(r1, r0, y1 - y0, sides, 1, open).translate(x, (y0 + y1) / 2, z);

/** A beam of w x h cross-section from a to b, its top kept facing up. */
export function beam(a: THREE.Vector3, b: THREE.Vector3, w: number, h: number) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  const g = new THREE.BoxGeometry(w, h, len);
  g.rotateX(-Math.atan2(d.y, Math.hypot(d.x, d.z)));
  g.rotateY(Math.atan2(d.x, d.z));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** A hipped roof with upturned corners: eaves round a rectangle of half-sizes (ax, az) at y 0, rising
 *  to a top rectangle (bx, bz) at `rise` (a ridge when bz is small), with an underside back to the
 *  walls (wx, wz). Corners lift by `lift`. */
export function hipRoof(ax: number, az: number, bx: number, bz: number, rise: number, lift: number, wx: number, wz: number) {
  const per = 4; // points per side
  const ring = (hx: number, hz: number, y: number, up: number) => {
    const pts: THREE.Vector3[] = [];
    const sides: [number, number, number, number][] = [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]];
    for (const [x0, z0, x1, z1] of sides) {
      for (let k = 0; k < per; k++) {
        const t = k / per;
        const x = (x0 + (x1 - x0) * t) * hx, z = (z0 + (z1 - z0) * t) * hz;
        // lift grows towards the corners: |s| is 1 at a corner, 0 mid-side
        const s = Math.abs(t * 2 - 1);
        pts.push(new THREE.Vector3(x, y + up * Math.pow(s, 3), z));
      }
    }
    return pts;
  };
  const eave = ring(ax, az, 0, lift), top = ring(bx, bz, rise, 0), under = ring(wx, wz, -0.35, 0);
  const pos: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const n = eave.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // the tiles, facing up and out
    tri(eave[i], eave[j], top[i]);
    tri(eave[j], top[j], top[i]);
    // the underside, facing down
    tri(eave[i], under[i], eave[j]);
    tri(eave[j], under[i], under[j]);
  }
  // the top: a flat cap (hidden under a ridge or the next storey)
  for (let i = 1; i < n - 1; i++) tri(top[0], top[i], top[i + 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A shoji window w x h facing +z with its face at z: paper that glows amber after dark, split
 *  into panes by thin dark kumiko bars (about 0.55 m apart, and two rails across; none with
 *  `bars` false, for a window behind a lattice). */
export function shoji(w: number, h: number, x: number, y: number, z: number, glow = 0.46, bars = true): Part[] {
  const parts: Part[] = [{ geo: box(w, h, 0.06, x, y, z), colour: SHOJI, glow }];
  if (!bars) return parts; // behind a lattice of its own
  const cols = Math.max(1, Math.round(w / 0.55));
  for (let i = 1; i < cols; i++) parts.push({ geo: box(0.05, h, 0.05, x - w / 2 + (w * i) / cols, y, z + 0.04), colour: DARK_WOOD });
  for (const f of [-1 / 6, 1 / 6]) parts.push({ geo: box(w, 0.05, 0.05, x, y + f * h * 1.4, z + 0.04), colour: DARK_WOOD });
  parts.push({ geo: box(w + 0.16, 0.1, 0.08, x, y + h / 2, z + 0.03), colour: DARK_WOOD });
  parts.push({ geo: box(w + 0.16, 0.1, 0.08, x, y - h / 2, z + 0.03), colour: DARK_WOOD });
  return parts;
}

/** Turns a part's shape about y by `yaw` and moves it to (x, y, z). */
export function place(parts: Part[], yaw: number, x: number, y: number, z: number): Part[] {
  for (const p of parts) p.geo.rotateY(yaw).translate(x, y, z);
  return parts;
}
