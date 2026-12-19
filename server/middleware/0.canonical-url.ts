import type { H3Event } from 'h3';
import { OLD_PAGE_ALIASES } from '../utils/oldPageAliases';
import { DEFAULT_LOCALE, isSiteLocale, LOCALE_COOKIE, localizedPath, type SiteLocale, splitLocale } from '#shared/seo';

// One address per page (named 0.* to run before the other middleware). Every page lives at
// /<locale>/<path> without a trailing slash, the home of a locale at /<locale>/. Other forms get
// one 301 straight to that address:
//   /jobs/                           → /ru/jobs           (no locale: the default one; trailing slash)
//   /ru/pages/contacts/              → /ru/contacts       (old PHP site address)
//   /ru/pages/reliability/           → /ru/articles/reliability  (an article there)
//   /ru/user/login2/                 → /ru/login          (the login page of the old site)
//   /ru/user/login2/code/?email=…&code=…  → /ru/login?email=…&code=…  (its link in the email)
//   /ru/user/emails/…, /ru/user/logout/  → /ru/user/settings  (other pages of the old account)
//   /ru/user/emails/create/code/?email=…&code=…  → /ru/user/settings?addEmail=…&code=…
//                                      (the link in its email that adds an address)
//   /ru/contents/product/WB-MGE-v3/  → /ru/product/wb-mge-v3  (earlier address of this site;
//                                      product slugs are lower case in content/)
// The root / has no page of its own: it sends to the visitor's locale with a 302 — the cookie of
// the last locale they used, then the browser languages, then Russian (crawlers send none).

// Not pages: assets, APIs, Nuxt and Vite internals, anything with a file extension.
// '/_…' — Nuxt, images, content, sitemap sources and the SEO modules' own routes
const SKIP = /^\/(?:_|api|@|node_modules|\.well-known)|^\/(?:ru|en)\/ng\/|\.[a-z0-9]{2,5}$/i;

const OLD_PAY_PAGE = /^\/order\/(?:step4|pay-result-(?:oda|smart-systems))(?:\/([0-9a-f]{16,}))?$/i;

/**
 * The current address of a page by an address of the old PHP site or an earlier one of this site.
 * An old /pages/<slug> may also be an article or a solution (the PHP site served them there).
 */
const currentPagePath = async (event: H3Event, locale: SiteLocale, path: string) => {
  const oldPage = path.match(/^\/pages\/([^/]+)$/)?.[1];
  if (oldPage) {
    if (OLD_PAGE_ALIASES[oldPage]) return OLD_PAGE_ALIASES[oldPage];
    for (const section of ['articles', 'solutions'] as const) {
      const doc = await queryCollection(event, section).path(`/${locale}/${section}/${oldPage}`).select('path').first();
      if (doc) return `/${section}/${oldPage}`;
    }
  }
  return path
    .replace(/^\/user\/login2?(?:\/code)?$/, '/login')
    .replace(/^\/user\/(?:emails(?:\/.*)?|logout)$/, '/user/settings')
    .replace(/^\/news\/product\/([^/]+)$/, '/product/$1')
    .replace(OLD_PAY_PAGE, '/order/pay')
    .replace(/^\/(?:contents|pages)(?=\/|$)/, '')
    .replace(/^\/product\/([^/]+)$/, (all, slug: string) => `/product/${slug.toLowerCase()}`);
};

const currentQuery = (path: string, query: URLSearchParams) => {
  if (/^\/user\/emails\/create\/code$/.test(path)) {
    return `?${new URLSearchParams({ addEmail: query.get('email') ?? '', code: query.get('code') ?? '' })}`;
  }
  const hash = path.match(OLD_PAY_PAGE)?.[1];
  if (hash) {
    const withHash = new URLSearchParams(query);
    withHash.set('hash', hash);
    return `?${withHash}`;
  }
};

// Languages of visitors who read Russian more likely than English.
const RUSSIAN_READERS = new Set(['ru', 'uk', 'be', 'kk', 'ky', 'uz', 'tg', 'tk', 'hy', 'az']);

const browserLocale = (header: string | undefined): SiteLocale => {
  const languages = (header ?? '')
    .split(',')
    .map((part) => {
      const [tag = '', ...params] = part.trim().toLowerCase().split(';');
      const q = Number(params.find((p) => p.trim().startsWith('q='))?.split('=')[1] ?? 1);
      return { primary: tag.split('-')[0]!, q: Number.isNaN(q) ? 0 : q };
    })
    .filter((item) => item.primary && item.primary !== '*' && item.q > 0)
    .sort((a, b) => b.q - a.q);

  const site = languages.find((item) => isSiteLocale(item.primary));
  if (site) return site.primary as SiteLocale;
  if (!languages.length) return DEFAULT_LOCALE;
  return RUSSIAN_READERS.has(languages[0]!.primary) ? 'ru' : 'en';
};

export default defineEventHandler(async (event) => {
  if (event.method !== 'GET' && event.method !== 'HEAD') return;

  const url = getRequestURL(event);
  const original = url.pathname;
  if (SKIP.test(original)) return;

  if (original === '/' || /^\/+$/.test(original)) {
    const cookie = getCookie(event, LOCALE_COOKIE);
    const locale = isSiteLocale(cookie) ? cookie : browserLocale(getHeader(event, 'accept-language'));
    setResponseHeader(event, 'Vary', 'Accept-Language, Cookie');
    setResponseHeader(event, 'Cache-Control', 'private, no-cache');
    return sendRedirect(event, `${localizedPath(locale, '')}${url.search}`, 302);
  }

  const { locale, path } = splitLocale(decodeURI(original));
  const pageLocale = locale ?? DEFAULT_LOCALE;
  const target = localizedPath(pageLocale, await currentPagePath(event, pageLocale, path));

  // In development the static file server of Nitro answers an address that is also a folder of
  // content pictures (/ru/articles, /ru/solutions/<slug>) with a redirect to the address with a
  // slash, before this middleware: dropping the slash again would loop. Production serves files
  // only, so there the slash is dropped as everywhere.
  if (import.meta.dev && original === `${encodeURI(target)}/`) return;
  if (encodeURI(target) !== original) {
    return sendRedirect(event, `${encodeURI(target)}${currentQuery(path, url.searchParams) ?? url.search}`, 301);
  }
});
