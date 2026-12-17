// P7's checks (CITY.md 15): empty = fine. Never imported by game code.
// The crowds (8.4): counts by preset for both routes, one instanced draw of two-triangle people,
// 12 k triangles at most, nobody on either race corridor, the ferry's crowd riding its bob.

import { Track } from '../../../world/track';
import { rainlightRun, lumenLoop } from '../routes';
import { CROWD_GROUPS } from '../places';
import { buildCrowds, crowdCount, crowdGroups, placeCrowds, FERRY_BOB } from '../art/crowds';

export function audit(): string[] {
  const out: string[] = [];
  const bad = (cond: boolean, msg: string) => { if (!cond) out.push(msg); };
  const tracks = { 'newyork-rainlight': new Track(rainlightRun()), 'newyork-lumen': new Track(lumenLoop()) };
  for (const [route, track] of Object.entries(tracks)) {
    const groups = crowdGroups(route);
    bad(groups.every((g) => !g.route || g.route === route), `${route}: a group of another route`);
    for (const preset of ['low', 'medium', 'high', 'ultra']) {
      const p = placeCrowds(track, route, preset);
      for (const g of groups) {
        const want = preset === 'low' ? Math.round(g.count / 2) : preset === 'medium' ? g.count : Math.round(g.count * 1.5);
        bad(crowdCount(g.count, preset) === want, `${route} ${preset}: ${g.id} count rule`);
        bad(p.byGroup[g.id] === want, `${route} ${preset}: ${g.id} has ${p.byGroup[g.id]} people (want ${want})`);
      }
      bad(p.dropped === 0, `${route} ${preset}: ${p.dropped} people would stand on the race corridor`);
      bad(p.n * 2 <= 12000, `${route} ${preset}: ${p.n * 2} triangles (want <= 12 k)`);
      // nobody on either route's corridor (groups without a route show on both)
      for (const t of Object.values(tracks)) {
        let on = 0;
        for (let i = 0; i < p.n; i++) {
          const x = p.pos[i * 3], z = p.pos[i * 3 + 2];
          const k = t.nearestGlobal(x, z);
          const pr = t.project(x, z, k);
          // a person on a deck or roof well above the other road is not on it
          if (Math.abs(p.pos[i * 3 + 1] - t.y[k]) > 6) continue;
          if (Math.abs(pr.lat) < t.halfW[pr.a] + t.shoulder) on++;
        }
        bad(on === 0, `${route} ${preset}: ${on} people on ${t.def.id}'s corridor`);
      }
      // the ferry's crowd is flagged to bob, nobody else
      let ferry = 0;
      for (let i = 0; i < p.n; i++) if (p.anim[i * 4 + 2] > 1.5) ferry++;
      const fg = groups.find((g) => g.onFerry);
      bad(ferry === (fg ? crowdCount(fg.count, preset) : 0), `${route} ${preset}: ${ferry} people ride the ferry`);
      // about 60 % may carry umbrellas
      let u = 0;
      for (let i = 0; i < p.n; i++) if (p.anim[i * 4 + 2] % 2 >= 0.5) u++;
      bad(Math.abs(u / p.n - 0.6) < 0.06, `${route} ${preset}: ${((u / p.n) * 100).toFixed(0)} % with umbrellas (want about 60 %)`);
    }
    // one draw: a single instanced mesh
    const built = buildCrowds(track, route, 'medium');
    bad(!!built, `${route}: no crowd mesh`);
    if (built) {
      const { mesh } = built;
      bad(mesh.isInstancedMesh && mesh.children.length === 0, `${route}: crowds are not one instanced mesh`);
      bad(mesh.geometry.getAttribute('position').count === 4 && (mesh.geometry.index?.count ?? 0) === 6, `${route}: a person is not one two-triangle quad`);
      bad(mesh.count === built.people.n, `${route}: instance count ${mesh.count} vs ${built.people.n}`);
      mesh.geometry.dispose();
      (mesh.material as { dispose(): void }).dispose();
    }
  }
  const fg = CROWD_GROUPS.find((g) => g.onFerry);
  bad(!!fg && Math.abs(fg.x - FERRY_BOB.x) < 10 && Math.abs(fg.z - FERRY_BOB.z) < 1, 'the ferry crowd is not on the ferry pivot');
  return out;
}
