import { naturalHeight, zoneAt, canopyTop, bankZ, rimZ } from './src/world/amazon';
const P: [string, number, number][] = [
  ['start grid', -60, 470], ['start N', -65, 270], ['alley', -150, 200], ['hollow', -275, 120], ['caiman crossing', -375, 125],
  ['escarp foot', -600, -40], ['turnstile', -620, -90], ['stair start', -560, -130], ['caiman steps', -300, -140], ['rim', -150, -215],
  ['plateau', -100, -300], ['gorge head', 0, -430], ['lip W', -89, -430], ['falls lip', 0, -470], ['plateau river', 0, -520], ['mother tree', -72, -508],
  ['gorge mid', 15, -230], ['falls creek', 14, 80], ['sun terrace', 330, -260], ['rim E', 300, -200], ['causeway bottom', 720, -90],
  ['lianas', 760, 300], ['riverbank', 760, 560], ['finish', 900, 600], ['river', 0, 900], ['far bank', 0, 1900], ['lagoon', -235, 585], ['tepui', 520, -2900],
];
for (const [n, x, z] of P) console.log(n.padEnd(16), x, z, 'h', naturalHeight(x, z).toFixed(1), zoneAt(x, z), 'canopy', canopyTop(x, z).toFixed(1));
console.log('bankZ(0)', bankZ(0).toFixed(0), 'rimZ(0)', rimZ(0).toFixed(0), 'rimZ(-150)', rimZ(-150).toFixed(0), 'rimZ(300)', rimZ(300).toFixed(0), 'rimZ(-600)', rimZ(-600).toFixed(0));
// timing
let t = performance.now(); let s = 0; for (let i = 0; i < 200000; i++) s += naturalHeight((i % 1000) * 3 - 1500, Math.floor(i / 1000) * 10 - 1000); console.log('200k samples', (performance.now() - t).toFixed(0), 'ms');
