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
// The address of the page as it should be, whatever form it was opened by.
const canonicalPath = computed(() => localizedPath(locale.value, pagePath.value));

// hreflang only between the versions that exist (app/middleware/pageLocales.global.ts);
// x-default is the root for the home (it picks the language) and the Russian version otherwise.
const alternates = computed(() => {
  if (pageLocales.value.length < 2) return [];
  const xDefault = isHome.value ? '/' : localizedPath(DEFAULT_LOCALE, pagePath.value);
  return [
    ...pageLocales.value.map((code) => ({ rel: 'alternate', hreflang: code, href: url(localizedPath(code, pagePath.value)) })),
    { rel: 'alternate', hreflang: 'x-default', href: url(xDefault) },
  ];
});

const contacts = computed(() => siteContacts(locale.value));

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
  defineOrganization({
    name: 'Wiren Board',
    logo: '/img/og-image.png',
    email: () => contacts.value.email,
    telephone: () => contacts.value.phones.map((phone) => phone.href.replace(/^tel:/, '')),
    sameAs: () => contacts.value.socials.map((social) => social.href),
  }),
  defineWebSite({ name: 'Wiren Board' }),
  defineWebPage(),
]);

useSeoMeta({
  ogSiteName: 'Wiren Board',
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
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<i18n>
{
  "ru": {
    "homeTitle": "Wiren Board – решения для автоматизации"
  },
  "en": {
    "homeTitle": "Wiren Board – automation solutions"
  }
}
</i18n>
