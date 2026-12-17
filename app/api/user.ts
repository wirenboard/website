import { appendResponseHeader } from 'h3';
import type { FetchError } from 'ofetch';
import type { CodeSent, ProfileEmail, SessionUser, UserProfile } from '#shared/types';

const isUnauthorized = (error: unknown) => (error as FetchError).statusCode === 401;

export const fetchSession = async (): Promise<SessionUser | null> => {
  try {
    if (import.meta.client) return await $fetch<SessionUser>('/api/auth/me');

    const event = useRequestEvent();
    const response = await $fetch.raw<SessionUser>('/api/auth/me', { headers: useRequestHeaders(['cookie']) });
    if (event) {
      for (const cookie of response.headers.getSetCookie()) appendResponseHeader(event, 'set-cookie', cookie);
    }
    return response._data ?? null;
  } catch (error) {
    if (isUnauthorized(error)) return null;
    throw error;
  }
};

const csrfToken = () => document.cookie.match(/(?:^|;\s*)csrftoken=([^;]*)/)?.[1];

const send = async <T>(path: string, method: 'POST' | 'PATCH' | 'DELETE', body?: object, locale?: string) => {
  if (!csrfToken()) await $fetch('/api/auth/csrf');
  return $fetch<T>(`/api${path}`, {
    method,
    body,
    query: locale ? { locale } : undefined,
    headers: { 'X-CSRFToken': csrfToken() ?? '' },
  });
};

export const requestLoginCode = (locale: string, body: { email: string; captcha: string }) =>
  send<CodeSent>('/auth/code', 'POST', body, locale);

export const verifyLoginCode = (locale: string, body: { email: string; code: string }) =>
  send<SessionUser>('/auth/code/verify', 'POST', body, locale);

export const logOut = (locale: string) => send<null>('/auth/logout', 'POST', undefined, locale);

export const useUserProfile = () => {
  const { locale } = useI18n();
  const requestFetch = useRequestFetch();
  return useAsyncData(
    `${locale.value}:profile`,
    () => requestFetch<UserProfile>('/api/profile', { query: { locale: locale.value } }),
  );
};

export const saveUserName = (locale: string, name: string) =>
  send<UserProfile>('/profile', 'PATCH', { name }, locale);

export const requestEmailCode = (locale: string, body: { email: string; captcha: string }) =>
  send<CodeSent>('/profile/emails', 'POST', body, locale);

export const addUserEmail = (locale: string, body: { email: string; code: string }) =>
  send<ProfileEmail>('/profile/emails/verify', 'POST', body, locale);

export const deleteUserEmail = (locale: string, id: number) =>
  send<null>(`/profile/emails/${id}`, 'DELETE', undefined, locale);
