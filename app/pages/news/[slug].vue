<script lang="ts" setup>
import 'dayjs/locale/ru';
import { newsIdOf, newsPath, truncateText } from '#shared/seo';
import { useNewsItem, useNewsViewCounter } from '~/api/news';

const { t, locale } = useI18n();
const route = useRoute();

const slug = String(route.params.slug);
const id = newsIdOf(slug);

if (id === null) {
  throw createError({ statusCode: 404, statusMessage: `Page not found: ${route.path}` });
}

const { data: news, error } = await useNewsItem(id);

if (error.value?.statusCode === 404 || (!error.value && !news.value)) {
  throw createError({ statusCode: 404, statusMessage: `Page not found: ${route.path}` });
}
if (error.value || !news.value) {
  throw createError({ statusCode: 502, statusMessage: 'The news item is not available' });
}

const item = news.value;

const countView = await useNewsViewCounter(id);
onMounted(() => countView());

// The id finds the news: an old alias or the other locale gets a 301 to the current address.
const canonical = `/${item.language}${newsPath(item)}`;
if (canonical !== route.path) {
  await navigateTo(canonical, { redirectCode: 301 });
}

// The shop's editor leaves zero-width spaces at the start of texts.
const plainText = (html: string) => html
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ')
  .replace(/[\u200B-\u200D\uFEFF]/g, '')
  .trim();

usePageSeo({
  title: item.seoTitle || item.title,
  description: plainText(item.seoDescription || item.snippet || item.content),
  image: item.ogImage ?? undefined,
  type: 'article',
});

useHead({
  link: [{ rel: 'alternate', type: 'application/rss+xml', title: t('feed'), href: `/${locale.value}/news/rss.xml` }],
});

useSeoMeta({
  articlePublishedTime: newsMoment(item.date).format(),
  articleModifiedTime: newsMoment(item.updated).format(),
});

useSchemaOrg([
  defineArticle({
    '@type': 'NewsArticle',
    headline: truncateText(item.title, 110),
    datePublished: newsMoment(item.date).format(),
    dateModified: newsMoment(item.updated).format(),
    image: item.ogImage ?? undefined,
  }),
]);

</script>

<template>
  <PageHeading :title="t('news')" :breadcrumbs="[{ label: t('news'), to: '/news' }]" :page-name="news!.title" />
  <article class="newsItem" :lang="news!.language !== locale ? news!.language : undefined">
    <header class="newsItem-heading">
      <time class="newsItem-date" :datetime="newsMoment(news!.date).format()">{{ locale === 'ru' ? newsMoment(news!.date).locale('ru').format('D MMMM YYYY') : newsMoment(news!.date).format('MMM D, YYYY') }}</time>
      <h1 class="newsItem-title">{{ news!.title }}</h1>
    </header>
    <div class="newsItem-holder">
      <div class="newsItem-content">
        <div v-if="news!.image" class="newsItem-image">
          <img
            :src="news!.image.url"
            :width="news!.image.width ?? undefined"
            :height="news!.image.height ?? undefined"
            :alt="news!.title"
            fetchpriority="high"
          />
        </div>
        <!-- purified by the shop on save -->
        <div class="newsItem-text" v-html="news!.content" />
      </div>
      <aside v-if="news!.related.length" class="newsItem-related" :aria-label="t('otherNews')">
        <NewsCard v-for="other in news!.related" :key="other.id" :item="other" />
      </aside>
    </div>
  </article>
</template>

<style scoped>
.newsItem-heading {
  margin-bottom: 42px;
}

.newsItem-date {
  display: block;
  font-size: 16px;
  line-height: 24px;
  color: #000;
}

.newsItem-title {
  margin: 0;
  font-size: 40px;
  line-height: 56px;
  font-weight: 700;
  color: #000;
}

.newsItem-holder {
  display: flex;
  gap: 32px;
  align-items: flex-start;
}

.newsItem-content {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 18px;
  line-height: 24px;
  color: #7a7a7a;
}

.newsItem-image {
  margin-bottom: 27px;
  text-align: center;
}

.newsItem-image img,
.newsItem-text :deep(img) {
  max-width: 100%;
  height: auto;
}

.newsItem-text :deep(p) {
  margin: 27px 0;
}

.newsItem-text :deep(iframe) {
  max-width: 100%;
}

.newsItem-related {
  display: grid;
  gap: 38px;
  flex: 0 0 335px;
}

@media (max-width: 1023px) {
  .newsItem-holder {
    flex-direction: column;
  }

  .newsItem-related {
    flex-basis: auto;
    width: 100%;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 38px 32px;
  }
}

@media (max-width: 767px) {
  .newsItem-title {
    font-size: 28px;
    line-height: 32px;
  }

  .newsItem-related {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

<i18n>
{
  "ru": {
    "news": "Новости",
    "otherNews": "Другие новости",
    "feed": "Новости Wiren Board (RSS)"
  },
  "en": {
    "news": "News",
    "otherNews": "Other news",
    "feed": "Wiren Board News (RSS)"
  }
}
</i18n>
