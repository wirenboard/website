import { productKey, useProductInfo } from '~/api/catalog';
import type { Product } from '#shared/types';

export const useProduct = async (article: string) => {
  const { locale } = useI18n();

  if (import.meta.server) {
    const prefill = useRequestEvent()?.context.wbProduct;
    if (prefill) {
      if (prefill.article.toLowerCase() === article.toLowerCase() && prefill.locale === locale.value) {
        // the key of the request, so that hydration takes the payload
        return useAsyncData<Product>(productKey(locale.value, article), () => Promise.resolve(prefill.product)) as
          ReturnType<typeof useProductInfo>;
      }
      console.warn(
        `[product-prefill] X-WB-Product is for ${prefill.article}/${prefill.locale}, `
        + `page is ${article}/${locale.value}; falling back to API`,
      );
    }
  }

  return useProductInfo(article, {
    getCachedData: (key, nuxtApp) => (import.meta.server || nuxtApp.isHydrating
      ? nuxtApp.payload.data[key]
      : nuxtApp.static.data[key]),
  });
};
