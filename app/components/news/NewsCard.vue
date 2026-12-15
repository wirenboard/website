<script setup lang="ts">
import 'dayjs/locale/ru';
import { newsPath } from '#shared/seo';
import type { NewsListItem } from '#shared/types';

const props = withDefaults(defineProps<{ item: NewsListItem; withSnippet?: boolean; level?: 2 | 3 }>(), { level: 2 });

const localePath = useLocalePath();
const { locale } = useI18n();

const to = computed(() => localePath(newsPath(props.item)));
</script>

<template>
  <article class="newsCard">
    <time class="newsCard-date" :datetime="newsMoment(item.date).format()">{{ locale === 'ru' ? newsMoment(item.date).locale('ru').format('D MMMM YYYY') : newsMoment(item.date).format('MMM D, YYYY') }}</time>
    <component :is="`h${level}`" class="newsCard-title">
      <NuxtLink :to="to" class="newsCard-link">{{ item.title }}</NuxtLink>
    </component>
    <div v-if="item.preview" class="newsCard-image">
      <img
        :src="item.preview.url"
        :srcset="`${item.preview.urlSmall} 400w, ${item.preview.url} 800w`"
        sizes="(max-width: 599px) calc(100vw - 40px), (max-width: 1023px) 50vw, 368px"
        :width="item.preview.width ?? undefined"
        :height="item.preview.height ?? undefined"
        :alt="item.title"
        loading="lazy"
        decoding="async"
      />
    </div>
    <!-- purified by the shop on save -->
    <div v-if="withSnippet && item.snippet" class="newsCard-snippet" v-html="item.snippet" />
  </article>
</template>

<style scoped>
.newsCard {
  position: relative;
  border-top: 4px solid #000;
  padding-top: 28px;
  font-size: 16px;
  line-height: 24px;
  color: #7a7a7a;
}

.newsCard-date {
  display: block;
  margin-bottom: 15px;
  color: #000;
}

.newsCard-title {
  margin: 0 0 25px;
  font-size: 22px;
  line-height: 24px;
  font-weight: 700;
  color: #000;
}

.newsCard-link {
  color: inherit !important;
  text-decoration: none !important;
}

.newsCard-link::after {
  content: '';
  position: absolute;
  inset: 0;
}

.newsCard:hover .newsCard-title {
  color: var(--primary-color);
}

.newsCard-link:focus-visible {
  outline: none;
}

.newsCard:has(.newsCard-link:focus-visible) {
  outline: 2px solid var(--primary-color);
  outline-offset: 4px;
}

.newsCard-image {
  margin-bottom: 17px;
  text-align: center;
}

.newsCard-image img {
  max-width: 100%;
  height: auto;
  vertical-align: top;
}

.newsCard-snippet :deep(p) {
  margin: 0;
}

/* above the card-wide link of the title, or they could not be clicked */
.newsCard-snippet :deep(a) {
  position: relative;
  z-index: 1;
}
</style>
