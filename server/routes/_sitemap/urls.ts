// explicit: the auto-import type of the app's queryCollection (no event) shadows the server one
import { queryCollection } from '@nuxt/content/nitro';
import type { H3Event } from 'h3';
import type { ContentSection } from '#shared/content-sections';
import {
  DEFAULT_LOCALE,
  documentPagePath,
  indexedEverywherePages,
  listPages,
  localizedPath,
  newsPath,
  sectionCollection,
  unlistedCatalogCategories,
  SITE_LOCALES,
  type SiteLocale,
  splitLocale,
} from '#shared/seo';
import type { CatalogCategory, NewsListResponse } from '#shared/types';
import type { SitemapUrlInput } from '#sitemap/types';

// Pages of sitemap.xml (@nuxtjs/sitemap, the source in nuxt.config.ts), built from content/ by the
// same rules as the routes (shared/seo.ts): a new document shows up here by itself. Pages with
// `noindex: true` in their frontmatter, partials, includes, articles that only link elsewhere,
// the order and account pages are left out. hreflang links join only
// the versions that exist, as on the pages themselves (app.vue).

const DOCUMENT_SECTIONS: ContentSection[] = ['pages', 'articles', 'solutions', 'catalog', 'jobs'];

// Without the shop the sitemap goes without news rather than failing.
const fetchNews = async (event: H3Event, locale: SiteLocale) => {
  const items: NewsListResponse['items'] = [];
  try {
    for (let page = 1, pageCount = 1; page <= pageCount; page++) {
      const data = await fetchNewsPage(event, locale, page, 100);
      items.push(...data.items);
      pageCount = data.pagination.pageCount;
    }
  } catch (error) {
    console.error(`[sitemap] news of ${locale} are not available:`, error);
  }
  return items;
};

const fetchCatalogCategories = async (event: H3Event, locale: SiteLocale) => {
  try {
    const categories = await fetchCatalogApi<CatalogCategory[]>(event, locale, '/categories');
    return categories.map((category) => category.slug);
  } catch (error) {
    console.error(`[sitemap] catalog categories of ${locale} are not available:`, error);
    return [];
  }
};

const lastmodOf = (date: unknown) => {
  if (!date) return undefined;
  const parsed = new Date(String(date));
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString().slice(0, 10);
};

export default defineSitemapEventHandler(async (event) => {
  const pages = new Map<string, Map<SiteLocale, string | undefined>>();
  const add = (path: string, locale: SiteLocale, lastmod?: string) => {
    if (!pages.has(path)) pages.set(path, new Map());
    pages.get(path)!.set(locale, lastmod);
  };

  // Documents that are pages by themselves.
  for (const section of DOCUMENT_SECTIONS) {
    const rows = await queryCollection(event, sectionCollection(section)).select('path', 'title', 'url', 'meta').all();
    for (const row of rows as { path: string; title?: string; url?: string | null; meta?: Record<string, unknown> }[]) {
      const { locale, path } = splitLocale(row.path);
      if (!locale || row.meta?.noindex === true) continue;
      const pagePath = documentPagePath(section, path, { title: row.title, url: row.url });
      if (pagePath) add(pagePath, locale, lastmodOf(row.meta?.date));
    }
  }

  // Lists of a section, in the locales where the section has documents.
  for (const { path, section } of listPages()) {
    const rows = await queryCollection(event, sectionCollection(section)).select('path').all();
    for (const locale of SITE_LOCALES) {
      if (rows.some((row: { path: string }) => row.path.startsWith(`/${locale}/${section}/`))) add(path, locale);
    }
  }

  for (const path of indexedEverywherePages) {
    for (const locale of SITE_LOCALES) add(path, locale);
  }

  for (const locale of SITE_LOCALES) {
    for (const slug of new Set([...await fetchCatalogCategories(event, locale), ...unlistedCatalogCategories])) {
      add(`/catalog/${slug}`, locale);
    }
    for (const item of await fetchNews(event, locale)) {
      add(newsPath(item), locale, new Date(item.updated * 1000).toISOString().slice(0, 10));
    }
  }

  return [...pages.entries()].flatMap(([path, locales]) => {
    // x-default is the Russian version, as in the pages' own links; for the home it is the root,
    // which picks the language
    const alternatives = locales.size > 1
      ? [
          ...[...locales.keys()].map((code) => ({ hreflang: code, href: localizedPath(code, path) })),
          { hreflang: 'x-default', href: path ? localizedPath(DEFAULT_LOCALE, path) : '/' },
        ]
      : undefined;
    return [...locales.entries()].map(([locale, lastmod]): SitemapUrlInput => ({
      loc: localizedPath(locale, path),
      ...(lastmod ? { lastmod } : {}),
      ...(alternatives ? { alternatives } : {}),
    }));
  });
});
