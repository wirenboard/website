import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = dirname(fileURLToPath(import.meta.url));
const contentAssetsPublicDir = join(projectRoot, 'node_modules', 'nuxt-content-assets', 'cache', 'public');
const projectPublicDir = fileURLToPath(new URL('./public', import.meta.url));

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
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
  runtimeConfig: {
    apiUrl: process.env.NUXT_API_URL,
    siteLogin: process.env.NUXT_SITE_LOGIN,
    sitePassword: process.env.NUXT_SITE_PASSWORD,
    // WB-2026-015: server-only shared secret for the internal product endpoint.
    // Deliberately NOT under `public` — it must never be shipped to the browser.
    internalApiKey: process.env.NUXT_INTERNAL_API_KEY,
    public: {
      apiUrl: process.env.NUXT_API_URL,
      siteLogin: process.env.NUXT_SITE_LOGIN,
      sitePassword: process.env.NUXT_SITE_PASSWORD,
      dadataKey: process.env.NUXT_PUBLIC_DADATA_KEY,
      yaMapKey: process.env.NUXT_PUBLIC_YA_MAP_KEY,
      cartoApiKey: process.env.NUXT_PUBLIC_CARTO_API_KEY,
    },
  },
  devtools: { enabled: false },
  css: [
    '~/assets/css/variables.css',
    '~/assets/css/globals.css',
    '~/assets/css/fonts.css',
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
  ],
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
    strategy: 'prefix_and_default',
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
    },
    devProxy: {
      '/api': {
        target: process.env.NUXT_API_URL,
        changeOrigin: true,
      },
    },
  },
});
