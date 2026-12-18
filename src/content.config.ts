import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      pubDate: z.coerce.date(),
      heroImage: z.union([image(), z.literal('')]).optional(),
      heroImageCredit: z
        .object({
          author: z.string(),
          authorUrl: z.string().url(),
          source: z.string(),
          sourceUrl: z.string().url(),
        })
        .optional(),
      author: z
        .object({
          name: z.string(),
          title: z.string().optional(),
          avatar: z.string().optional(),
        })
        .optional(),
      tags: z.array(z.string()).optional(),
      showOnHome: z.boolean().optional(),
      lang: z.enum(['en', 'zh']).default('zh'), // 语言标识，默认中文
    }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      order: z.number(),
      heroImage: image().optional(),
      stack: z.array(z.string()),
      github: z.string().optional(),
      demo: z.string().optional(),
      status: z.enum(['building', 'shipped']).optional(),
      // v3 cover colour (DESIGN.md §2.3): one object, one colour, declared in content.
      cover: z.enum(['vermilion', 'ochre', 'gamboge', 'indigo', 'dai']).optional(),
    }),
});

const localizedText = z.object({
  en: z.string(),
  zh: z.string(),
});

const photoExifSchema = z.object({
  brand: z.string().optional(),
  model: z.string().optional(),
  lens: z.string().optional(),
  focalLength: z.string().optional(),
  aperture: z.string().optional(),
  shutterSpeed: z.string().optional(),
  iso: z.number().int().positive().optional(),
});

const photography = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/photography' }),
  schema: ({ image }) =>
    z.object({
      issue: z.number().int().positive(),
      title: localizedText,
      theme: localizedText.optional(),
      note: localizedText.optional(),
      location: localizedText.optional(),
      dateRange: z.object({
        start: z.coerce.date(),
        end: z.coerce.date().optional(),
      }),
      cover: z.object({
        preset: z
          .enum([
            'mist',
            'morning',
            'dusk',
            'sea',
            'moss',
            'rain',
            'coast',
            'silver',
            'sunset',
            'snow',
          ])
          .optional(),
        gradient: z.array(z.string()).min(2).max(5).optional(),
        ink: z.enum(['light', 'dark']).optional(),
      }),
      order: z.number().optional(),
      photos: z
        .array(
          z.object({
            image: z.union([image(), z.string().url()]),
            width: z.number().int().positive().optional(),
            height: z.number().int().positive().optional(),
            title: localizedText.optional(),
            caption: localizedText.optional(),
            location: localizedText.optional(),
            shotDate: z.coerce.date().optional(),
            spread: z.enum(['auto', 'hero', 'panoramic', 'bleed', 'inset']).optional(),
            exif: photoExifSchema.optional(),
          }),
        )
        .default([]),
    }),
});

export const collections = {
  blog,
  projects,
  photography,
};
