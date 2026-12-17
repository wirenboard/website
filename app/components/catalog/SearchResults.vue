<script setup lang="ts">
import nothingFound from '~/assets/illustrations/nothing-found.svg?url';
import type { CatalogProduct } from '#shared/types';

defineProps<{
  pending: boolean;
  results: CatalogProduct[];
}>();

const { t } = useI18n();
</script>

<template>
  <div class="catalogSearch-announce" aria-live="polite">
    {{ pending ? '' : results.length ? t('found', { count: results.length }) : t('noResults') }}
  </div>
  <div v-if="results.length === 0" class="catalogSearch-status" aria-hidden="true">
    <template v-if="!pending">
      <img :src="nothingFound" class="catalogSearch-illustration" alt="" width="280" height="187">
      {{ t('noResults') }}
    </template>
  </div>
  <div v-else class="catalogSearch-results" :aria-busy="pending">
    <CatalogProductCard v-for="product in results" :key="product.id" :product="product" />
  </div>
</template>

<style scoped>
.catalogSearch-announce {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.catalogSearch-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 40px 0;
  font-size: 18px;
  color: #666;
  text-align: center;
}

.catalogSearch-illustration {
  width: 280px;
  max-width: 100%;
  height: auto;
}
</style>

<i18n>
{
  "ru": {
    "noResults": "По вашему запросу ничего не найдено",
    "found": "Найдено товаров: {count}"
  },
  "en": {
    "noResults": "No results found",
    "found": "Products found: {count}"
  }
}
</i18n>
