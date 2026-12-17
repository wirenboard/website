import type { RouteLocationNormalized } from 'vue-router';
import { logOut } from '~/api/user';
import type { SessionUser } from '#shared/types';

export const useUser = () => useState<SessionUser | null | undefined>('user', () => undefined);

export const userInitial = (user: { name?: string | null; email: string | null } | null | undefined) =>
  (user?.name || user?.email || '').trim().charAt(0).toUpperCase();

export const loginPath = (locale: string, returnTo?: string) => {
  const path = `/${locale}/login`;
  return returnTo ? `${path}?${new URLSearchParams({ return: returnTo })}` : path;
};

export const requireLogin = (to: RouteLocationNormalized) => {
  const user = useUser();
  if (user.value === null) {
    return navigateTo(loginPath(useNuxtApp().$i18n.locale.value, to.fullPath));
  }
};

export const useLogOut = () => {
  const user = useUser();
  const { locale } = useI18n();
  const localePath = useLocalePath();
  const route = useRoute();
  const pending = ref(false);

  const run = async () => {
    if (pending.value) return;
    pending.value = true;
    try {
      await logOut(locale.value);
      user.value = null;
      if (/^\/[a-z]{2}\/user\//.test(route.path)) await navigateTo(localePath('/'));
    } finally {
      pending.value = false;
    }
  };

  return { logOut: run, pending };
};
