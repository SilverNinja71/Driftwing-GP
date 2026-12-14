// New York's canvas atlases (P2): the facade atlas, the neon atlas and the screens. Painted once
// per page load, cached at module level, shared by both routes. No text is ever drawn.
// Stub: the city material draws its windows procedurally until the atlas lands.

export type CellName = string;

/** An atlas cell's rectangle (u0, v0, u1, v1); zeros when the atlas has no such cell. */
export function cellRect(_name: CellName): [number, number, number, number] {
  return [0, 0, 0, 0];
}
