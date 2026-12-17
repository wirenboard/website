import type { MaybeRefOrGetter } from 'vue';
import { absoluteUrl, DEFAULT_OG_IMAGE, truncateText } from '#shared/seo';

export interface PageSeo {
  /** The page title without the site name; app.vue adds " – Wiren Board". */
  title?: MaybeRefOrGetter<string | undefined>;
  /** Cut to 160 characters at a word boundary. */
  description?: MaybeRefOrGetter<string | undefined>;
  /** A path of the site or a full URL; the site picture when empty. */
  image?: MaybeRefOrGetter<string | undefined>;
  type?: MaybeRefOrGetter<'website' | 'article' | 'product' | undefined>;
  /** Keeps the page out of search results (@nuxtjs/robots); sitemap.xml leaves such pages out itself. */
  noindex?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Head tags of a page that the page itself knows: title, description, Open Graph, robots.
 * The tags every page has (canonical, hreflang, og:url, og:locale, site name, JSON-LD of the
 * organization) are set in app.vue.
 */
export const usePageSeo = (seo: PageSeo) => {
  const { siteUrl } = useRuntimeConfig().public;

  const title = () => toValue(seo.title) || undefined;
  const description = () => {
    const text = toValue(seo.description);
    return text ? truncateText(text) : undefined;
  };
  const image = () => absoluteUrl(siteUrl, toValue(seo.image) || DEFAULT_OG_IMAGE);

  useHead({ title });
  useSeoMeta({
    description,
    ogTitle: title,
    ogDescription: description,
    ogImage: image,
    // unhead's types know no og:type product (Open Graph products of Facebook and Pinterest)
    ogType: () => (toValue(seo.type) ?? 'website') as 'website',
    twitterCard: 'summary_large_image',
  });

  if (seo.noindex !== undefined) {
    const robots = useRobotsRule();
    watchEffect(() => {
      if (toValue(seo.noindex)) robots.value = false;
    });
  }
};
