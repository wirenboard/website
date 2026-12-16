// SEO helpers shared by the app (head tags, hreflang) and the server (sitemap.xml sources, redirects).
import { CONTENT_SECTIONS, type ContentSection } from './content-sections';
import { isMinimarkTree, type MinimarkNode } from './minimark';

export const SITE_LOCALES = ['ru', 'en'] as const;
export type SiteLocale = typeof SITE_LOCALES[number];
export const DEFAULT_LOCALE: SiteLocale = 'ru';

/** Cookie with the locale the visitor used last; / sends them there (server/middleware). */
export const LOCALE_COOKIE = 'wb_locale';

export const isSiteLocale = (value: unknown): value is SiteLocale => SITE_LOCALES.includes(value as SiteLocale);

/** og:locale values */
export const OG_LOCALES: Record<SiteLocale, string> = { ru: 'ru_RU', en: 'en_US' };

/** Site picture for og:image when a page has none of its own (1200×630). */
export const DEFAULT_OG_IMAGE = '/img/og-image.png';

/** 'https://wirenboard.com' + '/ru/contacts' */
export const absoluteUrl = (siteUrl: string, path: string) =>
  /^https?:\/\//.test(path) ? path : `${siteUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;

/**
 * The address of a page: '/ru/contacts', and '/ru/' for the home of a locale. The homes keep
 * the slash: it is their address on the current site, and content/<locale>/ is also a folder of
 * pictures, which a static file server redirects to the address with a slash.
 */
export const localizedPath = (locale: string, path: string) => (path ? `/${locale}${path}` : `/${locale}/`);

/** A link to the home of a locale gets the slash: '/ru' → '/ru/', other paths are kept. */
export const withHomeSlash = (path: string) => path.replace(/^(\/(?:ru|en))(?=$|[?#])/, '$1/');

/** '/ru/contacts/' → { locale: 'ru', path: '/contacts' }; the path of a locale home is ''. */
export const splitLocale = (fullPath: string): { locale: SiteLocale | null; path: string } => {
  const clean = fullPath.replace(/\/+$/, '');
  const [, first = '', ...rest] = clean.split('/');
  return isSiteLocale(first)
    ? { locale: first, path: rest.length ? `/${rest.join('/')}` : '' }
    : { locale: null, path: clean };
};

/**
 * What a page of the site is made of, to tell in which locales it exists:
 * - `document` — one content document (the page exists where the document does);
 * - `section` — a list of a content section (exists where the section has documents);
 * - `everywhere` — a page made by code or the backend, in every locale;
 * - null — unknown: only the current locale is assumed.
 * `path` is a path inside the site without the locale: '/articles/x', '' for the home.
 */
export type PageSource =
  | { kind: 'document'; section: ContentSection; path: string }
  | { kind: 'section'; section: ContentSection }
  | { kind: 'everywhere' };

const LIST_SECTIONS: Record<string, ContentSection> = {
  '/articles': 'articles',
  '/solutions': 'solutions',
  '/video': 'video',
  '/video-education': 'video-education',
  '/partners': 'partners',
  '/integrators': 'integrators',
};

const EVERYWHERE = ['', '/catalog', '/catalog/list', '/catalog/pricelist', '/order', '/login', '/news'];

export const pageSource = (path: string): PageSource | null => {
  if (EVERYWHERE.includes(path) || path.startsWith('/user/')) return { kind: 'everywhere' };
  if (LIST_SECTIONS[path]) return { kind: 'section', section: LIST_SECTIONS[path] };
  if (path === '/jobs') return { kind: 'document', section: 'jobs', path: '/jobs' };

  let match = path.match(/^\/(articles|solutions)\/([^/]+)$/);
  if (match) return { kind: 'document', section: match[1] as ContentSection, path: `/${match[1]}/${match[2]}` };

  // the shop has every category in both languages
  if (/^\/catalog\/[^/]+$/.test(path)) return { kind: 'everywhere' };

  match = path.match(/^\/product\/([^/]+)$/);
  if (match) return { kind: 'document', section: 'catalog', path: `/catalog/${match[1]!.toLowerCase()}` };

  match = path.match(/^\/([^/]+)$/);
  if (match) return { kind: 'document', section: 'pages', path: `/pages/${match[1]}` };

  return null;
};

export const newsPath = (item: { id: number; alias: string }) => `/news/${item.alias}-${item.id}`;

export const newsIdOf = (slug: string) => {
  const match = slug.match(/-(\d+)$/) ?? slug.match(/^(\d+)$/);
  return match ? Number(match[1]) : null;
};

export const otherLocaleFallback = (path: string) => {
  const parent = path.replace(/\/[^/]+$/, '');
  return parent && pageSource(parent)?.kind === 'everywhere' ? parent : '';
};

/** The Nuxt Content collection of a section. */
export const sectionCollection = (section: ContentSection) => CONTENT_SECTIONS[section];

/** Pages of the `pages` section that have a route of their own and are not pages by themselves. */
const PAGES_WITH_OWN_ROUTE = new Set(['video-education']);

/**
 * The page of a content document, without the locale ('/articles/x'), or null when the
 * document is not a page by itself (a partial, an include, an article that only links elsewhere).
 * `docPath` is the document path without the locale: '/articles/x'.
 */
export const documentPagePath = (
  section: ContentSection,
  docPath: string,
  doc: { title?: string; url?: string | null },
): string | null => {
  const parts = docPath.split('/').filter(Boolean);
  if (parts.some((part) => part.startsWith('_'))) return null;
  // a page is /<section>/<slug>; deeper documents are parts of pages
  const slug = parts.length === 2 ? parts[1] : undefined;

  switch (section) {
    case 'pages':
      return slug && doc.title && !PAGES_WITH_OWN_ROUTE.has(slug) ? `/${slug}` : null;
    case 'articles':
    case 'solutions':
      return slug && !doc.url ? `/${section}/${slug}` : null;
    case 'catalog':
      return slug ? `/product/${slug}` : null;
    case 'jobs':
      return parts.length === 1 ? '/jobs' : null;
    default:
      return null;
  }
};

/** List pages and their sections, for the sitemap. */
export const listPages = () => Object.entries(LIST_SECTIONS).map(([path, section]) => ({ path, section }));

/** Pages that exist in every locale and are worth indexing; '' is the home. */
export const indexedEverywherePages = ['', '/catalog', '/catalog/list', '/catalog/pricelist', '/news'];

/** linked from the site menu, missing from the API's list of categories */
export const unlistedCatalogCategories = ['discontinued', 'wirenboard-pro'];

const collapseSpaces = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Cuts a text to `max` characters at a word boundary, with an ellipsis. */
export const truncateText = (text: string, max = 160) => {
  const clean = collapseSpaces(text);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:—–-]+$/, '')}…`;
};

const textOf = (node: MinimarkNode): string =>
  typeof node === 'string' ? node : (node.slice(2) as MinimarkNode[]).map(textOf).join('');

/** Text of the first non-empty paragraph of a document body, or ''. */
export const firstParagraph = (body: unknown): string => {
  if (!isMinimarkTree(body)) return '';
  let found = '';
  const visit = (nodes: MinimarkNode[]) => {
    for (const node of nodes) {
      if (found || !Array.isArray(node)) continue;
      if (node[0] === 'p') {
        const text = collapseSpaces(textOf(node));
        if (text.length > 30) found = text;
      } else {
        visit(node.slice(2) as MinimarkNode[]);
      }
    }
  };
  visit(body.value);
  return found;
};

/** og:image address of a document picture: covers are served from content/<locale>/<section>/. */
export const contentImagePath = (locale: string, section: string, image?: string) => {
  if (!image) return '';
  if (/^https?:\/\//.test(image) || image.startsWith('/_ipx/')) return image;
  // As JPEG 1200px wide: some networks do not show WebP previews. Documents give either a name
  // next to the document or a path already resolved to /<locale>/<section>/….
  return `/_ipx/f_jpeg&w_1200${image.startsWith('/') ? image : `/${locale}/${section}/${image}`}`;
};
