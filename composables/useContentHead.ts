import type { MaybeRef } from 'vue';

interface HeadSource {
  title?: string;
  description?: string;
  image?: string;
  head?: {
    title?: string;
    description?: string;
    image?: string;
    meta?: Record<string, any>[];
    link?: Record<string, any>[];
  };
}

/**
 * Page head from a content document: title, description, og:title, og:description, og:image and
 * the document's own `head`. Nuxt Content 3 dropped useContentHead; this is the part of the
 * Nuxt Content 2 composable the site relied on (it had no content.host, so no og:url / canonical).
 */
export const useContentHead = (source: MaybeRef<HeadSource | null | undefined>) => {
  useHead(() => {
    const data = unref(source);
    if (!data) {
      return {};
    }

    const meta = [...data.head?.meta || []];
    const link = [...data.head?.link || []];
    const title = data.head?.title || data.title;
    const description = data.head?.description || data.description;
    const image = data.head?.image || data.image;

    if (title && !meta.some((m) => m.property === 'og:title')) {
      meta.push({ property: 'og:title', content: title });
    }
    if (description && !meta.some((m) => m.name === 'description')) {
      meta.push({ name: 'description', content: description });
    }
    if (description && !meta.some((m) => m.property === 'og:description')) {
      meta.push({ property: 'og:description', content: description });
    }
    if (typeof image === 'string' && !meta.some((m) => m.property === 'og:image')) {
      meta.push({ property: 'og:image', content: image });
    }

    return { ...(title ? { title } : {}), meta, link };
  });
};
