import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = dirname(fileURLToPath(import.meta.url));
const contentAssetsPublicDir = join(projectRoot, 'node_modules', 'nuxt-content-assets', 'cache', 'public');
const projectPublicDir = fileURLToPath(new URL('./public', import.meta.url));
// Absolute address of the site: canonical, og:url, og:image, hreflang, sitemap, robots, JSON-LD.
const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'https://wirenboard.com';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // not in dev, where edits would not show for 10 minutes
  $production: {
    nitro: {
      routeRules: {
        // nothing on these pages depends on the visitor, so one cached render serves everyone
        '/ru/news': { swr: 600 },
        '/en/news': { swr: 600 },
        '/ru/news/**': { swr: 600 },
        '/en/news/**': { swr: 600 },
      },
    },
  },
  ssr: true,
  experimental: {
    payloadExtraction: false,
    defaults: {
      // Nuxt 4 makes useAsyncData's data a shallowRef by default. Keep the Nuxt 3 deep reactivity:
      // nobody has yet checked that no page (the order form above all) changes nested fields of
      // fetched data and expects the view to follow.
      useAsyncData: { deep: true },
    },
  },
  // one handler per API: /** does not match /api/catalog itself
  serverHandlers: [
    ...['/api/catalog', '/api/catalog/**']
      .map((route) => ({ route, method: 'get' as const, handler: '~~/server/handlers/catalogApi.ts' })),
    ...[
      '/api/auth/**', '/api/profile', '/api/profile/**', '/api/basket', '/api/basket/**',
      '/api/checkout/**', '/api/orders', '/api/orders/**', '/api/news', '/api/news/**',
    ]
      .map((route) => ({ route, handler: '~~/server/handlers/accountApi.ts' })),
    {
      route: '/api/catalog/products/*/configure',
      method: 'post' as const,
      handler: '~~/server/handlers/accountApi.ts',
    },
  ],
  runtimeConfig: {
    apiUrl: process.env.NUXT_API_URL,
    apiGateway: process.env.NUXT_API_GATEWAY,
    siteLogin: process.env.NUXT_SITE_LOGIN,
    sitePassword: process.env.NUXT_SITE_PASSWORD,
    public: {
      apiUrl: process.env.NUXT_API_URL,
      siteLogin: process.env.NUXT_SITE_LOGIN,
      sitePassword: process.env.NUXT_SITE_PASSWORD,
      dadataKey: process.env.NUXT_PUBLIC_DADATA_KEY,
      yaMapKey: process.env.NUXT_PUBLIC_YA_MAP_KEY,
      cartoApiKey: process.env.NUXT_PUBLIC_CARTO_API_KEY,
      recaptchaSiteKey: process.env.NUXT_PUBLIC_RECAPTCHA_SITE_KEY,
      siteUrl,
      // Site-wide counters (app/plugins/analytics.client.ts), on the production site only:
      // test stands set NUXT_SITE_ENV=staging (app/composables/useCountersEnabled.ts).
      // An empty value turns a counter off.
      yandexMetrikaId: process.env.NUXT_PUBLIC_YANDEX_METRIKA_ID ?? '48377798',
      googleAnalyticsId: process.env.NUXT_PUBLIC_GOOGLE_ANALYTICS_ID ?? 'G-Y5X08XRTT3',
    },
  },
  devtools: { enabled: false },
  css: [
    '~/assets/css/variables.css',
    '~/assets/css/globals.css',
  ],
  modules: [
    // nuxt-content-assets must come before @nuxt/content, see its README.
    'nuxt-content-assets',
    '@nuxt/content',
    '@nuxt/image',
    '@nuxtjs/i18n',
    'nuxt-svgo',
    '@nuxtjs/leaflet',
    '@primevue/nuxt-module',
    // Nuxt SEO (nuxtseo.com): robots.txt and page robots rules, sitemap.xml, JSON-LD.
    '@nuxtjs/robots',
    '@nuxtjs/sitemap',
    'nuxt-schema-org',
  ],
  // Site config shared by the SEO modules. Pages are indexable, and the counters run, on the
  // production site only: a production build unless NUXT_SITE_ENV is set to something else
  // (test stands: NUXT_SITE_ENV=staging). Dev servers answer robots.txt with "Disallow: /".
  site: {
    url: siteUrl,
    name: 'Wiren Board',
    defaultLocale: 'ru',
  },
  robots: {
    disallow: [
      // personal account pages, behind a login anyway
      '/ru/user/',
      '/en/user/',
      // backend API proxied through the site
      '/ru/ng/',
      '/en/ng/',
      '/api/',
    ],
  },
  sitemap: {
    // Pages, their locales and hreflang links come from content/ by the rules of the routes
    // (server/routes/_sitemap/urls.ts): not every page has a translation, and the routes of
    // app/pages are templates of content documents, not pages by themselves.
    sources: ['/_sitemap/urls'],
    excludeAppSources: true,
    autoI18n: false,
  },
  ignore: [
    // nuxt-content-assets fills its own layer's public/ru and public/en with thousands of content
    // images on every dev start. Watching them is useless, and on Windows @nuxt/kit 4.7's watcher
    // throws on their change events ("Cannot mix BigInt and other types"), restarting Nuxt.
    // The patterns are relative to each layer's root; the project's public/ has no ru/ or en/.
    'public/ru/**',
    'public/en/**',
  ],
  content: {
    build: {
      transformers: [
        '~~/modules/content-transformers/rename-meta',
        '~~/modules/parse-inlined-images/image-path-transformer',
      ],
    },
    experimental: {
      // node:sqlite of the Node.js runtime instead of the native better-sqlite3 addon: the
      // server bundle is built once and shipped in a multi-arch image (Dockerfile).
      sqliteConnector: 'native',
    },
  },
  i18n: {
    locales: ['ru', 'en'],
    defaultLocale: 'ru',
    // Every page has the locale in its address (/ru/…, /en/…): one address per page. Other forms
    // (no locale, a trailing slash, old site paths) and the root are redirected by
    // server/middleware/0.canonical-url.ts, which also picks the locale for / from the browser.
    strategy: 'prefix',
    detectBrowserLanguage: false,
    vueI18n: './i18n.config.ts',
  },
  app: {
    head: {
      link: [
        {
          rel: 'icon',
          type: 'image/png',
          href: '/img/favicon.png',
        },
        // not bundled: Vite re-inserts bundled CSS after load in dev, and the fonts flash
        { rel: 'stylesheet', href: '/fonts/fonts.css' },
        ...['re', 'bo', 'bl'].map((weight) => ({
          rel: 'preload',
          as: 'font',
          type: 'font/woff2',
          href: `/fonts/plumb-${weight}-webfont.woff2`,
          crossorigin: 'anonymous',
        }) as const),
      ],
    },
  },
  image: {
    format: ['webp'],
    ipx: {
      fs: {
        dir: [projectPublicDir, contentAssetsPublicDir],
      },
    },
    screens: {
      xs: 320,
      sm: 768,
      md: 1024,
      lg: 1168,
      xl: 1280,
    },
    presets: {
      original: {
        modifiers: {
          quality: 90,
          format: 'webp',
        },
      },
      preview: {
        modifiers: {
          width: 400,
          quality: 100,
          fit: 'inside',
          format: 'webp',
        },
      },
      fullWidthPreview: {
        modifiers: {
          width: 1168,
          quality: 100,
          format: 'webp',
        },
      },
      fullWidthGalleryPreview: {
        modifiers: {
          width: 320,
          quality: 100,
          format: 'webp',
        },
      },
    },
  },
  primevue: {
    options: {
      unstyled: true,
    },
    // Every PrimeVue component used in this site is explicitly imported ('primevue/...'), so
    // none of it needs PrimeVue's own auto-import — which otherwise silently wins over any of
    // our own components sharing a name with a PrimeVue one (e.g. app/components/Badge.vue vs
    // PrimeVue's own Badge — components.exclude alone doesn't help, @primevue/auto-import-resolver
    // ignores it). v-tooltip (the only directive this site uses) still gets registered — the
    // module's own generated plugin registers directives by hand whenever autoImport is off.
    autoImport: false,
    // autoImport: false still globally registers every PrimeVue component via Nuxt's
    // addComponent() (a separate code path from the auto-import resolver above, but one that
    // *does* honor `exclude`) unless told not to — so exclude all of them here too.
    components: {
      exclude: '*',
    },
  },
  vite: {
    server: {
      allowedHosts: true,
    },
  },
  nitro: {
    routeRules: {
      '/.well-known/appspecific/**': {
        headers: { 'cache-control': 'max-age=31536000' },
        redirect: { to: '/', statusCode: 404 },
      },
      '/ru/ng/api/**': { proxy: `${process.env.NUXT_API_URL}/ru/ng/api/**` },
      '/en/ng/api/**': { proxy: `${process.env.NUXT_API_URL}/en/ng/api/**` },
      '/ru/order': { robots: false },
      '/en/order': { robots: false },
      '/ru/order/**': { robots: false, headers: { 'cache-control': 'private, no-store' } },
      '/en/order/**': { robots: false, headers: { 'cache-control': 'private, no-store' } },
      '/ru/login': { robots: false, headers: { 'cache-control': 'private, no-store' } },
      '/en/login': { robots: false, headers: { 'cache-control': 'private, no-store' } },
      '/ru/user/**': { robots: false, headers: { 'cache-control': 'private, no-store' } },
      '/en/user/**': { robots: false, headers: { 'cache-control': 'private, no-store' } },
    },
  },
});
