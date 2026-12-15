import type { ApiOptions } from '~/composables/useApi';
import type { Pricelist, Product } from '#shared/types';

// Shared by the prefill (X-WB-Product) and the request, so that hydration takes the payload.
export const productKey = (locale: string, article: string) =>
  `${locale}:/product/${encodeURIComponent(article)}/?locale=${locale}`;

export const useProductInfo = (article: string, opts?: ApiOptions<Product>) => {
  const { locale } = useI18n();
  return useApi<Product>(`/product/${encodeURIComponent(article)}/?locale=${locale.value}`, null, {
    key: productKey(locale.value, article),
    ...opts,
  });
};

export const usePricelist = (opts?: ApiOptions<Pricelist>) => {
  const { locale } = useI18n();
  return useApi<Pricelist>(`/pricelist?locale=${locale.value}`, null, opts);
};
