import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { publicFileExists } from './lib/public-file.mjs';
import { slugFromTitle } from './lib/slug.mjs';

// File berawalan "_" (misalnya _template.md) tidak ikut tampil di web.
const pattern = ['*.md', '!_*.md'];

const listing = {
  order: z.number().int().positive(),
  meta: z.string(),
  title: z.string(),
  summary: z.string(),
  thumb: z.string(),
  thumbAlt: z.string(),
  dek: z.string(),
  description: z.string(),
};

const library = defineCollection({
  loader: glob({ pattern, base: './src/content/library' }),
  schema: z.object({
    ...listing,
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    imageCaption: z.string().optional(),
    // Nama file di src/content/reports tanpa .md, kalau tulisan ini punya report.
    report: z.string().optional(),
  }),
});

// Alamat report = judulnya. Dua report dengan judul sama menghentikan build.
const reportFiles = new Map<string, string>();
function reportId({ entry, data }: { entry: string; data: Record<string, unknown> }) {
  if (typeof data.title !== 'string' || !data.title.trim()) throw new Error(`reports/${entry}: title wajib diisi`);
  const id = slugFromTitle(data.title);
  const other = reportFiles.get(id);
  if (other && other !== entry) throw new Error(`reports/${entry} dan reports/${other} punya alamat sama (${id}). Ganti salah satu judulnya.`);
  reportFiles.set(id, entry);
  return id;
}

const lynkUrl = z.url({ protocol: /^https$/, hostname: /^lynk\.id$/, error: 'harus link produk Lynk.id, misalnya https://lynk.id/...' });

const reports = defineCollection({
  loader: glob({ pattern, base: './src/content/reports', generateId: reportId }),
  schema: z
    .object({
      ...listing,
      // Gambar daftar, terpisah dari cover PDF. File wajib ada di public/.
      thumb: z.string({ error: 'gambar daftar (thumb) wajib diisi' }).refine(publicFileExists, 'gambar daftar tidak ditemukan di public/'),
      pages: z.number().int().positive(),
      // Wajib dipilih dengan sengaja. Price kosong tidak membuat report jadi gratis.
      access: z.enum(['free', 'voluntary', 'paid'], { error: 'access wajib diisi: free, voluntary, atau paid' }),
      // Hanya untuk access: paid, misalnya Rp99.000.
      price: z.string().regex(/^Rp\d{1,3}(\.\d{3})*$/, 'price ditulis seperti Rp99.000').optional(),
      // Produk Lynk.id report ini. Tombol "Download PDF" langsung membuka link ini.
      lynkUrl,
      // Hanya untuk access: paid. Wajib dipilih: true atau false.
      sample: z.boolean().optional(),
      // Produk sampel Rp0 di Lynk.id, wajib kalau sample: true.
      sampleUrl: lynkUrl.optional(),
      chapters: z.array(z.string()).min(1),
      audience: z.array(z.string()).min(1),
      previews: z.array(z.object({ image: z.string(), caption: z.string() })).default([]),
      // Nama file di src/content/library tanpa .md, kalau report ini punya tulisan.
      article: z.string().optional(),
    })
    .superRefine((data, ctx) => {
      const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
      if (data.access === 'paid') {
        if (!data.price) issue('price', 'report berbayar wajib punya price');
        if (data.sample === undefined) issue('sample', 'report berbayar wajib memilih sample: true atau false');
      } else {
        if (data.price) issue('price', 'price hanya untuk access: paid');
        if (data.sample) issue('sample', 'sampel hanya untuk access: paid');
      }
      if (data.sample && !data.sampleUrl) issue('sampleUrl', 'sample: true wajib punya sampleUrl');
      if (!data.sample && data.sampleUrl) issue('sampleUrl', 'sampleUrl hanya dipakai kalau sample: true');
    }),
});

export const collections = { library, reports };
