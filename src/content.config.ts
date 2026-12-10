import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    rubric: z.enum(['ai', 'exchange', 'solutions', 'news', 'tips', 'instructions', 'pain']),
    tags: z.array(z.string()).default([]),
    cover: z.string().default('/images/covers/default.svg'),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    // «Вердикт хардкорщика» — фирменный блок в конце статьи
    verdict: z.object({
      worked: z.string(),
      broke: z.string(),
      learned: z.string(),
      joke: z.string(),
    }).optional(),
  }),
});



export const collections = { blog };