import type { RampSite, RingSite, CrowdSite } from './placements';
export function convert(def: any) {
  def.ramps = (def.ramps ?? []).map((r: any): RampSite => ({ s: r.at ?? r.s, kind: r.kind ?? 'kicker', len: r.len, h: r.height ?? r.h, style: r.style, lat: r.lat, w: r.width ?? r.w, flight: r.flight }));
  def.rings = (def.rings ?? []).map((r: any): RingSite => (r.at !== undefined ? { s: r.at, lat: r.lat, up: r.up, r: r.r } : { ...r }));
  def.crowds = (def.crowds ?? []).map((c: any): CrowdSite => ({ s: c.at ?? c.s, side: c.side, size: c.size }));
  return def;
}
