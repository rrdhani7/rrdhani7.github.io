import { statSync } from 'node:fs';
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
