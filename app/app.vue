<script setup lang="ts">
import { absoluteUrl, DEFAULT_LOCALE, LOCALE_COOKIE, localizedPath, OG_LOCALES, type SiteLocale, splitLocale } from '#shared/seo';

// Head tags every page has. Tags a page knows itself (title, description, image) come from
// usePageSeo / useContentHead in the page.
const { t, locale } = useI18n();
const route = useRoute();
const { siteUrl } = useRuntimeConfig().public;
const pageLocales = useState<string[]>('page-locales', () => []);

const pagePath = computed(() => splitLocale(route.path).path);
const isHome = computed(() => pagePath.value === '');
const url = (path: string) => absoluteUrl(siteUrl, path || '/');
// ?page=N of a list is a page of its own for search engines
const listPage = computed(() => {
  const page = route.query.page;
  return typeof page === 'string' && /^\d+$/.test(page) && Number(page) > 1 ? Number(page) : null;
});
// The address of the page as it should be, whatever form it was opened by.
const canonicalPath = computed(() => {
  const path = localizedPath(locale.value, pagePath.value);
  return listPage.value ? `${path}?page=${listPage.value}` : path;
});

// hreflang only between the versions that exist (app/middleware/pageLocales.global.ts);
// x-default is the root for the home (it picks the language) and the Russian version otherwise.
const alternates = computed(() => {
  // page 3 of one language's list is not page 3 of the other's
  if (pageLocales.value.length < 2 || listPage.value) return [];
  const xDefault = isHome.value ? '/' : localizedPath(DEFAULT_LOCALE, pagePath.value);
  return [
    ...pageLocales.value.map((code) => ({ rel: 'alternate' as const, hreflang: code, href: url(localizedPath(code, pagePath.value)) })),
    { rel: 'alternate' as const, hreflang: 'x-default', href: url(xDefault) },
  ];
});

const contacts = computed(() => siteContacts(locale.value));
const { requested: calculatorRequested } = useCalculator();
const { requested: basketRequested } = useBasket();

useHead({
  // the page language for screen readers, hyphenation and translators
  htmlAttrs: { lang: locale },
  // "<page title> – Wiren Board", the home page has a title of its own
  titleTemplate: (title) => {
    if (isHome.value || !title) return t('homeTitle');
    return /wiren\s*board$/i.test(title) ? title : `${title} – Wiren Board`;
  },
  link: () => [{ rel: 'canonical', href: url(canonicalPath.value) }, ...alternates.value],
});

// JSON-LD (nuxt-schema-org): the organization, the site and the page. Pages add their own
// entities to the same graph: breadcrumbs (PageHeading), Article (useContentHead), Product.
useSchemaOrg([
  defineOrganization(computed(() => ({
    name: 'Wiren Board',
    // search engines want a square logo; og-image.png is a wide banner
    logo: '/img/favicon.png',
    foundingDate: '2013',
    email: contacts.value.email,
    // all the phones: JSON-LD allows a list, the types of schema-org only one
    telephone: contacts.value.phones.map((phone) => phone.href.replace(/^tel:/, '')) as unknown as string,
    sameAs: contacts.value.socials.map((social) => social.href),
    address: organizationAddress(locale.value),
    contactPoint: organizationContactPoints(locale.value, contacts.value),
  }))),
  defineWebSite({ name: 'Wiren Board' }),
  defineWebPage(),
]);

useSeoMeta({
  ogSiteName: 'Wiren Board',
  ogTitle: () => (isHome.value ? t('homeTitle') : undefined),
  ogUrl: () => url(canonicalPath.value),
  ogLocale: () => OG_LOCALES[locale.value as SiteLocale],
  ogLocaleAlternate: () => {
    const others = pageLocales.value.filter((code) => code !== locale.value).map((code) => OG_LOCALES[code as SiteLocale]);
    return others.length ? others : undefined;
  },
});

// The root / sends visitors to the language they used last (server/middleware/0.canonical-url.ts).
const localeCookie = useCookie(LOCALE_COOKIE, { maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
watch(locale, (value) => {
  if (import.meta.client) localeCookie.value = value;
}, { immediate: true });
</script>

<template>
  <NuxtLoadingIndicator color="var(--primary-color)" :height="3" />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <LazyCalculator v-if="calculatorRequested" />
  <LazyBasket v-if="basketRequested" />
</template>

<i18n>
{
  "ru": {
    "homeTitle": "Wiren Board — контроллеры для автоматизации зданий и умного дома"
  },
  "en": {
    "homeTitle": "Wiren Board — controllers for building automation and smart homes"
  }
}
</i18n>
