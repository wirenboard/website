import { pageSource, sectionCollection, SITE_LOCALES, splitLocale } from '#shared/seo';

/**
 * Locales the page being opened exists in, as useState('page-locales'): hreflang links (app.vue)
 * and the language switch use it. Found before the page renders, so that the header, drawn
 * before the page, gets it too.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const pageLocales = useState<string[]>('page-locales', () => []);
  // Found on the server for the first page: the state arrives with the payload.
  const nuxtApp = useNuxtApp();
  if (import.meta.client && nuxtApp.isHydrating && nuxtApp.payload.serverRendered) return;
  const { locale, path } = splitLocale(to.path);
  const source = locale ? pageSource(path) : null;

  if (!locale || !source) {
    pageLocales.value = locale ? [locale] : [];
    return;
  }

  if (source.kind === 'everywhere') {
    pageLocales.value = [...SITE_LOCALES];
    return;
  }

  const collection = sectionCollection(source.section);
  const found = await Promise.all(SITE_LOCALES.map(async (code) => {
    let query = source.kind === 'document'
      ? queryCollection(collection).path(`/${code}${source.path}`)
      : queryCollection(collection).where('path', 'LIKE', `/${code}/${source.section}/%`);
    // Articles and solutions that only link to an external page have no page here.
    if (source.section === 'articles' || source.section === 'solutions') {
      query = query.where('url', 'IS NULL');
    }
    return (await query.select('path').first()) ? code : null;
  }));

  pageLocales.value = found.filter((code): code is typeof SITE_LOCALES[number] => !!code);
});
