// Tiny PNG map renderer for design checks.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

export class Img {
  data: Uint8Array;
  constructor(public W: number, public H: number, public minx: number, public minz: number, public scale: number) {
    this.data = new Uint8Array(W * H * 3);
  }
  px(x: number, z: number) { return [Math.round((x - this.minx) / this.scale), Math.round((z - this.minz) / this.scale)]; }
  set(X: number, Y: number, c: number[]) {
    if (X < 0 || Y < 0 || X >= this.W || Y >= this.H) return;
    const o = (Y * this.W + X) * 3; this.data[o] = c[0]; this.data[o + 1] = c[1]; this.data[o + 2] = c[2];
  }
  dot(x: number, z: number, c: number[], rad = 0) {
    const [X, Y] = this.px(x, z);
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) if (dx * dx + dy * dy <= rad * rad + rad) this.set(X + dx, Y + dy, c);
  }
  line(x1: number, z1: number, x2: number, z2: number, c: number[], rad = 0) {
    const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / (this.scale * 0.5)) + 1;
    for (let k = 0; k <= n; k++) this.dot(x1 + ((x2 - x1) * k) / n, z1 + ((z2 - z1) * k) / n, c, rad);
  }
  rect(x: number, z: number, w: number, d: number, c: number[]) {
    for (let a = x - w / 2; a <= x + w / 2; a += this.scale * 0.5) for (let b = z - d / 2; b <= z + d / 2; b += this.scale * 0.5) this.dot(a, b, c);
  }
  // 3x5 digit font for labels
  text(x: number, z: number, s: string, c: number[]) {
    const F: Record<string, string[]> = {
      '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'],
      '3': ['111', '001', '111', '001', '111'], '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
      '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'], '8': ['111', '101', '111', '101', '111'],
      '9': ['111', '101', '111', '001', '111'], '-': ['000', '000', '111', '000', '000'], ' ': ['000', '000', '000', '000', '000'],
      'R': ['110', '101', '110', '101', '101'], 'G': ['111', '100', '101', '101', '111'], 'S': ['111', '100', '111', '001', '111'],
      'F': ['111', '100', '110', '100', '100'], 'O': ['111', '101', '101', '101', '111'], 'B': ['110', '101', '110', '101', '110'],
      'D': ['110', '101', '101', '101', '110'], 'Z': ['111', '001', '010', '100', '111'], 'L': ['100', '100', '100', '100', '111'],
      'T': ['111', '010', '010', '010', '010'], 'W': ['101', '101', '101', '111', '101'], 'K': ['101', '110', '100', '110', '101'],
      'P': ['111', '101', '111', '100', '100'], 'C': ['111', '100', '100', '100', '111'], 'A': ['111', '101', '111', '101', '101'],
      'M': ['101', '111', '101', '101', '101'], 'N': ['110', '101', '101', '101', '101'], 'E': ['111', '100', '111', '100', '111'],
      'H': ['101', '101', '111', '101', '101'], 'I': ['111', '010', '010', '010', '111'], 'U': ['101', '101', '101', '101', '111'],
      'V': ['101', '101', '101', '101', '010'], 'Y': ['101', '101', '010', '010', '010'], 'X': ['101', '101', '010', '101', '101'], 'Q': ['111', '101', '101', '111', '001'],
    };
    const [X0, Y0] = this.px(x, z);
    let X = X0;
    for (const ch of s.toUpperCase()) {
      const g = F[ch] ?? F[' '];
      for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (g[r][q] === '1') for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) this.set(X + q * 2 + a, Y0 + r * 2 + b, c);
      X += 8;
    }
  }
  save(path: string) {
    const { W, H, data } = this;
    const raw = Buffer.alloc((W * 3 + 1) * H);
    for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; Buffer.from(data.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1); }
    const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
    const crc = (b: Buffer) => { let c = -1; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
    const chunk = (type: string, body: Buffer) => {
      const len = Buffer.alloc(4); len.writeUInt32BE(body.length);
      const tb = Buffer.concat([Buffer.from(type), body]);
      const c = Buffer.alloc(4); c.writeUInt32BE(crc(tb));
      return Buffer.concat([len, tb, c]);
    };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
    writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  }
}
