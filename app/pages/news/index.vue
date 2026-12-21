<script lang="ts" setup>
import { useNewsList } from '~/api/news';

const { t, locale } = useI18n();
const route = useRoute();

definePageMeta({
  key: (route) => route.fullPath,
  scrollToTop: true,
});

const rawPage = route.query.page;
const page = typeof rawPage === 'string' && /^\d+$/.test(rawPage) ? Number(rawPage) : rawPage === undefined ? 1 : NaN;

if (!Number.isInteger(page) || page < 1) {
  throw createError({ statusCode: 404, statusMessage: `Page not found: ${route.fullPath}` });
}

const PER_PAGE = 18;

const { data, error } = await useNewsList(page, PER_PAGE);

if (error.value || !data.value) {
  throw createError({ statusCode: 502, statusMessage: 'News are not available' });
}

const { pages: pageCount } = data.value.pagination;

if (page > 1 && page > pageCount) {
  throw createError({ statusCode: 404, statusMessage: `Page not found: ${route.fullPath}` });
}

useHead({
  link: [{ rel: 'alternate', type: 'application/rss+xml', title: t('feed'), href: `/${locale.value}/news/rss.xml` }],
});

usePageSeo({
  title: page > 1 ? t('titlePage', { page }) : t('title'),
  description: t('description'),
});
</script>

<template>
  <PageHeading :title="t('title')" />
  <div class="news">
    <div v-if="data!.news.length" class="news-list">
      <LazyNewsCard hydrate-on-visible
        v-for="(item, index) in data!.news"
        :key="item.id"
        :item="item"
        :featured="page === 1 && index === 0"
        :class="{ 'news-featured': page === 1 && index === 0 }"
        with-snippet
      />
    </div>
    <p v-else class="news-empty">{{ t('empty') }}</p>
    <Pagination :page="page" :page-count="pageCount" />
  </div>
</template>

<style scoped>
.news-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 32px;
}

.news-featured {
  grid-column: span 2;
  grid-row: span 2;
}

@media (max-width: 1023px) {
  .news-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
  }

  .news-featured {
    grid-row: auto;
  }
}

@media (max-width: 599px) {
  .news-list {
    grid-template-columns: minmax(0, 1fr);
  }

  .news-featured {
    grid-column: auto;
  }
}

.news :deep(.pagination) {
  margin-top: 48px;
}
</style>

<i18n>
{
  "ru": {
    "title": "Новости",
    "titlePage": "Новости, страница {page}",
    "description": "Новости Wiren Board: новые контроллеры и модули, обновления программного обеспечения, интеграции, выставки и мероприятия.",
    "empty": "Новостей пока нет.",
    "feed": "Новости Wiren Board (RSS)"
  },
  "en": {
    "title": "News",
    "titlePage": "News, page {page}",
    "description": "Wiren Board news: new controllers and modules, software updates, integrations, exhibitions and events.",
    "empty": "No news yet.",
    "feed": "Wiren Board News (RSS)"
  }
}
</i18n>
