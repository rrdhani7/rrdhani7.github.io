import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { publicImageExists } from './lib/public-file.mjs';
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

// Skema strict: field yang salah ketik (misalnya artcle:) menghentikan build, tidak diam-diam diabaikan.
const library = defineCollection({
  loader: glob({ pattern, base: './src/content/library' }),
  schema: z.strictObject({
    ...listing,
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    imageCaption: z.string().optional(),
    // Nama file di src/content/reports tanpa .md, kalau tulisan ini punya report.
    report: z.string().optional(),
  }),
});

// Alamat report = judulnya. Dua report dengan judul sama menghentikan build.
// idOfFile dipakai supaya di pnpm dev, judul yang diganti tidak meninggalkan alamat lama yang dianggap bentrok.
const fileOfId = new Map<string, string>();
const idOfFile = new Map<string, string>();
function reportId({ entry, data }: { entry: string; data: Record<string, unknown> }) {
  if (typeof data.title !== 'string' || !data.title.trim()) throw new Error(`reports/${entry}: title wajib diisi`);
  const id = slugFromTitle(data.title);
  if (!id) throw new Error(`reports/${entry}: judul "${data.title}" tidak menghasilkan alamat halaman. Pakai huruf Latin atau angka di judul.`);
  if (id === 'index') throw new Error(`reports/${entry}: judul "${data.title}" menghasilkan alamat "index" yang tidak boleh dipakai. Ganti judulnya.`);
  const other = fileOfId.get(id);
  if (other && other !== entry) throw new Error(`reports/${entry} dan reports/${other} punya alamat sama (${id}). Ganti salah satu judulnya.`);
  const previous = idOfFile.get(entry);
  if (previous && previous !== id) fileOfId.delete(previous);
  fileOfId.set(id, entry);
  idOfFile.set(entry, id);
  return id;
}

// Wajib link produk: https://lynk.id/<akun>/..., bukan hanya https://lynk.id.
const lynkUrl = z
  .url({ protocol: /^https$/, hostname: /^lynk\.id$/, error: 'harus link produk Lynk.id, misalnya https://lynk.id/...' })
  .refine((url) => new URL(url).pathname.replace(/\/+$/, '') !== '', 'harus link produk Lynk.id, bukan hanya https://lynk.id');

const reports = defineCollection({
  loader: glob({ pattern, base: './src/content/reports', generateId: reportId }),
  schema: z
    .strictObject({
      ...listing,
      // Gambar daftar, terpisah dari cover PDF. File wajib ada di public/.
      thumb: z.string({ error: 'gambar daftar (thumb) wajib diisi' }).refine(publicImageExists, 'gambar daftar harus file gambar yang ada di dalam public/'),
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
      // Cover atas halaman (keputusan Juragan 2027-01-02). Kosong: tetap kartu navy. Desktop 4:5, HP 16:9.
      cover: z.string().refine(publicImageExists, 'cover harus file gambar yang ada di dalam public/').optional(),
      coverMobile: z.string().refine(publicImageExists, 'coverMobile harus file gambar yang ada di dalam public/').optional(),
      coverAlt: z.string().optional(),
      // imageLarge: gambar besar untuk lightbox (misalnya halaman-01@2x.png). Kosong: lightbox memakai image.
      previews: z
        .array(z.strictObject({
          image: z.string().refine(publicImageExists, 'gambar preview harus file gambar yang ada di dalam public/'),
          imageLarge: z.string().refine(publicImageExists, 'imageLarge harus file gambar yang ada di dalam public/').optional(),
          caption: z.string(),
        }))
        .default([]),
      // Nama file di src/content/library tanpa .md, kalau report ini punya tulisan.
      article: z.string().optional(),
    })
    .superRefine((data, ctx) => {
      const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });
      if (data.access === 'paid') {
        if (!data.price) issue('price', 'report berbayar wajib punya price');
        else if (!/[1-9]/.test(data.price)) issue('price', 'report berbayar tidak boleh Rp0. Pakai access: free atau voluntary');
        if (data.sample === undefined) issue('sample', 'report berbayar wajib memilih sample: true atau false');
      } else {
        if (data.price) issue('price', 'price hanya untuk access: paid');
        if (data.sample) issue('sample', 'sampel hanya untuk access: paid');
      }
      if (data.sample && !data.sampleUrl) issue('sampleUrl', 'sample: true wajib punya sampleUrl');
      if (!data.sample && data.sampleUrl) issue('sampleUrl', 'sampleUrl hanya dipakai kalau sample: true');
      if (data.cover && !data.coverAlt?.trim()) issue('coverAlt', 'cover wajib punya coverAlt');
      if (!data.cover && (data.coverMobile || data.coverAlt)) issue('cover', 'coverMobile dan coverAlt hanya dipakai kalau cover diisi');
    }),
});

export const collections = { library, reports };
