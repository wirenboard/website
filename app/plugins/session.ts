import { getResponseHeader, setResponseHeader } from 'h3';
import { fetchSession } from '~/api/user';

const SESSION_COOKIE = /(?:^|;\s*)sessionid=/;

export default defineNuxtPlugin(async (nuxtApp) => {
  const user = useUser();

  if (import.meta.server) {
    if (useRequestEvent()?.context.cache) return;
    if (!SESSION_COOKIE.test(useRequestHeader('cookie') ?? '')) {
      user.value = null;
      return;
    }
    const event = useRequestEvent();
    if (event && !getResponseHeader(event, 'cache-control')) {
      setResponseHeader(event, 'cache-control', 'private, no-cache');
    }
  }
  if (user.value !== undefined) return;

  const load = async () => {
    try {
      user.value = await fetchSession();
    } catch (error) {
      console.warn('[session] user session not loaded:', (error as Error).message);
    }
  };
  if (import.meta.client && nuxtApp.isHydrating) {
    nuxtApp.hook('app:suspense:resolve', load);
    return;
  }
  await load();
});
