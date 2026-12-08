import { bayHeight } from './bayRegion.ts';
const xs = [-460,-440,-420,-400,-380,-360,-340,-320,-300,-280,-260,-240,-220,-200,-180,-160,-140,-120,-100,-60,-20,20,60,100,140];
console.log('z \\ x  ' + xs.map(x=>String(x).padStart(6)).join(''));
for (const z of [0,-20,-40,-60,-80,-100,-120,-140,-160,-180,-200,-220,-260,-300,-340]) console.log(String(z).padStart(6) + ' ' + xs.map(x=>bayHeight(x,z).toFixed(1).padStart(6)).join(''));
