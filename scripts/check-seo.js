// Checks what search engines see on a running site: `pnpm check:seo [baseUrl]`
// (http://localhost:3000 by default; run `pnpm dev` or `pnpm preview` first).
// - every page of sitemap.xml answers 200 with a title, a description, one h1, a canonical link to
//   itself, no noindex, and hreflang links that the other versions return;
// - service pages carry noindex, unknown pages answer 404, old site addresses redirect with 301.
// Addresses are compared by path: sitemap.xml of a dev server is built on its own host, the pages
// link to the production address. `?mockProductionEnv` makes a dev server answer as production
// (@nuxtjs/robots closes everything from indexing outside production); production ignores it.

const baseUrl = (process.argv[2] || 'http://localhost:3000').replace(/\/+$/, '');
const CONCURRENCY = 8;

const errors = [];
const fail = (url, message) => errors.push(`${url}\n  - ${message}`);

const localPath = (url) => new URL(url, baseUrl).pathname;
// A dev server drops connections now and then (rebuilds, load): a request is tried three times.
const get = async (path) => {
  const url = `${baseUrl}${path}${path.includes('?') ? '&' : '?'}mockProductionEnv`;
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(url, { redirect: 'manual', headers: { accept: 'text/html' } });
    } catch (error) {
      if (attempt === 3) return { status: `нет ответа (${error.cause?.code ?? error.message})`, headers: new Headers(), text: async () => '' };
      await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
    }
  }
};
const withoutQuery = (location) => location?.replace(/[?&]mockProductionEnv$/, '');

const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];
const tags = (html, pattern) => html.match(pattern) ?? [];

const pageHead = (html) => {
  const head = html.slice(0, html.indexOf('</head>'));
  return {
    title: head.match(/<title>([^<]*)<\/title>/)?.[1] ?? '',
    description: attr(tags(head, /<meta[^>]+name="description"[^>]*>/)[0] ?? '', 'content') ?? '',
    robots: attr(tags(head, /<meta[^>]+name="robots"[^>]*>/)[0] ?? '', 'content') ?? '',
    canonical: attr(tags(head, /<link[^>]+rel="canonical"[^>]*>/)[0] ?? '', 'href') ?? '',
    // language versions only: rel="alternate" also marks the RSS feed of the news
    alternates: tags(head, /<link[^>]+rel="alternate"[^>]*>/g)
      .map((tag) => ({ hreflang: attr(tag, 'hreflang'), href: attr(tag, 'href') }))
      .filter((alt) => alt.hreflang),
    h1: tags(html, /<h1[\s>]/g).length,
  };
};

const pool = async (items, worker) => {
  let next = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < items.length) await worker(items[next++]);
  }));
};

const sitemap = await (await get('/sitemap.xml')).text();
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => localPath(match[1].replace(/&amp;/g, '&')));
const inSitemap = new Set(urls);
const alternatesOf = new Map();

await pool(urls, async (url) => {
  const response = await get(url);
  if (response.status !== 200) return fail(url, `ответ ${response.status}`);
  const head = pageHead(await response.text());
  if (!head.title) fail(url, 'нет title');
  if (!head.description) fail(url, 'нет meta description');
  if (head.h1 !== 1) fail(url, `h1 на странице: ${head.h1}`);
  if (!head.canonical || localPath(head.canonical) !== url) fail(url, `canonical ведёт на ${head.canonical || '(нет)'}`);
  if (/noindex/.test(head.robots)) fail(url, 'страница из sitemap закрыта noindex');
  alternatesOf.set(url, head.alternates.map((alt) => ({ ...alt, href: localPath(alt.href) })));
});

// hreflang must be mutual: the version a page points to points back.
for (const [url, alternates] of alternatesOf) {
  for (const { hreflang, href } of alternates) {
    if (hreflang === 'x-default' || href === url) continue;
    if (!inSitemap.has(href)) fail(url, `hreflang ${hreflang} → ${href}: нет в sitemap.xml`);
    else if (!alternatesOf.get(href)?.some((alt) => alt.href === url)) fail(url, `hreflang ${hreflang} → ${href}: нет обратной ссылки`);
  }
}

for (const path of ['/ru/order', '/en/order', '/ru/user/orders']) {
  const response = await get(path);
  if (response.status === 200 && !/noindex/.test(pageHead(await response.text()).robots)) fail(path, 'служебная страница без noindex');
}

for (const path of [
  '/ru/no-such-page', '/ru/solutions/no-such-page', '/ru/product/no-such-product',
  '/ru/news/no-such-news-999999999', '/ru/news?page=abc', '/ru/news?page=999999',
]) {
  const response = await get(path);
  if (response.status !== 404) fail(path, `ответ ${response.status} вместо 404`);
}

const redirects = {
  '/articles': '/ru/articles',
  '/ru/articles/': '/ru/articles',
  '/ru': '/ru/',
  // the old PHP site
  '/ru/pages/contacts/': '/ru/contacts',
  '/en/pages/articles/': '/en/articles',
  '/ru/product/WB-MGE-v3/': '/ru/product/wb-mge-v3',
  '/ru/user/login2/': '/ru/login',
  '/en/user/login2': '/en/login',
  '/ru/pages/leak-system/': '/ru/articles/leakage_protection',
  '/ru/news/product/WB-MAP12H/': '/ru/product/wb-map12h',
  // the earlier addresses of this site
  '/ru/contents/articles/': '/ru/articles',
  '/ru/contents/product/WB-MGE-v3/': '/ru/product/wb-mge-v3',
  '/en/contents/solutions/almaty_egrid': '/en/solutions/almaty_egrid',
};
for (const [from, to] of Object.entries(redirects)) {
  const response = await get(from);
  const location = withoutQuery(response.headers.get('location'));
  if (response.status !== 301 || location !== to) fail(from, `ответ ${response.status} → ${location}, ожидался 301 → ${to}`);
}

const newsItem = urls.find((url) => /^\/ru\/news\/.+-\d+$/.test(url));
if (!newsItem) {
  fail('/sitemap.xml', 'нет ни одной новости (магазин не ответил?)');
} else {
  const oldAlias = newsItem.replace(/\/[^/]*-(\d+)$/, '/old-alias-$1');
  for (const from of [`${newsItem}/`, oldAlias]) {
    const response = await get(from);
    const location = withoutQuery(response.headers.get('location'));
    if (response.status !== 301 || localPath(location ?? '') !== newsItem) fail(from, `ответ ${response.status} → ${location}, ожидался 301 → ${newsItem}`);
  }
}

const secondPage = await get('/ru/news?page=2');
if (secondPage.status !== 200) {
  fail('/ru/news?page=2', `ответ ${secondPage.status}`);
} else {
  const head = pageHead(await secondPage.text());
  const canonical = head.canonical ? new URL(head.canonical) : null;
  if (canonical?.pathname !== '/ru/news' || canonical.search !== '?page=2') fail('/ru/news?page=2', `canonical ведёт на ${head.canonical || '(нет)'}`);
  if (head.alternates.length) fail('/ru/news?page=2', 'hreflang на странице списка: у языков разные страницы');
}

for (const locale of ['ru', 'en']) {
  const path = `/${locale}/news/rss.xml`;
  const response = await get(path);
  const xml = await response.text();
  if (response.status !== 200) { fail(path, `ответ ${response.status}`); continue; }
  if (!/application\/rss\+xml/.test(response.headers.get('content-type') ?? '')) fail(path, `content-type ${response.headers.get('content-type')}`);
  const links = [...xml.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map((match) => localPath(match[1]));
  if (!links.length) fail(path, 'в ленте нет новостей');
  for (const link of links.filter((url) => !inSitemap.has(url))) fail(path, `${link}: нет в sitemap.xml`);
}

console.log(`Проверено страниц из sitemap.xml: ${urls.length}`);
if (errors.length) {
  console.error(`\n❌  Ошибки (${errors.length}):`);
  for (const error of errors) console.error(error);
  process.exit(1);
}
console.log('✅  Все проверки пройдены!');
