import type { H3Event } from 'h3';
import type { SiteLocale } from '#shared/seo';
import type { NewsListResponse } from '#shared/types';

export const fetchNewsPage = (event: H3Event, locale: SiteLocale, page: number, perPage: number) =>
  $fetch<NewsListResponse>(`${useRuntimeConfig(event).apiGateway}/api_v2/news`, {
    query: { locale, page, per_page: perPage },
  });
