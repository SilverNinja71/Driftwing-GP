// Where Madrid's camera is, for the parts the engine updates without one. The districts extra (core.ts)
// sees the camera every frame and writes it here; the props (props.ts), which the engine updates with
// only the time and the night's lights, read it a frame later to draw just the furniture within the
// scenery distance. Until a districts extra has run (tests, the first frame) `seen` is false and the
// props draw everything.

import * as THREE from 'three';

export const madridView = {
  /** the camera's world position last frame */
  pos: new THREE.Vector3(),
  /** the preset's scenery distance (m) */
  sceneryDistance: 650,
  seen: false,
};
