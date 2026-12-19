import { appendResponseHeader } from 'h3';

const csrfToken = () => document.cookie.match(/(?:^|;\s*)csrftoken=([^;]*)/)?.[1];

export const sendApi = async <T>(
  path: string,
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  body?: object,
  locale?: string,
) => {
  if (!csrfToken()) await $fetch('/api/auth/csrf');
  return $fetch<T>(`/api${path}`, {
    method,
    body,
    query: locale ? { locale } : undefined,
    headers: { 'X-CSRFToken': csrfToken() ?? '' },
  });
};

export const fetchApi = async <T>(path: string, query?: Record<string, unknown>): Promise<T> => {
  if (import.meta.client) return $fetch<T>(`/api${path}`, { query });
  const event = useRequestEvent();
  const response = await $fetch.raw<T>(`/api${path}`, {
    query,
    headers: useRequestHeaders(['cookie', 'x-forwarded-for']),
  });
  if (event) {
    for (const cookie of response.headers.getSetCookie()) appendResponseHeader(event, 'set-cookie', cookie);
  }
  return response._data as T;
};
