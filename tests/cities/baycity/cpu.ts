// CPU time for the bay city's timing tests: what this process spends, not wall time, since the
// suite's workers share the machine. Best of several readings.

/** CPU milliseconds this process spends in `f`. */
export function cpuMs(f: () => void): number {
  const c = process.cpuUsage();
  f();
  const d = process.cpuUsage(c);
  return (d.user + d.system) / 1000;
}

/** The least CPU milliseconds of `n` runs of `f` (the last run's result is kept by the caller). */
export function bestCpuMs(f: () => void, n = 3): number {
  let best = Infinity;
  for (let i = 0; i < n; i++) best = Math.min(best, cpuMs(f));
  return best;
}
