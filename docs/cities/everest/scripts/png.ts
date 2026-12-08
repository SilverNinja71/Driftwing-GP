// Tiny PNG writer and canvas for top-down maps (no dependencies).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

export class Img {
  data: Uint8Array;
  constructor(public W: number, public H: number) { this.data = new Uint8Array(W * H * 3); }
  set(px: number, py: number, c: number[]) {
    px = Math.round(px); py = Math.round(py);
    if (px < 0 || py < 0 || px >= this.W || py >= this.H) return;
    const o = (py * this.W + px) * 3;
    this.data[o] = c[0]; this.data[o + 1] = c[1]; this.data[o + 2] = c[2];
  }
  dot(px: number, py: number, c: number[], r = 1) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + 0.5) this.set(px + dx, py + dy, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number[], r = 0) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
    for (let i = 0; i <= n; i++) this.dot(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c, r);
  }
  save(path: string) {
    const { W, H } = this;
    const raw = Buffer.alloc((W * 3 + 1) * H);
    for (let y = 0; y < H; y++) {
      raw[y * (W * 3 + 1)] = 0;
      Buffer.from(this.data.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
    }
    const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
    const crc = (b: Buffer) => { let c = -1; for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
    const chunk = (type: string, d: Buffer) => {
      const len = Buffer.alloc(4); len.writeUInt32BE(d.length);
      const td = Buffer.concat([Buffer.from(type), d]);
      const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
      return Buffer.concat([len, td, c]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
    writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  }
}

/** 5x7 pixel font for labels */
const FONT: Record<string, string[]> = {};
const glyphs = `A:01110100011000111111100011000110001;B:11110100011000111110100011000111110;C:01110100011000010000100001000101110;D:11100100101000110001100011001011100;E:11111100001000011110100001000011111;F:11111100001000011110100001000010000;G:01110100011000010111100011000101111;H:10001100011000111111100011000110001;I:01110001000010000100001000010001110;J:00111000100001000010000101001001100;K:10001100101010011000101001001010001;L:10000100001000010000100001000011111;M:10001110111010110101100011000110001;N:10001110011010110011100011000110001;O:01110100011000110001100011000101110;P:11110100011000111110100001000010000;Q:01110100011000110001101011001001101;R:11110100011000111110101001001010001;S:01111100001000001110000010000111110;T:11111001000010000100001000010000100;U:10001100011000110001100011000101110;V:10001100011000110001100010101000100;W:10001100011000110101101011010101010;X:10001100010101000100010101000110001;Y:10001100010101000100001000010000100;Z:11111000010001000100010001000011111;0:01110100011001110101110011000101110;1:00100011000010000100001000010001110;2:01110100010000100010001000100011111;3:11111000100010000010000011000101110;4:00010001100101010010111110001000010;5:11111100001111000001000011000101110;6:00110010001000011110100011000101110;7:11111000010001000100010000100001000;8:01110100011000101110100011000101110;9:01110100011000101111000010001001100;-:00000000000000011111000000000000000;.:00000000000000000000000000110001100; :00000000000000000000000000000000000;#:01010010101111101010111110101001010;/:00001000010001000100010001000010000`;
for (const g of glyphs.split(';')) { const [k, v] = [g[0], g.slice(2)]; FONT[k] = [0, 1, 2, 3, 4, 5, 6].map((r) => v.slice(r * 5, r * 5 + 5)); }
export function text(img: Img, x: number, y: number, s: string, c: number[], scale = 1) {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] ?? FONT[' '];
    for (let r = 0; r < 7; r++) for (let k = 0; k < 5; k++) if (g[r][k] === '1')
      for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++) img.set(cx + k * scale + a, y + r * scale + b, c);
    cx += 6 * scale;
  }
}
