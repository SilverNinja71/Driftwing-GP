// Each package's acceptance checks are plain data: `SPECS: Spec[]` in spec/pN.ts, run by
// tests/cities/greece.test.ts in its own describe block. No vitest import here: assertions throw.
// The app never imports spec/.

export interface Spec { name: string; run: () => void | Promise<void>; timeout?: number }

export class SpecError extends Error {}

/** Fails with `msg` unless `ok`. */
export function check(ok: boolean, msg: string): void {
  if (!ok) throw new SpecError(msg);
}

/** `v` within `tol` of `want`. */
export function near(v: number, want: number, tol: number, what = 'value'): void {
  check(Number.isFinite(v) && Math.abs(v - want) <= tol, `${what}: ${v} is not within ${tol} of ${want}`);
}

/** `lo` <= `v` <= `hi`. */
export function within(v: number, lo: number, hi: number, what = 'value'): void {
  check(Number.isFinite(v) && v >= lo && v <= hi, `${what}: ${v} is not in [${lo}, ${hi}]`);
}

/** Runs `f` on every item and fails once with every message, so one run lists all the misses. */
export function all<T>(items: Iterable<T>, f: (item: T) => void, what = 'items'): void {
  const misses: string[] = [];
  for (const it of items) {
    try { f(it); } catch (e) { misses.push(e instanceof Error ? e.message : String(e)); }
  }
  check(misses.length === 0, `${what}: ${misses.length} failed\n  ${misses.join('\n  ')}`);
}
