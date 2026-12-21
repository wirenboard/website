<script lang="ts" setup>
import { categories } from '#shared/solution_categories';

const { t, locale } = useI18n();
const route = useRoute();

usePageSeo({
  title: t('title'),
  description: t('description'),
});
useHead({
  link: [{ rel: 'alternate', type: 'application/rss+xml', title: t('feed'), href: `/${locale.value}/solutions/rss.xml` }],
});

const { data } = await useAsyncData(
  `solutions:${locale.value}`,
  () => queryLocalizedSection('solutions', locale.value, { withoutBody: true }).then(toArticleCards),
);

if (!data.value?.length) {
  throw createError({
    statusCode: 404,
    statusMessage: `Page not found: ${route.path}`,
  });
}
</script>

<template>
  <PageHeading :title="t('title')" />
  <div class="page-content">
    <ContentListing :items="data!" :categories="categories" />
  </div>
</template>

<i18n>
{
  "ru": {
    "feed": "Примеры использования Wiren Board",
    "title": "Примеры использования",
    "description": "Примеры внедрения оборудования Wiren Board: автоматизация и мониторинг магазинов, ресторанов, офисов, многоквартирных домов, серверных и промышленных объектов."
  },
  "en": {
    "feed": "Wiren Board solutions",
    "title": "Solutions",
    "description": "Case studies of Wiren Board deployments: automation and monitoring of shops, restaurants, offices, apartment buildings, server rooms and industrial sites."
  }
}
</i18n>
