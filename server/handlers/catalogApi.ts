import type { CatalogCategoryWithProducts, CatalogProduct, CatalogProductDetail, CatalogResponse } from '#shared/types';

// only the paths of the catalog API: anything else (.., other endpoints of the gateway) is 404
const allowedPath = /^(?:search|pricelist(?:\.xlsx)?|categories(?:\/[^/]+)?|products\/(?:by-sku\/)?[^/]+)?$/;

const decodeSegment = (segment: string) => {
  try {
    return decodeURIComponent(segment);
  } catch {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' });
  }
};

export default defineEventHandler(async (event) => {
  const path = event.path.split('?')[0]!.replace(/^\/api\/catalog\/?/, '').replace(/\/$/, '');
  if (!allowedPath.test(path)) throw createError({ statusCode: 404, statusMessage: 'Not Found' });
  const locale = apiQueryLocale(event);
  const segments = path.split('/').filter(Boolean);
  const apiPath = segments.map((s) => `/${encodeURIComponent(decodeSegment(s))}`).join('');

  if (!segments.length) {
    const { categories } = await fetchCatalogApi<CatalogResponse>(event, locale, '');
    return {
      categories: await Promise.all(categories.map(async (category) => ({
        ...category,
        products: await withCatalogContent(event, locale, category.products),
      }))),
    } satisfies CatalogResponse;
  }
  if (path === 'search') {
    const q = String(getQuery(event).q ?? '').trim();
    if (q.length < 3) return [];
    const products = await fetchCatalogApi<CatalogProduct[]>(event, locale, apiPath, { q });
    return withCatalogContent(event, locale, products);
  }
  if (path === 'pricelist.xlsx') return fetchCatalogFile(event, locale, apiPath);
  if (segments[0] === 'categories' && segments.length === 2) {
    const category = await fetchCatalogApi<CatalogCategoryWithProducts>(event, locale, apiPath);
    return { ...category, products: await withCatalogContent(event, locale, category.products) };
  }
  if (segments[0] === 'products') {
    return withCatalogCover(event, locale, await fetchCatalogApi<CatalogProductDetail>(event, locale, apiPath));
  }
  return fetchCatalogApi(event, locale, apiPath);
});
