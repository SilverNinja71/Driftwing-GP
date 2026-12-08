// Building after the first frame, in idle slices (CITY.md §9.2: every sprint-only zone).
//
// API:
//   deferBuild(group, steps) -> cancel()
//       runs each step after the first frame, a few per idle slice (about 6 ms each, at least one), in
//       order. Steps add what they build to `group` (already in the scene). cancel() drops the rest.
//   deferZones(name, ctx, builders) -> DeferredZones (a CityExtra)
//       the usual way to defer zones: returns at once with an empty group; each builder (() => ZoneSpec,
//       or null to skip) is turned into a zone() in its own slice and added to the group. update,
//       setShadows and dispose reach every zone built so far. .zones lists them.
//   flushDeferred()   runs every pending step now (tests, captures)
//   pendingSteps()    how many steps are waiting
import * as THREE from 'three';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { zone, type ZoneExtra, type ZoneSpec } from './zone';

const SLICE_MS = 6;

interface Job { steps: (() => void)[]; next: number; cancelled: boolean; group: THREE.Group }
const jobs = new Set<Job>();

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function runStep(job: Job) {
  const step = job.steps[job.next++];
  try {
    step();
  } catch (e) {
    console.error(`wildwest: a deferred build step for ${job.group.name || 'a group'} failed`, e);
  }
  if (job.next >= job.steps.length) jobs.delete(job);
}

type Idle = (cb: (d: { timeRemaining(): number }) => void, o?: { timeout: number }) => number;

function schedule(fn: (budget: () => number) => void): () => void {
  const g = globalThis as unknown as { requestIdleCallback?: Idle; cancelIdleCallback?: (h: number) => void };
  if (g.requestIdleCallback) {
    const h = g.requestIdleCallback((d) => fn(() => d.timeRemaining()), { timeout: 200 });
    return () => g.cancelIdleCallback?.(h);
  }
  const h = setTimeout(() => {
    const t0 = now();
    fn(() => SLICE_MS - (now() - t0));
  }, 16);
  return () => clearTimeout(h);
}

/** After the first frame (two animation frames where there are any), then idle slices. */
function afterFirstFrame(fn: () => void): () => void {
  const raf = (globalThis as { requestAnimationFrame?: (cb: () => void) => number }).requestAnimationFrame;
  let cancelled = false;
  if (raf) raf(() => raf(() => { if (!cancelled) fn(); }));
  else setTimeout(() => { if (!cancelled) fn(); }, 0);
  return () => { cancelled = true; };
}

export function deferBuild(group: THREE.Group, steps: (() => void)[]): () => void {
  const job: Job = { steps, next: 0, cancelled: false, group };
  if (!steps.length) return () => {};
  jobs.add(job);
  let cancelPending = afterFirstFrame(function slice() {
    cancelPending = schedule((budget) => {
      if (job.cancelled) return;
      const t0 = now();
      do runStep(job);
      while (job.next < job.steps.length && budget() > 1 && now() - t0 < SLICE_MS);
      if (job.next < job.steps.length && !job.cancelled) slice();
    });
  });
  return () => {
    job.cancelled = true;
    jobs.delete(job);
    cancelPending();
  };
}

/** Run every pending step now. */
export function flushDeferred() {
  for (const job of [...jobs]) while (!job.cancelled && job.next < job.steps.length) runStep(job);
}

export const pendingSteps = () => [...jobs].reduce((n, j) => n + j.steps.length - j.next, 0);

export interface DeferredZones extends CityExtra {
  object: THREE.Group;
  zones: ZoneExtra[];
}

export function deferZones(name: string, ctx: ExtrasContext, builders: (() => ZoneSpec | null)[]): DeferredZones {
  const group = new THREE.Group();
  group.name = name;
  const zones: ZoneExtra[] = [];
  let shadows = ctx.shadows;
  let disposed = false;
  const cancel = deferBuild(group, builders.map((b) => () => {
    if (disposed) return;
    const spec = b();
    if (!spec) return;
    const z = zone(spec, { ...ctx, shadows });
    zones.push(z);
    group.add(z.object);
  }));
  return {
    object: group,
    zones,
    update(time: number, atm: Atmosphere, camera: THREE.Camera) {
      for (const z of zones) z.update?.(time, atm, camera);
    },
    setShadows(on: boolean) {
      shadows = on;
      for (const z of zones) z.setShadows?.(on);
    },
    dispose() {
      disposed = true;
      cancel();
      for (const z of zones) z.dispose();
      zones.length = 0;
      group.clear();
    },
  };
}
