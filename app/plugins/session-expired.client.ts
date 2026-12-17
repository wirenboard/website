import type { FetchContext } from 'ofetch';

export default defineNuxtPlugin(() => {
  const onResponseError = async ({ request, response }: FetchContext) => {
    const url = typeof request === 'string' ? request : request.url;
    if (response?.status !== 401 || !url.startsWith('/api/profile')) return;
    useUser().value = null;
    const route = useRouter().currentRoute.value;
    const login = loginPath(useNuxtApp().$i18n.locale.value);
    if (route.path === login) return;
    await navigateTo(loginPath(useNuxtApp().$i18n.locale.value, route.fullPath));
  };
  globalThis.$fetch = globalThis.$fetch.create({ onResponseError }) as typeof globalThis.$fetch;
});
