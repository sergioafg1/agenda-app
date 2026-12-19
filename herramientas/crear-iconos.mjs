// Genera icon-192.png e icon-512.png sin dependencias (calendario sencillo).
// Uso: node herramientas/crear-iconos.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function trozo(tipo, datos) {
  const t = Buffer.from(tipo);
  const len = Buffer.alloc(4); len.writeUInt32BE(datos.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, datos])));
  return Buffer.concat([len, t, datos, crc]);
}
function png(w, h, pixel) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = pixel(x / w, y / h);
      const o = y * (w * 4 + 1) + 1 + x * 4;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    trozo('IHDR', ihdr), trozo('IDAT', deflateSync(raw)), trozo('IEND', Buffer.alloc(0))]);
}

const TEAL = [15, 118, 110, 255], BLANCO = [255, 255, 255, 255], ACENTO = [244, 196, 48, 255], GRIS = [214, 220, 224, 255];
function icono(u, v) {
  // Fondo turquesa; hoja blanca con banda superior amarilla y una cuadrícula de días.
  const dentro = (x0, y0, x1, y1) => u >= x0 && u <= x1 && v >= y0 && v <= y1;
  if (dentro(0.22, 0.24, 0.78, 0.30)) return ACENTO;
  if (dentro(0.30, 0.18, 0.34, 0.30) || dentro(0.66, 0.18, 0.70, 0.30)) return BLANCO;
  if (dentro(0.22, 0.30, 0.78, 0.80)) {
    const cx = (u - 0.22) / 0.56, cy = (v - 0.30) / 0.50;
    const c = Math.floor(cx * 4), f = Math.floor(cy * 3);
    const lx = cx * 4 - c, ly = cy * 3 - f;
    if (lx > 0.18 && lx < 0.82 && ly > 0.2 && ly < 0.8) return (c === 1 && f === 1) ? TEAL : GRIS;
    return BLANCO;
  }
  return TEAL;
}
for (const t of [192, 512]) writeFileSync(join(raiz, `icon-${t}.png`), png(t, t, icono));
console.log('Iconos creados');
