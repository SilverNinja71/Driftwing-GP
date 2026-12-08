import { fog, lan, deckY } from './tracks.ts';
console.log('fog n', fog.x.length, 'ds', fog.ds, 'lan n', lan.x.length, 'halfW fog', fog.halfW[1000], 'lan', lan.halfW[100]);
for (const z of [-1715, -1700, -1685, -1530, -1180, -830, -675, -660, -645]) console.log(z, deckY(z).toFixed(2));
console.log(Object.keys(fog).join(' '));
