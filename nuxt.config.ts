import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = dirname(fileURLToPath(import.meta.url));
const contentAssetsPublicDir = join(projectRoot, 'node_modules', 'nuxt-content-assets', 'cache', 'public');
const projectPublicDir = fileURLToPath(new URL('./public', import.meta.url));
// Absolute address of the site: canonical, og:url, og:image, hreflang, sitemap, robots, JSON-LD.
const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'https://wirenboard.com';

// Plumb shows as soon as it loads (swap); until then Arial is scaled to its width, ascent and
// descent, so lines do not move when it comes. The metrics were measured in a browser against
// Arial (canvas measureText at 1000px): change them with the font files.
const PLUMB_WEIGHTS = { re: 400, me: 500, bo: 700, bl: 800 };
const fontFaces = [
  ...Object.entries(PLUMB_WEIGHTS).map(([file, weight]) => '@font-face{font-family:\'Plumb\';src:'
    + `url('/fonts/plumb-${file}-webfont.woff2') format('woff2');font-weight:${weight};font-style:normal;`
    + 'font-display:swap}'),
  '@font-face{font-family:\'Plumb Fallback\';src:local(\'Arial\'),local(\'Arimo\'),local(\'Liberation Sans\');'
    + 'font-weight:400 500;size-adjust:98.22%;ascent-override:94.38%;descent-override:25.05%;line-gap-override:0%}',
  '@font-face{font-family:\'Plumb Fallback\';src:local(\'Arial Bold\'),local(\'Arial-BoldMT\'),local(\'Arimo Bold\'),'
    + 'local(\'Liberation Sans Bold\');font-weight:600 900;size-adjust:94.51%;ascent-override:98.09%;'
    + 'descent-override:22.85%;line-gap-override:0%}',
].join('');

const CONTENT_PAGES = [
  '/', '/news', '/news/**', '/articles', '/articles/**', '/solutions', '/solutions/**',
  '/video', '/video-education', '/partners', '/jobs', '/integrators',
];
const SHOP_PAGES = ['/catalog', '/catalog/**', '/product/**'];
// the pages of app/pages/[slug].vue, one by one: a pattern for them would also take /ru/order or
// /ru/login, which need the visitor's cookies
const textPages = (locale: string) => readdirSync(join(projectRoot, 'content', locale, 'pages'))
  .filter((file) => file.endsWith('.md'))
  .map((file) => `/${file.slice(0, -3)}`);

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // not in dev, where edits would not show for 10 minutes
  $production: {
    nitro: {
      // Nothing on these pages depends on the visitor, so one cached render serves everyone (it is
      // made without the visitor's cookies; the browser loads the session and the basket itself,
      // app/plugins/session.ts). Pages of the shop show prices and stock: a minute.
      routeRules: Object.fromEntries(['ru', 'en'].flatMap((locale) => [
        ...[...CONTENT_PAGES, ...textPages(locale)].map((path) => [`/${locale}${path}`, { swr: 600 }]),
        ...SHOP_PAGES.map((path) => [`/${locale}${path}`, { swr: 60 }]),
      ])),
    },
  },
  ssr: true,
  experimental: {
    payloadExtraction: false,
  },
  runtimeConfig: {
    // API gateway (api_v2)
    apiUrl: process.env.NUXT_API_URL,
    // for local development only, see README
    shopImagesUrl: process.env.NUXT_SHOP_IMAGES_URL ?? '',
    public: {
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
        // after image-path-transformer: reads the files of the paths it rewrote
        '~~/modules/content-transformers/image-sizes',
      ],
    },
    experimental: {
      // node:sqlite of the Node.js runtime instead of the native better-sqlite3 addon: the
      // server bundle is built once and shipped in a multi-arch image (Dockerfile).
      sqliteConnector: 'native',
    },
  },
  // its CSS comes with the map (app/components/Map.vue), not on every page
  leaflet: { injectCss: false },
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
      // Inline rather than a stylesheet: no request before the text can be drawn, and Vite does not
      // re-insert it after load in dev (bundled CSS did, and the fonts flashed).
      style: [{ innerHTML: fontFaces }],
      link: [
        {
          rel: 'icon',
          type: 'image/png',
          href: '/img/favicon.png',
        },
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
      // cache-control of the converted pictures: a minute by default, so a browser asked for each
      // one again on every visit. Content pictures change rarely and keep their names when they do.
      maxAge: 60 * 60 * 24 * 7,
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
      // 80: a preview at 100 weighed about twice as much and looked the same
      preview: {
        modifiers: {
          width: 400,
          quality: 80,
          fit: 'inside',
          format: 'webp',
        },
      },
      fullWidthPreview: {
        modifiers: {
          width: 1168,
          quality: 80,
          format: 'webp',
        },
      },
      fullWidthGalleryPreview: {
        modifiers: {
          width: 320,
          quality: 80,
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
    // ignores it).
    autoImport: false,
    // With autoImport off the module's plugin registers every PrimeVue directive globally, and they
    // all land in the bundle of every page. v-tooltip, the only one used, is imported where needed.
    directives: {
      exclude: '*',
    },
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
    // .gz and .br next to the files of .output/public; the server picks one by Accept-Encoding
    compressPublicAssets: true,
    routeRules: {
      // the font files keep their names when they change (no hash): a month, not a year
      '/fonts/**': { headers: { 'cache-control': 'public, max-age=2592000' } },
      '/.well-known/appspecific/**': {
        headers: { 'cache-control': 'max-age=31536000' },
        redirect: { to: '/', statusCode: 404 },
      },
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
