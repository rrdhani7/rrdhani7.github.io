import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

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

const reports = defineCollection({
  loader: glob({ pattern, base: './src/content/reports' }),
  schema: z.object({
    ...listing,
    pages: z.number().int().positive(),
    // Tanpa price, report ditandai Gratis.
    price: z.string().optional(),
    chapters: z.array(z.string()).min(1),
    audience: z.array(z.string()).min(1),
    previews: z.array(z.object({ image: z.string(), caption: z.string() })).default([]),
    // Nama file di src/content/library tanpa .md, kalau report ini punya tulisan.
    article: z.string().optional(),
  }),
});

export const collections = { library, reports };
