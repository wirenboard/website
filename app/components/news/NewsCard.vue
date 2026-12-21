<script setup lang="ts">
import { newsPath } from '#shared/seo';
import type { NewsListItem, NewsRow } from '#shared/types';

const props = withDefaults(
  defineProps<{
    item: NewsRow | NewsListItem;
    withSnippet?: boolean;
    featured?: boolean;
    level?: 2 | 3;
    sizes?: string;
  }>(),
  { level: 2, sizes: '(max-width: 599px) calc(100vw - 40px), (max-width: 1023px) 50vw, 368px' },
);

const FEATURED_SIZES = '(max-width: 1023px) calc(100vw - 40px), 768px';

const localePath = useLocalePath();
const { locale } = useI18n();

const to = computed(() => localePath(newsPath(props.item)));
const date = computed(() => newsDate(props.item.created, locale.value));
const snippet = computed(() => (props.withSnippet && 'snippet' in props.item ? props.item.snippet : ''));
</script>

<template>
  <article class="newsCard" :class="{ 'newsCard--featured': featured }">
    <div class="newsCard-image">
      <picture v-if="item.preview">
        <source type="image/webp" :srcset="widthSrcset(item.preview.srcset_webp)" :sizes="featured ? FEATURED_SIZES : sizes" />
        <img
          :src="item.preview.src"
          :srcset="widthSrcset(item.preview.srcset_jpg)"
          :sizes="featured ? FEATURED_SIZES : sizes"
          alt=""
          :loading="featured ? 'eager' : 'lazy'"
          :fetchpriority="featured ? 'high' : undefined"
          decoding="async"
        />
      </picture>
    </div>
    <div class="newsCard-body">
      <time class="newsCard-date" :datetime="date.iso">{{ date.text }}</time>
      <component :is="`h${level}`" class="newsCard-title">
        <NuxtLink :to="to" class="newsCard-link">{{ item.title }}</NuxtLink>
      </component>
      <div v-if="snippet" class="newsCard-snippet" v-html="snippet" />
    </div>
  </article>
</template>

<style scoped>
.newsCard {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--card-border-color);
  border-radius: 12px;
  overflow: hidden;
  background: #fff;
  box-shadow: var(--card-shadow);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.newsCard:hover {
  box-shadow: var(--card-shadow-hover);
  transform: translateY(-2px);
}

.newsCard-image {
  aspect-ratio: 15 / 8;
  overflow: hidden;
  background: var(--gray-color);
}

.newsCard-image picture {
  display: contents;
}

.newsCard-image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  transition: transform 0.3s ease;
}

.newsCard:hover .newsCard-image img {
  transform: scale(1.03);
}

.newsCard-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  padding: 20px 24px 24px;
}

.newsCard-date {
  font-size: 14px;
  line-height: 20px;
  color: var(--text-secondary-color);
}

.newsCard-title {
  margin: 0;
  font-size: 20px;
  line-height: 28px;
  font-weight: 700;
  color: var(--heading-color);
  overflow-wrap: anywhere;
  transition: color 0.15s ease;
}

.newsCard:hover .newsCard-title {
  color: var(--primary-color);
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

.newsCard-link:focus-visible {
  outline: none;
}

.newsCard:has(.newsCard-link:focus-visible) {
  outline: 2px solid var(--primary-color);
  outline-offset: 2px;
}

.newsCard-snippet {
  display: -webkit-box;
  overflow: hidden;
  font-size: 16px;
  line-height: 24px;
  color: var(--text-color);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.newsCard-snippet :deep(p) {
  display: inline;
  margin: 0;
}

.newsCard-snippet :deep(p + p)::before {
  content: ' ';
}

.newsCard-snippet :deep(strong),
.newsCard-snippet :deep(b) {
  font-weight: inherit;
}

.newsCard-snippet :deep(a) {
  position: relative;
  z-index: 1;
}

.newsCard--featured .newsCard-body {
  gap: 12px;
  padding: 28px 32px 32px;
}

.newsCard--featured .newsCard-title {
  font-size: 30px;
  line-height: 38px;
}

.newsCard--featured .newsCard-snippet {
  font-size: 18px;
  line-height: 28px;
}

@media (max-width: 767px) {
  .newsCard--featured .newsCard-body {
    padding: 20px 24px 24px;
  }

  .newsCard--featured .newsCard-title {
    font-size: 24px;
    line-height: 32px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .newsCard,
  .newsCard-image img {
    transition: none;
  }

  .newsCard:hover,
  .newsCard:hover .newsCard-image img {
    transform: none;
  }
}
</style>
