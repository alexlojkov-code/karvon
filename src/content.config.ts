import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { FACT_IDS } from './data/facts';

export const SCENE_IDS = [
  'prologue',
  'road',
  'marakanda',
  'goods',
  'paper',
  'timur',
  'ulugbek',
  'registan',
  'epilogue',
] as const;

const chapters = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/chapters' }),
  schema: z.object({
    scene: z.enum(SCENE_IDS),
    lang: z.enum(['ru', 'en', 'uz']),
    order: z.number().int().min(0).max(8),
    title: z.string(),
    /** Короткое имя главы для навигации */
    short: z.string(),
    kicker: z.string().optional(),
    /** Сборка падает, если факт не существует в реестре */
    facts: z.array(z.enum(FACT_IDS)).default([]),
    /** Текстовые панели сцены (Дорога — три панели, Бумага — две версии) */
    panels: z.array(z.string()).default([]),
    /** Карточки «Что везли» */
    items: z.array(z.object({ key: z.string(), title: z.string(), text: z.string() })).default([]),
    /** Текстовая альтернатива иллюстрации для скринридеров */
    alt: z.string().optional(),
    /** Подписи и короткие строки, специфичные для сцены */
    labels: z.record(z.string(), z.string()).default({}),
  }),
});

export const collections = { chapters };
