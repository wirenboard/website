import { fetchApi, sendApi } from '~/api/gateway';
import type { NewsItem, NewsListResponse } from '#shared/types';

export const useNewsList = (page: number, perPage?: number) => {
  const { locale } = useI18n();
  return useAsyncData(
    `${locale.value}:news:${page}:${perPage ?? ''}`,
    () => fetchApi<NewsListResponse>('/news', { locale: locale.value, page, per_page: perPage }),
  );
};

export const fetchNewsPage = (locale: string, page: number, perPage: number) =>
  fetchApi<NewsListResponse>('/news', { locale, page, per_page: perPage });

export const useNewsItem = (id: number) => {
  const { locale } = useI18n();
  return useAsyncData(
    `${locale.value}:news-item:${id}`,
    () => fetchApi<NewsItem>(`/news/${id}`, { locale: locale.value }),
  );
};

// Counted from the browser, not on SSR: the server render also serves crawlers.
export const countNewsView = (id: number) => sendApi(`/news/${id}/view`, 'POST');
