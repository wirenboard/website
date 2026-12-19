import { sendApi } from '~/api/gateway';
import type { NewsItem, NewsListResponse } from '#shared/types';

export const useNewsList = (page: number, perPage?: number) => {
  const { locale } = useI18n();
  const requestFetch = useRequestFetch();
  return useAsyncData(
    `${locale.value}:news:${page}:${perPage ?? ''}`,
    () => requestFetch<NewsListResponse>('/api/news', {
      query: { locale: locale.value, page, ...(perPage ? { per_page: perPage } : {}) },
    }),
  );
};

export const fetchNewsPage = (locale: string, page: number, perPage: number) =>
  $fetch<NewsListResponse>('/api/news', { query: { locale, page, per_page: perPage } });

export const useNewsItem = (id: number) => {
  const { locale } = useI18n();
  const requestFetch = useRequestFetch();
  return useAsyncData(
    `${locale.value}:news-item:${id}`,
    () => requestFetch<NewsItem>(`/api/news/${id}`, { query: { locale: locale.value } }),
  );
};

// Counted from the browser, not on SSR: the server render also serves crawlers.
export const countNewsView = (id: number) => sendApi(`/news/${id}/view`, 'POST');
