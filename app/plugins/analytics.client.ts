// Site-wide counters, as on the current wirenboard.com: Yandex Metrika and Google Analytics.
// On the production site only (useCountersEnabled): not in development, not on test stands. The ids are in
// runtimeConfig.public (NUXT_PUBLIC_YANDEX_METRIKA_ID, NUXT_PUBLIC_GOOGLE_ANALYTICS_ID); an empty
// one turns its counter off. Pages may still add counters of their own (content YandexMetrika).

type Ym = ((id: number, method: string, ...args: unknown[]) => void) & { a?: unknown[]; l?: number };

declare global {
  interface Window {
    ym?: Ym;
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const loadScript = (src: string) => {
  if ([...document.scripts].some((script) => script.src === src)) return;
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
};

export default defineNuxtPlugin(() => {
  if (!useCountersEnabled()) return;

  const { yandexMetrikaId, googleAnalyticsId } = useRuntimeConfig().public;
  const router = useRouter();
  window.dataLayer = window.dataLayer || [];

  if (yandexMetrikaId) {
    const id = Number(yandexMetrikaId);
    if (!window.ym) {
      // The queue of the official snippet, until tag.js loads and takes it over.
      const ym = function ym() {
        // eslint-disable-next-line prefer-rest-params
        (ym.a = ym.a || []).push(arguments);
      } as Ym;
      ym.l = Date.now();
      window.ym = ym;
    }
    loadScript('https://mc.yandex.ru/metrika/tag.js');
    window.ym(id, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true,
      trackHash: true,
      ecommerce: 'dataLayer',
    });

    // The first hit is sent by init; later pages open without a page load.
    router.afterEach((to, from) => {
      if (to.fullPath === from.fullPath || !from.matched.length) return;
      window.ym!(id, 'hit', window.location.origin + to.fullPath, { referer: window.location.origin + from.fullPath });
    });
  }

  if (googleAnalyticsId) {
    loadScript(`https://www.googletagmanager.com/gtag/js?id=${googleAnalyticsId}`);
    window.gtag = window.gtag || function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag('js', new Date());
    // Later pages: GA4 counts history changes itself (enhanced measurement, on by default).
    window.gtag('config', googleAnalyticsId);
  }
});
