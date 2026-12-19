import { appendResponseHeader } from 'h3';
import { isSiteLocale } from '#shared/seo';
import type { Basket, UserOrderInfo, UserOrderRepeated } from '#shared/types';

const allowedPath = new RegExp(`^(?:${[
  String.raw`auth/(?:me|csrf|code|code/verify|logout)`,
  String.raw`profile(?:/emails(?:/(?:verify|\d+))?)?`,
  String.raw`basket(?:/(?:items(?:/[\w-]+)?|promocode|validate|export))?`,
  String.raw`catalog/products/\d+/configure`,
  String.raw`checkout/(?:prefill|delivery|payments|cdek)`,
  String.raw`orders(?:/[\w-]+(?:/(?:payment(?:/qr\.png)?|pay|repeat|cancel|upd))?)?`,
  String.raw`news(?:/\d+(?:/view)?)?`,
].join('|')})$`);

const FORWARDED_REQUEST_HEADERS = ['cookie', 'content-type', 'x-csrftoken'];
const FORWARDED_RESPONSE_HEADERS = ['content-type', 'content-disposition', 'cache-control', 'retry-after'];

// Django checks Origin against its own host, which is the gateway's behind this proxy, and refuses
// every POST of the site. So the check is made here, against the site's host, and Origin goes no
// further; the CSRF token is still checked by Django.
const assertSameOrigin = (event: Parameters<typeof getRequestHost>[0]) => {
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

export default defineEventHandler(async (event) => {
  const [pathname, search] = event.path.split('?');
  const path = pathname!.replace(/^\/api\//, '').replace(/\/$/, '');
  if (!allowedPath.test(path)) throw createError({ statusCode: 404, statusMessage: 'Not Found' });
  assertSameOrigin(event);

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = getRequestHeader(event, name);
    if (value) headers.set(name, value);
  }
  // the gateway would log in whoever is logged in to the PHP site; here one logs in only by a code
  const cookie = headers.get('cookie')?.split(/;\s*/).filter((pair) => !pair.startsWith('PHPSESSID=')).join('; ');
  if (cookie) headers.set('cookie', cookie);
  else headers.delete('cookie');
  const ip = getRequestIP(event, { xForwardedFor: true });
  if (ip) headers.set('x-forwarded-for', ip);

  const target = `${useRuntimeConfig(event).apiGateway}/api_v2/${path}${search ? `?${search}` : ''}`;
  const body = event.method === 'GET' || event.method === 'HEAD' ? undefined : await readRawBody(event, false);
  const response = await fetch(target, {
    method: event.method,
    headers,
    body: body && new Uint8Array(body),
    redirect: 'manual',
  }).catch((error: Error) => {
    console.error(`[account] ${path}:`, error.message);
    throw createError({ statusCode: 502, statusMessage: 'Bad Gateway' });
  });

  setResponseStatus(event, response.status);
  for (const cookie of response.headers.getSetCookie()) appendResponseHeader(event, 'set-cookie', cookie);
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = response.headers.get(name);
    if (value) setResponseHeader(event, name, value);
  }
  if (response.status === 204) return null;
  const isJson = response.headers.get('content-type')?.includes('json');
  if (response.ok && isJson) {
    const { locale: asked } = getQuery(event);
    const locale = isSiteLocale(asked) ? asked : 'ru';
    if (/^basket(?:\/(?:items|promocode).*)?$/.test(path)) {
      return withBasketCovers(event, locale, await response.json() as Basket);
    }
    if (/^orders\/\d+\/repeat$/.test(path)) {
      const repeated = await response.json() as UserOrderRepeated;
      return { ...repeated, basket: await withBasketCovers(event, locale, repeated.basket) };
    }
    if (/^orders\/[\w-]+$/.test(path)) return withOrderCovers(event, locale, await response.json() as UserOrderInfo);
  }
  return Buffer.from(await response.arrayBuffer());
});
