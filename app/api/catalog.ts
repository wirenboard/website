import type { AsyncDataOptions } from '#app';
import type {
  BasketItemChoice,
  CatalogCategory,
  CatalogConfiguration,
  CatalogCategoryWithProducts,
  CatalogProduct,
  CatalogProductDetail,
  CatalogResponse,
  Pricelist,
} from '#shared/types';

const useCatalogFetch = () => {
  const { locale } = useI18n();
  const requestFetch = useRequestFetch();
  return {
    locale,
    fetchApi: <T>(path: string) => requestFetch<T>(`/api${path}`, { query: { locale: locale.value } }),
  };
};

export const useProductInfo = (article: string, opts?: AsyncDataOptions<CatalogProductDetail>) => {
  const { locale, fetchApi } = useCatalogFetch();
  return useAsyncData(
    `${locale.value}:catalog-product:${article.toLowerCase()}`,
    () => fetchApi<CatalogProductDetail>(`/catalog/products/by-sku/${encodeURIComponent(article)}`),
    opts,
  );
};

export const usePricelist = () => {
  const { locale, fetchApi } = useCatalogFetch();
  return useAsyncData(`${locale.value}:pricelist`, () => fetchApi<Pricelist>('/catalog/pricelist'));
};

export const useCatalogCategories = () => {
  const { locale, fetchApi } = useCatalogFetch();
  return useAsyncData(`${locale.value}:catalog-categories`, () => fetchApi<CatalogCategory[]>('/catalog/categories'));
};

export const useCatalogCategory = (slug: string) => {
  const { locale, fetchApi } = useCatalogFetch();
  return useAsyncData(
    `${locale.value}:catalog-category:${slug}`,
    () => fetchApi<CatalogCategoryWithProducts>(`/catalog/categories/${encodeURIComponent(slug)}`),
  );
};

export const useCatalog = () => {
  const { locale, fetchApi } = useCatalogFetch();
  return useAsyncData(`${locale.value}:catalog`, () => fetchApi<CatalogResponse>('/catalog'));
};

export const searchCatalog = (locale: string, query: string, signal?: AbortSignal) =>
  $fetch<CatalogProduct[]>('/api/catalog/search', { params: { q: query, locale }, signal });

export const fetchCatalogProduct = (locale: string, by: { sku: string } | { slug: string }) => {
  const path = 'sku' in by ? `by-sku/${encodeURIComponent(by.sku)}` : encodeURIComponent(by.slug);
  return $fetch<CatalogProductDetail>(`/api/catalog/products/${path}`, { query: { locale } });
};

export const configureCatalogProduct = (
  locale: string,
  id: number,
  body: BasketItemChoice,
  signal?: AbortSignal,
) => $fetch<CatalogConfiguration>(`/api/catalog/products/${id}/configure`, {
  method: 'POST',
  body,
  query: { locale },
  signal,
});
