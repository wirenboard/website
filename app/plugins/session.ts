import { getResponseHeader, setResponseHeader } from 'h3';
import { fetchSession } from '~/api/user';

const SESSION_COOKIE = /(?:^|;\s*)sessionid=/;

export default defineNuxtPlugin(async () => {
  const user = useUser();

  if (import.meta.server) {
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

  try {
    user.value = await fetchSession();
  } catch (error) {
    console.warn('[session] user session not loaded:', (error as Error).message);
  }
});
