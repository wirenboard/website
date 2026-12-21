import { CONTENT_SECTIONS, type ContentSection } from '#shared/content-sections';

/**
 * A document of a section collection (content.config.ts). `path` keeps the locale: /ru/catalog/wb7.
 * Frontmatter fields are typed loosely, as they were with Nuxt Content 2.
 */
export type ContentDocument = { id: string; path: string; title: string; body: any } & Record<string, any>;

/**
 * A row of a collection with its frontmatter fields (stored in `meta`, see content.config.ts)
 * moved to the top level, as Nuxt Content 2 returned them.
 */
export const withFrontmatter = <T extends { meta?: unknown }>(doc: T): ContentDocument => {
  const { meta, ...rest } = doc;
  return { ...(meta as Record<string, any>), ...rest } as unknown as ContentDocument;
};

const naturalOrder = new Intl.Collator(undefined, { numeric: true });

/**
 * Documents in the order Nuxt Content 2 listed them: by file path, numbers compared as numbers
 * (video_2 before video_10). Nuxt Content 3 orders by stem as plain text.
 */
export const sortByStem = <T extends { stem?: string; path: string }>(docs: T[]) =>
  docs.sort((a, b) => naturalOrder.compare(a.stem ?? a.path, b.stem ?? b.path));

/** Collection that holds a path inside a locale: '/catalog/wb7' -> 'catalog'. */
export const contentCollection = (path: string) => {
  const section = path.replace(/^\/+/, '').split('/')[0] as ContentSection;
  const collection = CONTENT_SECTIONS[section];
  if (!collection) {
    throw new Error(`No content collection for path "${path}"`);
  }
  return collection;
};

/** '/catalog/wb7' in locale 'ru' -> '/ru/catalog/wb7'. */
export const localizedContentPath = (locale: string, path: string) =>
  `/${locale}/${path.replace(/^\/+/, '')}`.replace(/\/+$/, '');

/** A document whose path has a part starting with '_' (jobs/_includes/…) is a partial, not a page. */
export const isPartialContent = (doc: { path: string }) => doc.path.split('/').some((part) => part.startsWith('_'));

/**
 * One document by its path inside the current locale ('/catalog/wb7', 'jobs'), as
 * queryContent(path).where({ _locale }).findOne() did with Nuxt Content 2, except that the path
 * must match exactly. `withoutUrl` skips documents that only link to an external page
 * (articles and solutions with `url`).
 */
export const useLocalizedData = (path: string, options: { withoutUrl?: boolean } = {}) => {
  const { locale } = useI18n();
  const fullPath = localizedContentPath(locale.value, path);

  return useAsyncData<ContentDocument | null>(`content:${fullPath}`, async () => {
    let query = queryCollection(contentCollection(path)).path(fullPath);
    if (options.withoutUrl) {
      query = query.where('url', 'IS NULL');
    }
    const doc = await query.first();
    return doc ? withFrontmatter(doc) : null;
  });
};

/**
 * All documents of a section in a locale; partials are left out unless `partials` is set. With
 * `withoutBody` only the address, title and frontmatter come: enough for a list of cards, and the
 * page does not carry the texts of all the documents in its HTML and payload.
 */
export const queryLocalizedSection = async (
  section: ContentSection,
  locale: string,
  options: { partials?: boolean; withoutBody?: boolean } = {},
) => {
  let query = queryCollection(CONTENT_SECTIONS[section])
    .where('path', 'LIKE', `${localizedContentPath(locale, section)}/%`);
  if (options.withoutBody) query = query.select('path', 'stem', 'title', 'url', 'meta') as typeof query;
  const docs = await query
    .all()
    .then((rows) => sortByStem(rows.map(withFrontmatter)));

  return options.partials ? docs : docs.filter((doc) => !isPartialContent(doc));
};

/**
 * Only what a card of a list (app/components/Article.vue) and the filters of the list need: the
 * frontmatter of an article also carries its SEO fields, related materials and so on, which made
 * the payload of /articles 80 KB.
 */
export const toArticleCards = (docs: ContentDocument[]) => docs.map((doc) => ({
  // a material on another site has no page here
  path: doc.url ? undefined : doc.path,
  title: doc.title,
  cover: doc.cover as string,
  url: doc.url as string | undefined,
  date: doc.date as string,
  category: doc.category as string | undefined,
}));
