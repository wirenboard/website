import type { NewsItem, NewsListResponse } from '#shared/types';

export const useNewsList = (page: number, pageSize?: number) => {
  const { locale } = useI18n();
  return useApi<NewsListResponse>(
    '/news/',
    { page, ...(pageSize ? { pageSize } : {}) },
    { key: `news:${locale.value}:${page}:${pageSize ?? ''}` },
  );
};

export const useProductNews = (article: string, limit: number) => {
  const { locale } = useI18n();
  return useApi<NewsListResponse>(
    '/news/',
    { product: article, pageSize: limit },
    { key: `product-news:${locale.value}:${article}` },
  );
};

export const useNewsItem = (id: number) => useApi<NewsItem>(`/news/${id}/`, null, { key: `news-item:${id}` });

// Counted from the browser, not on SSR: the server render also serves crawlers.
export const useNewsViewCounter = async (id: number) => {
  const { execute } = await useApi(`/news/${id}/view/`, null, {
    method: 'POST',
    immediate: false,
    server: false,
    key: `news-view:${id}`,
  });
  return execute;
};

export const fetchNewsPage = (locale: string, page: number, pageSize: number) =>
  $fetch<NewsListResponse>(`/${locale}/ng/api/v1/news/`, { params: { page, pageSize } });
