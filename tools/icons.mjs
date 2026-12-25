// Original wooden Montessori fraction disc icons (anti-aliased PNG, zero dependencies).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function blend(dst, src, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    dst[0] * (1 - a) + src[0] * a,
    dst[1] * (1 - a) + src[1] * a,
    dst[2] * (1 - a) + src[2] * a
  ];
}

// Palette matching the wooden Muji fraction tray
const BG = [0xf6, 0xf3, 0xec];
const WOOD = [0xb8, 0x98, 0x72];
const WOOD_EDGE = [0x8c, 0x6f, 0x4e];
const SLOT = [0xeb, 0xe4, 0xd6];
const CLAY = [0xc8, 0x6d, 0x51];
const CLAY_DARK = [0x99, 0x4b, 0x33];
const SAGE = [0x4b, 0x7d, 0x72];
const SAGE_DARK = [0x33, 0x5a, 0x52];
const LINE = [0xdf, 0xd9, 0xcc];

function sample(nx, ny) {
  // Normalized coordinates [-1, 1]
  const cx = -0.02, cy = 0.02;
  const dx = nx - cx, dy = ny - cy;
  const r = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx); // -PI..PI

  let col = BG;

  // Detached top-right quarter slice (clay terracotta, slightly offset)
  const ox = nx - (cx + 0.095), oy = ny - (cy - 0.095);
  const or = Math.hypot(ox, oy);
  const oang = Math.atan2(oy, ox);
  const inQuarter = oang >= -Math.PI / 2 && oang <= 0;

  // Main wooden tray outer ring
  if (r <= 0.72) {
    col = WOOD_EDGE;
  }
  if (r <= 0.695) {
    // Subtle wood grain tint
    const grain = Math.sin((nx * 14 + ny * 4) * 0.9) * 4;
    col = [WOOD[0] + grain, WOOD[1] + grain * 0.9, WOOD[2] + grain * 0.7];
  }
  if (r <= 0.595) {
    col = WOOD_EDGE;
  }
  if (r <= 0.575) {
    col = SLOT;
  }

  // Left half sage filled (PI/2 to PI or -PI to -PI/2)
  const inLeftHalf = angle <= -Math.PI / 2 || angle >= Math.PI / 2;
  // Bottom-right quarter warm wood/line slot divider
  if (r <= 0.565 && inLeftHalf) {
    col = SAGE;
    if (r >= 0.525 || Math.abs(dx) < 0.022) col = SAGE_DARK;
  }
  // Right-bottom quarter divider tick
  if (r <= 0.565 && !inLeftHalf && angle > 0) {
    if (Math.abs(dy) < 0.018 || Math.abs(dx) < 0.018) col = LINE;
  }
  // Inner crisp center hole / wooden peg hint
  if (r <= 0.055) col = WOOD_EDGE;
  if (r <= 0.032) col = BG;

  // Draw subtle shadow under detached quarter slice
  if (inQuarter && or <= 0.57 && Math.hypot(nx - (cx + 0.08), ny - (cy - 0.055)) <= 0.57) {
    const shAng = Math.atan2(ny - (cy - 0.055), nx - (cx + 0.08));
    if (shAng >= -Math.PI / 2 && shAng <= 0) {
      col = blend(col, [0x40, 0x32, 0x24], 0.14);
    }
  }

  // Draw detached terracotta 1/4 slice cleanly on top
  if (inQuarter && or <= 0.565 && ox >= 0.012 && oy <= -0.012) {
    col = CLAY;
    if (or >= 0.525 || ox < 0.042 || oy > -0.042) {
      col = CLAY_DARK;
    }
  }

  return col;
}

mkdirSync('icons', { recursive: true });
const SS = 2; // 2x2 supersampling for crisp edges
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    const rowStart = y * (n * 3 + 1);
    data[rowStart] = 0; // filter None
    for (let x = 0; x < n; x++) {
      let rSum = 0, gSum = 0, bSum = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = (x + (sx + 0.5) / SS) / n * 2 - 1;
          const py = (y + (sy + 0.5) / SS) / n * 2 - 1;
          const c = sample(px, py);
          rSum += c[0];
          gSum += c[1];
          bSum += c[2];
        }
      }
      const div = SS * SS;
      const off = rowStart + 1 + x * 3;
      data[off] = Math.max(0, Math.min(255, Math.round(rSum / div)));
      data[off + 1] = Math.max(0, Math.min(255, Math.round(gSum / div)));
      data[off + 2] = Math.max(0, Math.min(255, Math.round(bSum / div)));
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync(`icons/app-${n}.png`, png);
}
console.log('Generated icons/app-180.png, app-192.png, app-512.png');
