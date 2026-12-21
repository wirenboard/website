import type { FetchError } from 'ofetch';
import { fetchApi, sendApi as send } from '~/api/gateway';
import type { CodeSent, ProfileEmail, SessionUser, UserProfile } from '#shared/types';

const isUnauthorized = (error: unknown) => (error as FetchError).statusCode === 401;

export const fetchSession = async (): Promise<SessionUser | null> => {
  try {
    return (await fetchApi<SessionUser>('/auth/me')) ?? null;
  } catch (error) {
    if (isUnauthorized(error)) return null;
    throw error;
  }
};

export const requestLoginCode = (locale: string, body: { email: string; captcha: string }) =>
  send<CodeSent>('/auth/code', 'POST', body, locale);

export const verifyLoginCode = (locale: string, body: { email: string; code: string }) =>
  send<SessionUser>('/auth/code/verify', 'POST', body, locale);

export const logOut = (locale: string) => send<null>('/auth/logout', 'POST', undefined, locale);

export const useUserProfile = () => {
  const { locale } = useI18n();
  return useAsyncData(`${locale.value}:profile`, () => fetchApi<UserProfile>('/profile', { locale: locale.value }));
};

export const saveUserName = (locale: string, name: string) =>
  send<UserProfile>('/profile', 'PATCH', { name }, locale);

export const requestEmailCode = (locale: string, body: { email: string; captcha: string }) =>
  send<CodeSent>('/profile/emails', 'POST', body, locale);

export const addUserEmail = (locale: string, body: { email: string; code: string }) =>
  send<ProfileEmail>('/profile/emails/verify', 'POST', body, locale);

export const deleteUserEmail = (locale: string, id: number) =>
  send<null>(`/profile/emails/${id}`, 'DELETE', undefined, locale);
