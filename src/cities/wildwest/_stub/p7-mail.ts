// STAND-IN for package P4's `mailState()` (CITY.md §9.6), until art/rail.ts exports it. P7's puffs
// (art/life.ts) read it every frame. The integrator: once art/rail.ts exports `mailState` with this
// shape, change life.ts's import to `from './rail'` and delete this file.
//
// The contract P7 codes against:
//   - one module-level state object, updated by the Mail's extra in its own update(), which runs
//     before life.ts's (art.ts lists rail before life);
//   - read-only for P7, never reallocated (P7 reads it every frame, so no per-frame objects).
//
// This stand-in keeps the Mail standing at Goldspur's platform with steam up, so the puffs have a
// stack to steam from on both routes.

export interface MailState {
  /** the Mail is built on this route and in the world */
  active: boolean;
  /** the stack's top in world metres (local (4.55, 4.2, 0) on the locomotive) */
  x: number; y: number; z: number;
  /** the unit heading the locomotive faces, in x and z */
  dx: number; dz: number;
  /** speed along the line, m/s (0 standing) */
  speed: number;
  /** chuffs so far, a running count (4 per driving-wheel turn); a puff leaves at each whole step */
  chuff: number;
}

const STATE: MailState = { active: true, x: 95.5, y: 123.8, z: -233, dx: -1, dz: 0, speed: 0, chuff: 0 };

export function mailState(): Readonly<MailState> {
  return STATE;
}
