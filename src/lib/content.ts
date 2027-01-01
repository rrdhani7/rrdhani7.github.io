import { getCollection } from 'astro:content';

// Urutan daftar ditentukan order. Dua entri dengan order sama menghentikan build.
export async function getOrdered<C extends 'library' | 'reports'>(collection: C) {
  const entries = (await getCollection(collection)).sort((a, b) => a.data.order - b.data.order);
  entries.forEach((entry, index) => {
    const next = entries[index + 1];
    if (next && next.data.order === entry.data.order) throw new Error(`${entry.filePath} dan ${next.filePath} punya order sama (${entry.data.order}). Ganti salah satunya.`);
  });
  return entries;
}

// Cari entri dari nama filenya (tanpa .md). Kalau tidak ada, hasilnya undefined dan linknya tidak ditampilkan.
export async function findByFile<C extends 'library' | 'reports'>(collection: C, file: string | undefined, from: string) {
  if (!file) return undefined;
  const entries = await getCollection(collection);
  const found = entries.find((entry) => entry.filePath?.endsWith(`/${file}.md`));
  if (!found) console.warn(`${from}: ${collection}/${file}.md tidak ada, link ke sana tidak ditampilkan`);
  return found;
}
