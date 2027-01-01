import { getCollection } from 'astro:content';

// Cari entri dari nama filenya (tanpa .md). Kalau tidak ada, hasilnya undefined dan linknya tidak ditampilkan.
export async function findByFile<C extends 'library' | 'reports'>(collection: C, file: string | undefined, from: string) {
  if (!file) return undefined;
  const entries = await getCollection(collection);
  const found = entries.find((entry) => entry.filePath?.endsWith(`/${file}.md`));
  if (!found) console.warn(`${from}: ${collection}/${file}.md tidak ada, link ke sana tidak ditampilkan`);
  return found;
}
