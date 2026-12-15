import { checkSignedIn } from '~/api/orders';

// Общая часть middleware/auth.ts, вынесенная сюда, чтобы pages/user/orders/[id].vue могла
// применять её выборочно — только когда /user/orders/{id-or-hash} открыт по числовому id
// (доступ по hash, как у старого order/info/?hash=…, логина не требует).
export const requireLogin = async () => {
  const locale = useNuxtApp().$i18n.locale.value;
  try {
    await checkSignedIn(locale);
  } catch (error: any) {
    if (error?.response?.status === 401) {
      return navigateTo(`${window.location.origin}/${locale}/user/login2/`, { external: true });
    }
  }
};
