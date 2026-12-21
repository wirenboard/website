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

const PRIVATE_PARAMS = ['code', 'email', 'addEmail'];

const publicUrl = (path: string) => {
  const url = new URL(path, window.location.origin);
  for (const name of PRIVATE_PARAMS) url.searchParams.delete(name);
  return url.href;
};

// After the page has hydrated and the browser is idle (onNuxtReady): tag.js with the webvisor took
// seconds of the main thread on a phone while the page was loading. The calls made before it loads
// wait in the queues of ym and dataLayer, so no visit is lost.
const loadScript = (src: string) => onNuxtReady(() => {
  if ([...document.scripts].some((script) => script.src === src)) return;
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
});

export default defineNuxtPlugin(() => {
  if (!useCountersEnabled()) return;

  const { yandexMetrikaId, googleAnalyticsId } = useRuntimeConfig().public;
  const router = useRouter();
  window.dataLayer = window.dataLayer || [];

  if (yandexMetrikaId) {
    const id = Number(yandexMetrikaId);
    if (!window.ym) {
      // The queue of the official snippet, until tag.js loads and takes it over.
      const ym: Ym = function () {
        // eslint-disable-next-line prefer-rest-params
        (ym.a = ym.a || []).push(arguments);
      };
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
      defer: true,
    });
    window.ym(id, 'hit', publicUrl(window.location.href), { referer: document.referrer });

    router.afterEach((to, from) => {
      if (publicUrl(to.fullPath) === publicUrl(from.fullPath) || !from.matched.length) return;
      window.ym!(id, 'hit', publicUrl(to.fullPath), { referer: publicUrl(from.fullPath) });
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
    window.gtag('config', googleAnalyticsId, { page_location: publicUrl(window.location.href) });
  }
});
