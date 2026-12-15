import type { InjectionKey, MaybeRef, Ref } from 'vue';
import { contentImagePath, firstParagraph } from '#shared/seo';

interface HeadSource {
  path?: string;
  title?: string;
  description?: string;
  image?: string;
  cover?: string;
  date?: string;
  author?: string;
  body?: unknown;
  noindex?: boolean;
}

/** Title of the content page, for pictures without a caption of their own (Photo.vue alt). */
export const contentTitleKey: InjectionKey<Ref<string>> = Symbol('content-title');

/**
 * Head of a page made of one content document (`path` '/<locale>/<section>/…'):
 * - title — `title`;
 * - description — `description`, else the first paragraph of the text;
 * - og:image — `image`, else `cover`, else the site picture;
 * - og:type and JSON-LD Article for articles and solutions;
 * - noindex — frontmatter `noindex: true`.
 */
export const useContentHead = (source: MaybeRef<HeadSource | null | undefined>) => {
  const doc = computed(() => unref(source) ?? undefined);
  const parts = computed(() => (doc.value?.path ?? '').split('/').filter(Boolean));
  const locale = computed(() => parts.value[0] ?? '');
  const section = computed(() => parts.value[1] ?? '');
  const isArticle = computed(() => section.value === 'articles' || section.value === 'solutions');
  const image = computed(() => contentImagePath(locale.value, section.value, doc.value?.image || doc.value?.cover));

  provide(contentTitleKey, computed(() => doc.value?.title ?? ''));

  usePageSeo({
    title: () => doc.value?.title,
    description: () => doc.value?.description || firstParagraph(doc.value?.body),
    image,
    type: () => (isArticle.value ? 'article' : 'website'),
    noindex: () => doc.value?.noindex === true,
  });

  // JSON-LD Article; the publisher is the organization of app.vue
  if (isArticle.value) {
    useSchemaOrg([
      defineArticle({
        headline: () => doc.value?.title,
        datePublished: () => doc.value?.date,
        image: () => image.value || undefined,
        ...(doc.value?.author ? { author: { name: doc.value.author } } : {}),
      }),
    ]);
  }
};
