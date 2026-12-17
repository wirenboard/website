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
