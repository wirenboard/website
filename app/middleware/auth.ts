import { fetchSession } from '~/api/user';

export default defineNuxtRouteMiddleware(async (to) => {
  const user = useUser();
  if (import.meta.client && user.value === undefined) {
    user.value = await fetchSession().catch(() => undefined);
  }
  return requireLogin(to);
});
