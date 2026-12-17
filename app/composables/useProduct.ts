import { useProductInfo } from '~/api/catalog';

export const useProduct = (article: string) => useProductInfo(article, {
  getCachedData: (key, nuxtApp) => (import.meta.server || nuxtApp.isHydrating
    ? nuxtApp.payload.data[key]
    : nuxtApp.static.data[key]),
});
