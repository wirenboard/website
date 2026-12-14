<script setup lang="ts">
import type { NuxtError } from '#app';

// Replaces app.vue when a page fails (404 included): the same layout, a title of its own, and
// kept out of search results.
const props = defineProps<{ error: NuxtError }>();

const { t, locale } = useI18n();
const { resolve } = useSiteLink();
const homePath = computed(() => resolve('/'));

// The error text is for developers only.
const isDev = import.meta.dev;

const notFound = computed(() => props.error.statusCode === 404);
const title = computed(() => (notFound.value ? t('notFoundTitle') : t('errorTitle')));

useHead({
  htmlAttrs: { lang: locale },
  title: () => `${title.value} – Wiren Board`,
});
useRobotsRule(false);
</script>

<template>
  <NuxtLayout>
    <PageHeading :title="title" />
    <p>{{ notFound ? t('notFoundText') : t('errorText') }}</p>
    <p><NuxtLink :to="homePath">{{ t('home') }}</NuxtLink></p>
    <pre v-if="isDev && !notFound && error.message" class="errorPage-details">{{ error.message }}</pre>
  </NuxtLayout>
</template>

<style scoped>
.errorPage-details {
  overflow: auto;
  padding: 16px;
  background: var(--gray-color);
  font-size: 14px;
}
</style>

<i18n>
{
  "ru": {
    "notFoundTitle": "Страница не найдена",
    "notFoundText": "Такой страницы нет: возможно, она переехала или адрес набран с ошибкой.",
    "errorTitle": "Ошибка на сайте",
    "errorText": "Что-то пошло не так. Попробуйте обновить страницу чуть позже.",
    "home": "Перейти на главную"
  },
  "en": {
    "notFoundTitle": "Page not found",
    "notFoundText": "There is no such page: it may have moved, or the address has a typo.",
    "errorTitle": "Something went wrong",
    "errorText": "Please try reloading the page a bit later.",
    "home": "Go to the home page"
  }
}
</i18n>
