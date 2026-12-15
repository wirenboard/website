import type { H3Event } from 'h3';
import type { SiteLocale } from '#shared/seo';
import type { NewsListResponse } from '#shared/types';

export const fetchNewsPage = (event: H3Event, locale: SiteLocale, page: number, pageSize: number) => {
  const config = useRuntimeConfig(event);
  const headers: Record<string, string> = {};
  if (config.siteLogin) headers.Authorization = `Basic ${btoa(`${config.siteLogin}:${config.sitePassword}`)}`;
  return $fetch<NewsListResponse>(`${config.apiUrl}/${locale}/ng/api/v1/news/`, {
    headers,
    query: { page, pageSize },
  });
};
