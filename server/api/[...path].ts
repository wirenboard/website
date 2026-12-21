import type { H3Event } from 'h3';
import { isSiteLocale, type SiteLocale } from '#shared/seo';
import type {
  Basket,
  CatalogCategoryWithProducts,
  CatalogProduct,
  CatalogProductDetail,
  CatalogResponse,
  UserOrderInfo,
  UserOrderRepeated,
} from '#shared/types';

// The API gateway (api_v2) behind /api/…: the browser never calls it directly. Only these paths go
// through; anything else (other endpoints of the gateway, the admin) is 404.
const allowedPath = new RegExp(`^(?:${[
  String.raw`auth/(?:me|csrf|code|code/verify|logout)`,
  String.raw`profile(?:/emails(?:/(?:verify|\d+))?)?`,
  String.raw`catalog(?:/(?:search|pricelist(?:\.xlsx)?|categories(?:/[^/]+)?))?`,
  String.raw`catalog/products/(?:by-sku/[^/]+|[^/]+|\d+/configure)`,
  String.raw`basket(?:/(?:items(?:/[\w-]+)?|promocode|validate|export))?`,
  String.raw`checkout/(?:prefill|delivery|payments|cdek)`,
  String.raw`orders(?:/[\w-]+(?:/(?:payment(?:/qr\.png)?|pay|repeat|cancel|upd))?)?`,
  String.raw`news(?:/\d+(?:/view)?)?`,
].join('|')})$`);

const FORWARDED_REQUEST_HEADERS = ['cookie', 'content-type', 'x-csrftoken'];
const FORWARDED_RESPONSE_HEADERS = ['content-type', 'content-disposition', 'cache-control', 'retry-after'];

// "products/%2e%2e" passes the pattern above, and the URL of the gateway would resolve it upwards.
const hasUnsafeSegment = (path: string) => path.split('/').some((segment) => {
  try {
    const decoded = decodeURIComponent(segment);
    return decoded === '.' || decoded === '..' || /[/\\]/.test(decoded);
  } catch {
    return true;
  }
});

// Django checks Origin against its own host, which is the gateway's behind this proxy, and refuses
// every POST of the site. So the check is made here, against the site's host, and Origin goes no
// further; the CSRF token is still checked by Django.
const assertSameOrigin = (event: H3Event) => {
  const origin = getRequestHeader(event, 'origin');
  if (!origin) return;
  let host = '';
  try {
    host = new URL(origin).host;
  } catch { /* not a URL: refused below */ }
  if (host !== getRequestHost(event, { xForwardedHost: true })) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' });
  }
};

// The covers and descriptions of the content product pages replace the shop's.
const withContent = async (event: H3Event, locale: SiteLocale, path: string, data: unknown) => {
  if (path === 'catalog') {
    const { categories } = data as CatalogResponse;
    return {
      categories: await Promise.all(categories.map(async (category) => ({
        ...category,
        products: await withCatalogContent(event, locale, category.products),
      }))),
    } satisfies CatalogResponse;
  }
  if (path === 'catalog/search') return withCatalogContent(event, locale, data as CatalogProduct[]);
  if (/^catalog\/categories\/[^/]+$/.test(path)) {
    const category = data as CatalogCategoryWithProducts;
    return { ...category, products: await withCatalogContent(event, locale, category.products) };
  }
  if (/^catalog\/products\/(?:by-sku\/)?[^/]+$/.test(path)) {
    return withProductCovers(event, locale, data as CatalogProductDetail);
  }
  if (/^basket(?:\/(?:items|promocode).*)?$/.test(path)) return withBasketCovers(event, locale, data as Basket);
  if (/^orders\/\d+\/repeat$/.test(path)) {
    const repeated = data as UserOrderRepeated;
    return { ...repeated, basket: await withBasketCovers(event, locale, repeated.basket) };
  }
  if (/^orders\/[\w-]+$/.test(path)) return withOrderCovers(event, locale, data as UserOrderInfo);
  if (/^news\/\d+$/.test(path)) {
    const news = data as { content?: string };
    return typeof news.content === 'string' ? { ...news, content: accessibleHtml(news.content, locale) } : news;
  }
  return data;
};

// The pictures of the shop are signed addresses of its glide (/storage/cache/<path>?…&s=…), made by
// the gateway for its own shop. A local shop has none of the files: with NUXT_SHOP_IMAGES_URL they
// lead to the originals of another one (/storage/source/<path>), which need no signature.
const SHOP_PICTURE = /https?:\/\/[^/"\s]+\/storage\/cache\/([^?"\s]+)\?[^"\s,]*/g;
const withShopImages = (event: H3Event, data: unknown) => {
  const base = useRuntimeConfig(event).shopImagesUrl.replace(/\/$/, '');
  if (!base || data === null || typeof data !== 'object') return data;
  return JSON.parse(JSON.stringify(data).replace(SHOP_PICTURE, `${base}/$1`)) as unknown;
};

export default defineEventHandler(async (event) => {
  const [pathname, search] = event.path.split('?');
  const path = pathname!.replace(/^\/api\//, '').replace(/\/$/, '');
  if (!allowedPath.test(path) || hasUnsafeSegment(path)) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' });
  }
  assertSameOrigin(event);
  // the gateway searches any text, and a letter or two would match most of the catalog
  if (path === 'catalog/search' && String(getQuery(event).q ?? '').trim().length < 3) return [];
  // Without a session there is no user: pages of the route cache ask for one on every visit
  // (app/plugins/session.ts), and the 401 of the gateway would be an error in the console.
  const hasSession = /(?:^|;\s*)sessionid=/.test(getRequestHeader(event, 'cookie') ?? '');
  if (path === 'auth/me' && event.method === 'GET' && !hasSession) {
    return null;
  }

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = getRequestHeader(event, name);
    if (value) headers.set(name, value);
  }
  const ip = getRequestIP(event, { xForwardedFor: true });
  if (ip) headers.set('x-forwarded-for', ip);

  const target = `${useRuntimeConfig(event).apiUrl}/api_v2/${path}${search ? `?${search}` : ''}`;
  const body = event.method === 'GET' || event.method === 'HEAD' ? undefined : await readRawBody(event, false);
  const response = await fetch(target, {
    method: event.method,
    headers,
    body: body && new Uint8Array(body),
    redirect: 'manual',
  }).catch((error: Error) => {
    console.error(`[api] ${path}:`, error.message);
    throw createError({ statusCode: 502, statusMessage: 'Bad Gateway' });
  });

  setResponseStatus(event, response.status);
  for (const cookie of response.headers.getSetCookie()) appendResponseHeader(event, 'set-cookie', cookie);
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = response.headers.get(name);
    if (value) setResponseHeader(event, name, value);
  }
  if (response.status === 204) return null;
  if (response.ok && response.headers.get('content-type')?.includes('json')) {
    const { locale: asked } = getQuery(event);
    const locale = isSiteLocale(asked) ? asked : 'ru';
    return withShopImages(event, await withContent(event, locale, path, await response.json()));
  }
  return Buffer.from(await response.arrayBuffer());
});
