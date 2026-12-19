import type { H3Event } from 'h3';
import type { FetchError } from 'ofetch';
import { isSiteLocale, type SiteLocale } from '#shared/seo';
import type { Basket, CatalogPicture, CatalogProduct, UserOrderInfo } from '#shared/types';

export const apiQueryLocale = (event: H3Event): SiteLocale => {
  const { locale } = getQuery(event);
  if (!isSiteLocale(locale)) throw createError({ statusCode: 400, statusMessage: 'Unknown locale' });
  return locale;
};

const statusOnly = (path: string, locale: SiteLocale) => (error: FetchError): never => {
  if (error.statusCode === 404) throw createError({ statusCode: 404, statusMessage: 'Not Found' });
  console.error(`[catalog] ${path} of ${locale}:`, error.message);
  throw createError({ statusCode: 502, statusMessage: 'Bad Gateway' });
};

const catalogRequest = (event: H3Event, locale: SiteLocale, path: string, query?: Record<string, string>) => {
  const cookie = getRequestHeader(event, 'cookie');
  const headers: Record<string, string> = cookie ? { Cookie: cookie } : {};
  return {
    url: `${useRuntimeConfig(event).apiGateway}/api_v2/catalog${path}`,
    options: { headers, query: { ...query, locale } },
  };
};

export const fetchCatalogApi = <T>(
  event: H3Event,
  locale: SiteLocale,
  path: string,
  query?: Record<string, string>,
) => {
  const { url, options } = catalogRequest(event, locale, path, query);
  return $fetch<T>(url, options).catch(statusOnly(path, locale));
};

export const fetchCatalogFile = async (event: H3Event, locale: SiteLocale, path: string) => {
  const { url, options } = catalogRequest(event, locale, path);
  const response = await $fetch.raw<ArrayBuffer>(url, { ...options, responseType: 'arrayBuffer' })
    .catch(statusOnly(path, locale));
  for (const header of ['content-type', 'content-disposition']) {
    const value = response.headers.get(header);
    if (value) setResponseHeader(event, header, value);
  }
  return Buffer.from(response._data!);
};

// covers are png with transparency, so no jpg
const contentPicture = (locale: string, image: string): CatalogPicture => {
  const path = image.startsWith('/') ? image : `/${locale}/catalog/${image}`;
  const at = (height: number, quality: number) => `/_ipx/h_${height}&q_${quality}&f_webp${path}`;
  return {
    path,
    src: at(120, 70),
    srcset_webp: `${at(120, 70)} 1x, ${at(240, 80)} 2x, ${at(360, 90)} 3x`,
    srcset_jpg: '',
  };
};

// content changes while the server runs only in development
const cachedCatalogContent = defineCachedFunction(
  (event: H3Event, locale: string) => catalogContentEntries(event, locale),
  {
    name: 'catalog-content',
    maxAge: 60 * 60,
    getKey: (_event: H3Event, locale: string) => locale,
    shouldBypassCache: () => import.meta.dev,
  },
);

const catalogContentBySlug = async (event: H3Event, locale: SiteLocale) =>
  new Map((await cachedCatalogContent(event, locale)).map((entry) => [entry.slug, entry]));

const contentCover = (entry: CatalogContentEntry | undefined, locale: string) => {
  const image = entry && (entry.catalogCover || entry.cover);
  return image ? { image: contentPicture(locale, image) } : {};
};

// the cover and description of the product's content page replace the shop's.
export const withCatalogContent = async (event: H3Event, locale: SiteLocale, products: CatalogProduct[]) => {
  const content = await catalogContentBySlug(event, locale);
  return products.map((product) => {
    const entry = product.slug ? content.get(product.slug.toLowerCase()) : undefined;
    if (!entry) return product;
    return { ...product, description: entry.description, ...contentCover(entry, locale) };
  });
};

export const withCatalogCover = async <T extends CatalogProduct>(event: H3Event, locale: SiteLocale, product: T) => {
  const entry = product.slug ? (await catalogContentBySlug(event, locale)).get(product.slug.toLowerCase()) : undefined;
  return { ...product, ...contentCover(entry, locale) };
};

export const withBasketCovers = async (event: H3Event, locale: SiteLocale, basket: Basket): Promise<Basket> => {
  if (!basket.items.length) return basket;
  const entries = await cachedCatalogContent(event, locale);
  const bySlug = new Map(entries.map((entry) => [entry.slug, entry]));
  const byArticle = new Map(entries.map((entry) => [entry.article.toLowerCase(), entry]));
  const cover = (entry: CatalogContentEntry | undefined) => contentCover(entry, locale).image;
  return {
    ...basket,
    items: basket.items.map((item) => ({
      ...item,
      product: { ...item.product, image: cover(bySlug.get(item.product.slug.toLowerCase())) ?? item.product.image },
      components: item.components.map((component) => ({
        ...component,
        image: (component.sku && cover(byArticle.get(component.sku.toLowerCase()))) || component.image,
      })),
    })),
  };
};

export const withOrderCovers = async (
  event: H3Event,
  locale: SiteLocale,
  order: UserOrderInfo,
): Promise<UserOrderInfo> => {
  if (!order.items.length) return order;
  const entries = await cachedCatalogContent(event, locale);
  const bySlug = new Map(entries.map((entry) => [entry.slug, entry]));
  const byArticle = new Map(entries.map((entry) => [entry.article.toLowerCase(), entry]));
  return {
    ...order,
    items: order.items.map((item) => {
      const entry = (item.slug && bySlug.get(item.slug.toLowerCase()))
        || (item.sku && byArticle.get(item.sku.toLowerCase()));
      return { ...item, image: contentCover(entry || undefined, locale).image?.src ?? item.image };
    }),
  };
};
