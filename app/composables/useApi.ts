import type { MaybeRef } from 'vue';
import type { NuxtError } from '#app';
import type { _AsyncData, KeysOf, PickFrom, AsyncDataOptions } from '#app/composables/asyncData';

export type ApiOptions<T> = AsyncDataOptions<T> & {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: MaybeRef<Record<string, unknown> | BodyInit | null>;
  key?: string;
};

export const apiHeaders = (): Record<string, string> => {
  const config = useRuntimeConfig();
  const headers: Record<string, string> = {};

  if (import.meta.server) {
    const cookieHeader = useRequestHeader('cookie');
    if (config.siteLogin) {
      headers['Authorization'] = `Basic ${btoa(`${config.siteLogin}:${config.sitePassword}`)}`;
    }
    if (cookieHeader) {
      headers['Cookie'] = cookieHeader;
    }
  } else {
    if (config.public.siteLogin) {
      headers['Authorization'] = `Basic ${btoa(`${config.public.siteLogin}:${config.public.sitePassword}`)}`;
    }
  }
  return headers;
};

export const apiBaseUrl = (locale: string) => {
  const apiBase = import.meta.server ? (useRuntimeConfig().apiUrl || '') : '';
  return `${apiBase}/${locale}/ng/api/v1`;
};

export const useApi = async <T>(
  url: string,
  params?: MaybeRef<Record<string, unknown>> | null,
  opts?: ApiOptions<T>,
): Promise<_AsyncData<PickFrom<T, KeysOf<T>> | undefined, NuxtError<unknown> | undefined>> => {
  const { locale } = useI18n();
  const headers = apiHeaders();

  const userId = import.meta.server ? useRequestHeader('x-wb-user-id') : undefined;
  const baseURL = apiBaseUrl(locale.value);

  const { method, body, key, ...asyncDataOpts } = opts ?? {};

  return useAsyncData<T>(
    // the same address answers differently per locale (texts, currency)
    key ?? `${locale.value}:${url}`,
    () => $fetch<T>(baseURL + url, {
      method: method ?? 'GET',
      headers,
      ...(method && method.toUpperCase() !== 'GET'
        ? { body: toValue(body) }
        : { params: { user_id: userId, ...toValue(params) } }
      ),
    }),
    asyncDataOpts,
  );
};
