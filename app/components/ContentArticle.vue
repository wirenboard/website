<script lang="ts" setup>
const props = defineProps<{ section: 'articles' | 'solutions' }>();

const { t, locale } = useI18n();
const route = useRoute();
const { data } = await useLocalizedData(`/${props.section}/${route.params.slug}`, { withoutUrl: true });

if (!data.value) {
  throw createError({
    statusCode: 404,
    statusMessage: `Page not found: ${route.path}`,
  });
}

useContentHead(data);
useHead({
  link: [{ rel: 'alternate', type: 'application/rss+xml', title: t(`feed.${props.section}`), href: `/${locale.value}/${props.section}/rss.xml` }],
});
</script>

<template>
  <PageHeading :title="data!.title" :breadcrumbs="[{ label: t(`list.${section}`), to: `/${section}` }]" />
  <article class="contentArticle page-content">
    <ContentRenderer :value="data!" />
    <p class="contentArticle-author">
      <template v-if="section === 'articles'">{{ data!.author || t('team') }}, </template>
      <time :datetime="data!.date">{{ longDate(data!.date, locale) }}</time>
    </p>
  </article>
</template>

<style>
.contentArticle h1,
.contentArticle h2,
.contentArticle h3,
.contentArticle h4 {
  font-weight: bold;
  color: var(--heading-color);
}

.contentArticle h1 a,
.contentArticle h2 a,
.contentArticle h3 a,
.contentArticle h4 a {
  color: inherit;
}

.contentArticle h1 {
  font-size: 32px;
  margin-bottom: 16px;
  line-height: 1.25;
}

.contentArticle h2 {
  font-size: 27px;
  margin-top: 36px;
  margin-bottom: 12px;
  line-height: 1.3;
}

.contentArticle h3 {
  font-size: 21px;
  margin-top: 28px;
  margin-bottom: 8px;
  line-height: 1.35;
}

.contentArticle h4 {
  margin-top: 20px;
  margin-bottom: 6px;
}

.contentArticle ul,
.contentArticle ol {
  margin-top: 0;
  padding-left: 1.2em;
}

.contentArticle p + ul,
.contentArticle p + ol {
  margin-top: -0.3em;
}

.contentArticle table {
  border-collapse: collapse;
  border: none !important;
  width: 100%;
}

.contentArticle td,
.contentArticle th {
  border: 1px solid var(--border-color);
  padding: 6px 10px;
  font-size: 15px;
}

.contentArticle tr:first-child td,
.contentArticle tr:first-child th {
  border-top: none !important;
}

.contentArticle tr:last-child td,
.contentArticle tr:last-child th {
  border-bottom: none !important;
}

.contentArticle td:first-child,
.contentArticle th:first-child {
  border-left: none !important;
}

.contentArticle td:last-child,
.contentArticle th:last-child {
  border-right: none !important;
}

.contentArticle th {
  background: var(--gray-color);
  font-weight: bold;
}

.contentArticle td:empty,
.contentArticle th:empty {
  padding: 0;
}

.contentArticle blockquote {
  margin: 1.5em 0;
  padding: 16px 20px;
  border-left: 5px solid var(--link-color);
  background: var(--gray-color);
  border-radius: 0 8px 8px 0;
  font-style: italic;
  color: var(--text-color);
  overflow: hidden;
}

.contentArticle blockquote p {
  margin: 0;
}

.contentArticle blockquote p strong {
  font-style: normal;
}

.contentArticle-author {
  text-align: right;
  color: var(--text-secondary-color);
  margin-top: 48px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
  font-size: 16px;
}
</style>

<i18n>
{
  "ru": {
    "team": "Команда Wiren Board",
    "list": {
      "articles": "Статьи",
      "solutions": "Примеры использования"
    },
    "feed": {
      "articles": "Статьи Wiren Board",
      "solutions": "Примеры использования Wiren Board"
    }
  },
  "en": {
    "team": "Wiren Board team",
    "list": {
      "articles": "Articles",
      "solutions": "Solutions"
    },
    "feed": {
      "articles": "Wiren Board articles",
      "solutions": "Wiren Board solutions"
    }
  }
}
</i18n>
