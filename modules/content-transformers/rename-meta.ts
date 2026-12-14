import { defineTransformer } from '@nuxt/content';

// Catalog pages keep their meta description in the frontmatter field `meta`, which Nuxt Content 3
// reserves for its own column (frontmatter fields outside the collection schema): the value would
// be overwritten. Move it to `metaDescription` (content.config.ts) before the collection is built.
export default defineTransformer({
  name: 'rename-meta',
  extensions: ['.md'],
  transform(content) {
    if (typeof content.meta === 'string') {
      const { meta, ...rest } = content;
      return { ...rest, metaDescription: meta };
    }
    return content;
  },
});
