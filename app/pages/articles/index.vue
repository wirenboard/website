<script lang="ts" setup>
import { categories } from '#shared/article_categories';

const { t, locale } = useI18n();
const route = useRoute();

usePageSeo({
  title: t('title'),
  description: t('description'),
});
useHead({
  link: [{ rel: 'alternate', type: 'application/rss+xml', title: t('feed'), href: `/${locale.value}/articles/rss.xml` }],
});

const { data } = await useAsyncData(
  `articles:${locale.value}`,
  () => queryLocalizedSection('articles', locale.value, { withoutBody: true }).then(toArticleCards),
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
    "feed": "Статьи Wiren Board",
    "title": "Статьи",
    "description": "Статьи о проектировании, монтаже и программировании систем автоматизации на оборудовании Wiren Board: подбор оборудования, обучающие материалы, опыт пользователей."
  },
  "en": {
    "feed": "Wiren Board articles",
    "title": "Articles",
    "description": "Articles on designing, installing and programming automation systems based on Wiren Board equipment."
  }
}
</i18n>
