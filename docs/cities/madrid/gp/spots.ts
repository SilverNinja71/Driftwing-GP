import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';
for (const [nm, t] of [['paseo', new Track(R.paseoDorado())], ['anillo', new Track(R.anilloCaldera())]] as const) {
  console.log('==', nm);
  for (const [label, x, z] of [['start crowd W', -24, -1676], ['Gemelas podium', -26, -1545], ['Globo', 16, -1272], ['gate N plaza', -29, -1025], ['La Caldera centre', 0, -900], ['La Caldera E side', 84, -900], ['La Caldera W side', -84, -900], ['gate S plaza', -29, -778], ['Columna', 0, -550], ['Fuente de la Diosa', -48, 0], ['Puerta del Poniente', 0, 230], ['Plaza del Cine', -450, 18], ['Plaza de Espana', -800, -10], ['Templo', -950, -220], ['Palacio del Ocaso', -980, 450], ['San Telmo', -1000, 610], ['beach jets', -1405, 600], ['finish beach', -1405, 815], ['circuit start W', -262, -990]] as [string, number, number][]) {
    const i = t.nearestGlobal(x, z);
    const lat = (x - t.x[i]) * t.rx[i] + (z - t.z[i]) * t.rz[i];
    const d = Math.hypot(x - t.x[i], z - t.z[i]);
    console.log(`${label.padEnd(20)} s ${(i * t.ds).toFixed(0).padStart(5)}  lat ${lat.toFixed(0).padStart(5)} (${lat > 0 ? 'right' : 'left'})  dist ${d.toFixed(0)} m  heading ${(Math.atan2(t.tx[i], -t.tz[i]) * 57.3 + 360) % 360 | 0} deg`);
  }
}
