// Critic: how many 128 m terrain chunks CITY.md §5.2's fine() boxes upgrade, and their triangle cost.
const boxes = [[-1720,-1570,-1000,-380],[-680,-540,-480,-180],[-300,-80,120,320],[-1270,-1205,-610,-515],[-1470,-1415,-610,-515],[-1890,-1830,-610,-510],[-80,0,150,235]];
const N = 128, set = new Set();
for (const [x0,x1,z0,z1] of boxes) for (let gx = Math.floor(x0/N); gx <= Math.floor(x1/N); gx++) for (let gz = Math.floor(z0/N); gz <= Math.floor(z1/N); gz++) {
  // fine() is tested against the chunk box with strict overlap, as in Japan's BOWL test
  if ((gx+1)*N > x0 && gx*N < x1 && (gz+1)*N > z0 && gz*N < z1) set.add(gx+','+gz);
}
const n = set.size;
for (const [name, detail] of [['Low',0.5],['Medium',0.75],['High',1]]) {
  const fine = Math.max(8, Math.round(44*detail)), near = Math.round(32*detail);
  console.log(`${name}: ${n} fine chunks x ${fine*fine*2} tris = ${n*fine*fine*2}; as plain near chunks (${near} segs) ${n*near*near*2}; extra at most ${n*(fine*fine-near*near)*2}`);
}
const gorge = [...set].filter((k) => { const [gx,gz] = k.split(',').map(Number); return gx*N < -1500 && gz*N < -300; }).length;
console.log('chunks in the gorge/reef/arch area:', gorge);
