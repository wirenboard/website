import { defineCollection, defineContentConfig, z } from '@nuxt/content';
import { CONTENT_SECTIONS } from './shared/content-sections';

// Frontmatter fields outside the schema are kept as parsed from YAML in the JSON column `meta`;
// app/composables/localizedData.ts lifts them to the top of the document, where Nuxt Content 2 had
// them. Only fields used in where() or order() need a column. The frontmatter `meta` field (a
// product's meta description) would collide with that column:
// modules/content-transformers/rename-meta.ts renames it to `metaDescription`.
const schema = z.object({
  // articles and solutions that only link to an external page
  url: z.string().optional(),
});

// One collection per section of content/<locale>/<section>/, both locales in it. Document paths
// keep the locale (/ru/catalog/wb7); app/composables/localizedData.ts adds and strips it. Separate
// collections keep the database a client downloads for an in-browser query small.
const sectionCollections = Object.fromEntries(
  Object.entries(CONTENT_SECTIONS).map(([section, collection]) => [
    collection,
    defineCollection({
      type: 'page',
      source: ['ru', 'en'].map((locale) => ({ include: `${locale}/${section}/**/*.md` })),
      schema,
    }),
  ]),
);

const homeSlides = defineCollection({
  type: 'page',
  source: ['ru', 'en'].map((locale) => ({ include: `${locale}/home/slides/*.md` })),
  schema: z.object({
    kind: z.string(),
    link: z.string(),
    image: z.string(),
  }),
});

export default defineContentConfig({
  collections: {
    ...sectionCollections,
    homeSlides,
  },
});
