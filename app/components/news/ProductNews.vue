<script setup lang="ts">
import { useProductNews } from '~/api/news';

const props = defineProps<{ article: string }>();

const LIMIT = 3;

const { t } = useI18n();

const { data } = await useProductNews(props.article, LIMIT);
</script>

<template>
  <section v-if="data?.items.length" class="productNews" aria-labelledby="product-news-title">
    <h2 id="product-news-title" class="productNews-title">{{ t('title') }}</h2>
    <div class="productNews-list">
      <NewsCard v-for="item in data.items" :key="item.id" :item="item" :level="3" />
    </div>
  </section>
</template>

<style scoped>
.productNews {
  margin-top: 64px;
}

.productNews-title {
  margin: 0 0 32px;
  font-size: 27px;
  color: var(--heading-color);
}

.productNews-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 38px 32px;
}

@media (max-width: 1023px) {
  .productNews-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 599px) {
  .productNews-list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

<i18n>
{
  "ru": { "title": "Новости о товаре" },
  "en": { "title": "Product news" }
}
</i18n>
