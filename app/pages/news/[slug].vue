<script lang="ts" setup>
import { newsIdOf, newsPath, truncateText } from '#shared/seo';
import { countNewsView, useNewsItem } from '~/api/news';

const { t, locale } = useI18n();
const route = useRoute();
const localePath = useLocalePath();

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

// Counted from the browser, not on SSR: the server render also serves crawlers.
onMounted(() => countNewsView(id).catch(() => {}));

// The id finds the news: an old alias or the other locale gets a 301 to the current address.
const canonical = `/${item.language ?? locale.value}${newsPath(item)}`;
if (canonical !== route.path) {
  await navigateTo(canonical, { redirectCode: 301 });
}

const plainText = (html: string) => html
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ')
  .replace(/[\u200B-\u200D\uFEFF]/g, '')
  .trim();

const published = newsDate(item.created, locale.value);

const IMAGE_SIZES = '(max-width: 839px) calc(100vw - 40px), 800px';
const NEIGHBOUR_SIZES = '(max-width: 479px) calc(100vw - 40px), (max-width: 1023px) 50vw, 274px';
const products = item.products.filter((product) => product.slug && product.name);

usePageSeo({
  title: item.seo_title || item.title,
  description: truncateText(plainText(item.seo_description || item.snippet || item.content)),
  image: item.image?.src,
  type: 'article',
});

useHead({
  link: [{ rel: 'alternate', type: 'application/rss+xml', title: t('feed'), href: `/${locale.value}/news/rss.xml` }],
});

useSeoMeta({
  articlePublishedTime: published.iso,
  articleModifiedTime: newsMoment(item.updated).format(),
});

useSchemaOrg([
  defineArticle({
    '@type': 'NewsArticle',
    headline: truncateText(item.title, 110),
    datePublished: published.iso,
    dateModified: newsMoment(item.updated).format(),
    image: item.image?.src,
  }),
]);
</script>

<template>
  <PageHeading :title="t('news')" :breadcrumbs="[{ label: t('news'), to: '/news' }]" :page-name="news!.title" />
  <article class="newsItem" :lang="news!.language && news!.language !== locale ? news!.language : undefined">
    <header class="newsItem-heading">
      <p class="newsItem-meta">
        <time :datetime="published.iso">{{ published.text }}</time>
        <span v-if="news!.views" class="newsItem-views">{{ t('views', news!.views) }}</span>
      </p>
      <h1 class="newsItem-title">{{ news!.title }}</h1>
    </header>
    <picture v-if="news!.image" class="newsItem-image">
      <source type="image/webp" :srcset="widthSrcset(news!.image.srcset_webp)" :sizes="IMAGE_SIZES" />
      <img
        :src="news!.image.src"
        :srcset="widthSrcset(news!.image.srcset_jpg)"
        :sizes="IMAGE_SIZES"
        alt=""
        fetchpriority="high"
      />
    </picture>
    <div class="newsItem-text" v-html="news!.content" />
    <section v-if="products.length" class="newsItem-products" :aria-label="t('products')">
      <h2 class="newsItem-productsTitle">{{ t('products') }}</h2>
      <ul class="newsItem-productList">
        <li v-for="product in products" :key="product.id">
          <NuxtLink :to="localePath(`/product/${product.slug}`)" class="newsItem-product">{{ product.name }}</NuxtLink>
        </li>
      </ul>
    </section>
  </article>
  <section v-if="news!.neighbours.length" class="newsMore">
    <div class="newsMore-heading">
      <h2 class="newsMore-title">{{ t('otherNews') }}</h2>
      <NuxtLink :to="localePath('/news')" class="newsMore-all">{{ t('allNews') }} →</NuxtLink>
    </div>
    <div class="newsMore-list" :style="{ '--columns': Math.max(3, news!.neighbours.length) }">
      <LazyNewsCard hydrate-on-visible v-for="other in news!.neighbours" :key="other.id" :item="other" :level="3" :sizes="NEIGHBOUR_SIZES" />
    </div>
  </section>
</template>

<style scoped>
.newsItem {
  max-width: 800px;
  margin: 0 auto;
}

.newsItem-heading {
  margin-bottom: 32px;
}

.newsItem-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  margin: 0 0 12px;
  font-size: 15px;
  line-height: 22px;
  color: var(--text-secondary-color);
}

.newsItem-views::before {
  content: '·';
  margin-right: 20px;
}

.newsItem-title {
  margin: 0;
  font-size: 42px;
  line-height: 52px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--heading-color);
  overflow-wrap: anywhere;
}

.newsItem-image {
  display: block;
  margin-bottom: 40px;
  border-radius: 16px;
  overflow: hidden;
  background: var(--gray-color);
}

.newsItem-image img {
  display: block;
  width: 100%;
  height: auto;
}

.newsItem-text {
  font-size: 18px;
  line-height: 30px;
  color: var(--text-color);
  overflow-wrap: break-word;
}

.newsItem-text > :deep(:first-child) {
  margin-top: 0;
}

.newsItem-text :deep(p) {
  margin: 0 0 20px;
}

.newsItem-text :deep(h2),
.newsItem-text :deep(h3),
.newsItem-text :deep(h4) {
  margin: 40px 0 16px;
  line-height: 1.3;
  color: var(--heading-color);
}

.newsItem-text :deep(h2) {
  font-size: 28px;
}

.newsItem-text :deep(h3) {
  font-size: 22px;
}

.newsItem-text :deep(strong),
.newsItem-text :deep(b) {
  color: var(--heading-color);
}

.newsItem-text :deep(ul),
.newsItem-text :deep(ol) {
  margin: 0 0 20px;
  padding-left: 1.4em;
}

.newsItem-text :deep(li) {
  margin-bottom: 8px;
}

.newsItem-text :deep(li::marker) {
  color: var(--primary-color);
}

.newsItem-text :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
}

.newsItem-text :deep(iframe) {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  margin: 32px 0;
  border: 0;
  border-radius: 12px;
}

.newsItem-text :deep(blockquote) {
  margin: 32px 0;
  padding: 4px 0 4px 24px;
  border-left: 4px solid var(--primary-color);
  color: var(--heading-color);
}

.newsItem-text :deep(table) {
  display: block;
  max-width: 100%;
  overflow-x: auto;
  border-collapse: collapse;
  font-size: 16px;
}

.newsItem-text :deep(td),
.newsItem-text :deep(th) {
  padding: 8px 12px;
  border: 1px solid var(--card-border-color);
}

.newsItem-products {
  margin-top: 40px;
  padding-top: 32px;
  border-top: 1px solid var(--card-border-color);
}

.newsItem-productsTitle {
  margin: 0 0 16px;
  font-size: 16px !important;
  line-height: 24px;
  font-weight: 700;
  color: var(--heading-color);
}

.newsItem-productList {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0;
  padding: 0 !important;
  list-style: none;
}

.newsItem-product {
  display: inline-block;
  padding: 8px 16px;
  border: 1px solid var(--card-border-color);
  border-radius: 999px;
  font-size: 15px;
  line-height: 22px;
  color: var(--heading-color) !important;
  background: #fff;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.newsItem-product:hover {
  border-color: var(--primary-color);
  color: var(--primary-color) !important;
  text-decoration: none !important;
}

.newsMore {
  margin-top: 80px;
  padding: 56px 0 64px;
  background: var(--gray-color);
  box-shadow: 0 0 0 100vmax var(--gray-color);
  clip-path: inset(0 -100vmax);
}

.newsMore-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 24px;
  margin-bottom: 28px;
}

.newsMore-title {
  margin: 0;
  font-size: 30px !important;
  line-height: 38px;
  color: var(--heading-color);
}

.newsMore-all {
  font-size: 16px;
  font-weight: 700;
}

.newsMore-list {
  display: grid;
  grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
  gap: 24px;
}

.newsMore-list :deep(.newsCard-title) {
  font-size: 17px;
  line-height: 24px;
}

.newsMore-list :deep(.newsCard-body) {
  padding: 16px 20px 20px;
}

@media (max-width: 1023px) {
  .newsMore-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 767px) {
  .newsItem-title {
    font-size: 30px;
    line-height: 38px;
  }

  .newsItem-image {
    margin-bottom: 28px;
    border-radius: 12px;
  }

  .newsItem-text {
    font-size: 17px;
    line-height: 28px;
  }

  .newsMore {
    margin-top: 56px;
    padding: 40px 0 48px;
  }
}

@media (max-width: 479px) {
  .newsMore-list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

<i18n>
{
  "ru": {
    "news": "Новости",
    "otherNews": "Другие новости",
    "allNews": "Все новости",
    "products": "Устройства в новости",
    "views": "{n} просмотр | {n} просмотра | {n} просмотров",
    "feed": "Новости Wiren Board (RSS)"
  },
  "en": {
    "news": "News",
    "otherNews": "Other news",
    "allNews": "All news",
    "products": "Devices in this news",
    "views": "{n} view | {n} views",
    "feed": "Wiren Board News (RSS)"
  }
}
</i18n>
