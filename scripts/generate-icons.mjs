import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function drawRoundedRectAlpha(x, y, size, rx, ry, w, h, r) {
  const px = x - rx;
  const py = y - ry;
  if (px < 0 || py < 0 || px > w || py > h) return 0;
  const dx = Math.max(r - px, 0, px - (w - r));
  const dy = Math.max(r - py, 0, py - (h - r));
  if (dx === 0 && dy === 0) return 1;
  const dist = Math.hypot(dx, dy);
  if (dist <= r - 0.75) return 1;
  if (dist >= r + 0.75) return 0;
  return (r + 0.75 - dist) / 1.5;
}

function generateIcon(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const bg = [0x1e, 0x7a, 0x56]; // #1E7A56 sage-emerald
  const fg = [0xf8, 0xf7, 0xf4]; // #F8F7F4 warm paper

  const s = size;
  for (let y = 0; y < s; y++) {
    const rowStart = y * (s * 4 + 1);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < s; x++) {
      // Subtle radial lighten near top-left
      const t = 1 - Math.hypot(x / s - 0.28, y / s - 0.22);
      const boost = Math.max(0, t) * 14;
      let r = Math.min(255, bg[0] + boost * 0.6);
      let g = Math.min(255, bg[1] + boost);
      let b = Math.min(255, bg[2] + boost * 0.7);

      // Minimal wallet glyph
      const walletAlpha = drawRoundedRectAlpha(x, y, s, s * 0.21, s * 0.28, s * 0.58, s * 0.44, s * 0.085);
      // Inner cutout
      const innerAlpha = drawRoundedRectAlpha(x, y, s, s * 0.265, s * 0.335, s * 0.47, s * 0.33, s * 0.045);
      // Clasp pill on right
      const claspAlpha = drawRoundedRectAlpha(x, y, s, s * 0.56, s * 0.43, s * 0.27, s * 0.14, s * 0.055);
      // Clasp dot
      const dotDist = Math.hypot(x - s * 0.635, y - s * 0.5);
      const dotAlpha = Math.max(0, Math.min(1, s * 0.032 - dotDist + 0.75));
      // Subtle leaf/bar above wallet
      const cardAlpha = drawRoundedRectAlpha(x, y, s, s * 0.3, s * 0.22, s * 0.34, s * 0.1, s * 0.035);

      const alpha = Math.max(
        Math.max(0, walletAlpha - innerAlpha * 0.85),
        claspAlpha * (1 - dotAlpha * 0.9),
        cardAlpha * 0.55
      );

      r = Math.round(r * (1 - alpha) + fg[0] * alpha);
      g = Math.round(g * (1 - alpha) + fg[1] * alpha);
      b = Math.round(b * (1 - alpha) + fg[2] * alpha);

      const i = rowStart + 1 + x * 4;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
      raw[i + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(s, 0);
  ihdr.writeUInt32BE(s, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([signature, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

const outDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'icon-192.png'), generateIcon(192));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), generateIcon(512));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), generateIcon(180));
console.log('Generated PWA icons in', outDir);
