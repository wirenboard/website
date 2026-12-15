/**
 * Whether visit counters (Yandex Metrika, Google Analytics) may run: on the production site only.
 * The same switch as for indexing (@nuxtjs/robots, site config): a production build is the
 * production site unless NUXT_SITE_ENV says otherwise (staging, test stands: NUXT_SITE_ENV=staging),
 * or NUXT_SITE_INDEXABLE=false. `nuxt dev` never counts.
 */
export const useCountersEnabled = () => {
  if (import.meta.dev) return false;
  const site = useSiteConfig();
  return site.indexable !== undefined ? String(site.indexable) === 'true' : site.env === 'production';
};
