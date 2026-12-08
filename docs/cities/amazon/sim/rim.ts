import { rimZ, bankZ, channelAt, naturalHeight } from './src/world/amazon';
for (let x = -700; x <= 900; x += 50) console.log(x, 'rimZ', rimZ(x).toFixed(0), 'footZ', (rimZ(x) + 95).toFixed(0), 'bankZ', bankZ(x).toFixed(0));
