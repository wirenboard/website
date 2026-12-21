import { appendResponseHeader, getRequestIP } from 'h3';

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

// Every GET of the gateway. On the server render it passes the visitor's cookies and address on, and
// the cookies the gateway sets back to the browser (useRequestFetch would drop them): even a GET
// can set one (the CSRF token of auth/me, the session of the basket and the checkout).
export const fetchApi = async <T>(path: string, query?: Record<string, unknown>, signal?: AbortSignal): Promise<T> => {
  if (import.meta.client) return $fetch<T>(`/api${path}`, { query, signal });
  const event = useRequestEvent();
  const ip = event && getRequestIP(event, { xForwardedFor: true });
  const response = await $fetch.raw<T>(`/api${path}`, {
    query,
    headers: { ...useRequestHeaders(['cookie']), ...(ip ? { 'x-forwarded-for': ip } : {}) },
  });
  if (event) {
    for (const cookie of response.headers.getSetCookie()) appendResponseHeader(event, 'set-cookie', cookie);
  }
  return response._data as T;
};
