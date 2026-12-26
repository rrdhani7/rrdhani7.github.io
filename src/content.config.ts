import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const work = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/work' }),
  schema: z.object({
    order: z.number().int().positive(),
    company: z.string(),
    year: z.string(),
    listTitle: z.string(),
    summary: z.string(),
    thumb: z.string(),
    thumbAlt: z.string(),
    published: z.boolean(),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    imageCaption: z.string().optional(),
    kicker: z.string().optional(),
    headline: z.string(),
    dek: z.string(),
    description: z.string(),
    facts: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
    playbook: z.object({ coverTitle: z.string(), title: z.string(), body: z.string(), href: z.string() }).optional(),
    next: z.object({ label: z.string(), href: z.string() }).optional(),
    ctaTitle: z.string().optional(),
    ctaLabel: z.string().optional(),
    ctaHref: z.string().optional(),
  }),
});

const library = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/library' }),
  schema: z.object({
    order: z.number().int().positive(),
    category: z.enum(['workflow-ai', 'riset']),
    meta: z.string(),
    title: z.string(),
    summary: z.string(),
    badge: z.string(),
    thumb: z.string(),
    thumbAlt: z.string(),
    // Tanpa href, item tampil di daftar tetapi belum bisa dibuka.
    href: z.string().optional(),
  }),
});

const explorations = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/explorations' }),
  schema: z.object({
    published: z.boolean(),
    title: z.string(),
    description: z.string(),
    dek: z.string(),
    type: z.string(),
    image: z.string(),
    imageAlt: z.string(),
    imageCaption: z.string(),
    sourceUrl: z.url().optional(),
    ctaTitle: z.string(),
    ctaBody: z.string(),
    ctaLabel: z.string(),
    ctaHref: z.string(),
  }),
});

export const collections = { work, library, explorations };
