import { naturalHeight } from '../sim/veniceRegion';
const wet: string[] = [];
for (let x = 60; x <= 137; x += 1) for (let z = -27; z <= 103; z += 1) if (naturalHeight(x, z) < 1.9) wet.push(`${x},${z}`);
console.log('wet samples', wet.length, wet.slice(0, 12).join(' '), '...', wet.slice(-6).join(' '));
for (const x of [130, 132, 134, 135, 136, 137, 138, 140]) console.log('x', x, 'z 40 ->', naturalHeight(x, 40).toFixed(2), ' z -20 ->', naturalHeight(x, -20).toFixed(2), ' z 100 ->', naturalHeight(x, 100).toFixed(2));
for (const z of [99, 100, 101, 102, 103, 104]) console.log('z', z, 'x 100 ->', naturalHeight(100, z).toFixed(2));
