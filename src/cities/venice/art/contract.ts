// The frozen art API every Venice art module builds against (CITY.md §6.4). Type-only: changes
// only by the city lead's say, in one commit every package merges.

import type * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra } from '../../artTypes';
import type { BandLike } from '../../../game/tvCams';
import type { Kit } from './core/kit';

export type Preset = 'low' | 'medium' | 'high' | 'ultra';
export type PieceKind = 'hero' | 'building' | 'fabric' | 'bridge' | 'quay' | 'boat' | 'dress';
export interface FloodDef { colour: string; strength: number; y0: number; y1: number; falloff: number }
export interface ArchInstance { matrix: THREE.Matrix4; tint?: string; flood?: FloodDef }
export interface ArchPiece {
  name: string;                                        // unique: 'BT', 'fabric:12:7', 'quay:r3', 'arch:fanali'
  kind: PieceKind;
  lods: [THREE.BufferGeometry, THREE.BufferGeometry?, THREE.BufferGeometry?]; // from toGeometry(kit)
  instances: ArchInstance[];
  shadow?: 'lod1' | 'lod2' | 'none';                   // default 'none'
  skyline?: boolean;                                   // its LOD2 joins the skyline batch beyond the scenery distance
  lodAt?: [number, number];                            // override the preset's LOD distances (m)
}
export interface VeniceUniforms { uTime: { value: number }; lights: { value: number }; litShare: { value: number };
  wind: { value: number }; wet: { value: number }; fogShare: { value: number } }
export interface BuildCtx {
  track: Track; preset: Preset; shadows: boolean; renderer: THREE.WebGLRenderer;
  kit: () => Kit;                                      // a fresh Kit
  addPiece(p: ArchPiece): void;                        // into the ArchBatch (static, atlas material)
  addSkyline(p: ArchPiece): void;                      // into the skyline batch only
  addBands(b: BandLike[]): void;                       // TV-camera blockers for things not registered as props
  material: THREE.Material;                            // the atlas material, for a module's own movers
  uniforms: VeniceUniforms;
}
export interface ArtModule { id: string; build(ctx: BuildCtx): CityExtra[] }  // runs once per track build
