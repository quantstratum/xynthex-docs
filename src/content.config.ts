import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

export const collections = {
	docs: defineCollection({
		loader: docsLoader(),
		schema: docsSchema({
			extend: z.object({
				/** Overline above the title; the sidebar group label is used when absent. */
				eyebrow: z.string().optional(),
				/** Home hero extras: the badge row, the figures under the actions and the code panel. */
				home: z
					.object({
						badge: z.string(),
						protocols: z.string(),
						stats: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
						code: z.object({ title: z.string(), lang: z.string(), code: z.string() }).optional(),
					})
					.optional(),
			}),
		}),
	}),
	i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
