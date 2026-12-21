import { fetchApi } from '~/api/gateway';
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
  return { locale, fetchCatalog: <T>(path: string) => fetchApi<T>(`/catalog${path}`, { locale: locale.value }) };
};

export const useProductInfo = (article: string, opts?: AsyncDataOptions<CatalogProductDetail>) => {
  const { locale, fetchCatalog } = useCatalogFetch();
  return useAsyncData(
    `${locale.value}:catalog-product:${article.toLowerCase()}`,
    () => fetchCatalog<CatalogProductDetail>(`/products/by-sku/${encodeURIComponent(article)}`),
    opts,
  );
};

export const usePricelist = () => {
  const { locale, fetchCatalog } = useCatalogFetch();
  return useAsyncData(`${locale.value}:pricelist`, () => fetchCatalog<Pricelist>('/pricelist'));
};

export const useCatalogCategories = () => {
  const { locale, fetchCatalog } = useCatalogFetch();
  return useAsyncData(`${locale.value}:catalog-categories`, () => fetchCatalog<CatalogCategory[]>('/categories'));
};

export const useCatalogCategory = (slug: string) => {
  const { locale, fetchCatalog } = useCatalogFetch();
  return useAsyncData(
    `${locale.value}:catalog-category:${slug}`,
    () => fetchCatalog<CatalogCategoryWithProducts>(`/categories/${encodeURIComponent(slug)}`),
  );
};

export const useCatalog = () => {
  const { locale, fetchCatalog } = useCatalogFetch();
  return useAsyncData(`${locale.value}:catalog`, () => fetchCatalog<CatalogResponse>(''));
};

export const searchCatalog = (locale: string, query: string, signal?: AbortSignal) =>
  fetchApi<CatalogProduct[]>('/catalog/search', { q: query, locale }, signal);

export const fetchCatalogProduct = (locale: string, by: { sku: string } | { slug: string }) => {
  const path = 'sku' in by ? `by-sku/${encodeURIComponent(by.sku)}` : encodeURIComponent(by.slug);
  return fetchApi<CatalogProductDetail>(`/catalog/products/${path}`, { locale });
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
