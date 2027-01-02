import { readFileSync, statSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';

// JavaScript biasa supaya astro check tidak butuh @types/node.
// Benar kalau path menunjuk file gambar yang ada di dalam public/, bukan folder atau file di luar public/.
export function publicImageExists(path) {
  if (!/\.(png|jpe?g|webp|avif|gif|svg)$/i.test(path)) return false;
  const publicDir = resolve('public');
  const file = resolve(publicDir, path);
  const inside = relative(publicDir, file);
  if (!inside || inside.startsWith(`..${sep}`) || inside === '..') return false;
  return statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;
}

// Ukuran asli gambar PNG atau JPEG di public/, dibaca dari header file saat build. Dipakai lightbox (data-pswp-width/height).
// Format lain atau header tidak terbaca: undefined.
export function publicImageSize(path) {
  const bytes = readFileSync(resolve('public', path));
  if (bytes.toString('ascii', 1, 4) === 'PNG') return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let at = 2; at + 9 < bytes.length; at += 2 + bytes.readUInt16BE(at + 2)) {
      if (bytes[at] !== 0xff) return undefined;
      const marker = bytes[at + 1];
      // SOF0 sampai SOF15, kecuali DHT (c4), JPG (c8), dan DAC (cc).
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) };
    }
  }
  return undefined;
}
