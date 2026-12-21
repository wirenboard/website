import type { H3Event } from 'h3';
import type { SiteLocale } from '#shared/seo';
import type { Basket, CatalogPicture, CatalogProduct, CatalogProductDetail, UserOrderInfo } from '#shared/types';

// for the server's own pages (sitemap): the browser goes through server/api/[...path].ts
export const fetchCatalogApi = <T>(event: H3Event, locale: SiteLocale, path: string) =>
  $fetch<T>(`${useRuntimeConfig(event).apiUrl}/api_v2/catalog${path}`, { query: { locale } });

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

/** The product's own cover, and the covers of its accessories for the pictures of the calculator. */
export const withProductCovers = async (event: H3Event, locale: SiteLocale, product: CatalogProductDetail) => {
  const entries = await cachedCatalogContent(event, locale);
  const bySlug = new Map(entries.map((entry) => [entry.slug, entry]));
  const byArticle = new Map(entries.map((entry) => [entry.article.toLowerCase(), entry]));
  const entryOf = (slug: string | null, sku: string) =>
    (slug ? bySlug.get(slug.toLowerCase()) : undefined) ?? byArticle.get(sku.toLowerCase());
  return {
    ...product,
    ...contentCover(product.slug ? bySlug.get(product.slug.toLowerCase()) : undefined, locale),
    components: product.components.map((component) => ({
      ...component,
      products: component.products.map((accessory) => ({
        ...accessory,
        ...contentCover(entryOf(accessory.slug, accessory.sku), locale),
      })),
    })),
  };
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
