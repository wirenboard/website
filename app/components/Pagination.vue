<script setup lang="ts">
const props = defineProps<{ page: number; pageCount: number }>();

const { t } = useI18n();
const route = useRoute();

const VISIBLE = 5;

const pages = computed(() => {
  const count = Math.min(VISIBLE, props.pageCount);
  const first = Math.min(Math.max(1, props.page - Math.floor(count / 2)), props.pageCount - count + 1);
  return Array.from({ length: count }, (_, i) => first + i);
});

const linkTo = (page: number) => ({
  path: route.path,
  // the first page without ?page, as its canonical address
  query: { ...route.query, page: page > 1 ? String(page) : undefined },
});
</script>

<template>
  <nav v-if="pageCount > 1" class="pagination" :aria-label="t('pages')">
    <NuxtLink v-if="page > 1" :to="linkTo(page - 1)" class="pagination-item" rel="prev" :aria-label="t('previous')">«</NuxtLink>
    <span v-else class="pagination-item pagination-item--disabled" aria-hidden="true">«</span>

    <template v-for="number in pages" :key="number">
      <span v-if="number === page" class="pagination-item pagination-item--current" aria-current="page">{{ number }}</span>
      <NuxtLink v-else :to="linkTo(number)" class="pagination-item">{{ number }}</NuxtLink>
    </template>

    <NuxtLink v-if="page < pageCount" :to="linkTo(page + 1)" class="pagination-item" rel="next" :aria-label="t('next')">»</NuxtLink>
    <span v-else class="pagination-item pagination-item--disabled" aria-hidden="true">»</span>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  flex-wrap: wrap;
  margin: 20px 0;
  font-size: 14px;
  line-height: 20px;
}

.pagination-item {
  min-width: 41px;
  margin-left: -1px;
  padding: 6px 16px;
  border: 1px solid var(--border-color);
  text-align: center;
  color: var(--primary-color);
  background: #fff;
}

a.pagination-item:hover {
  text-decoration: none;
  background: var(--gray-color);
}

.pagination-item--current {
  position: relative;
  border-color: var(--primary-color);
  color: #fff;
  background: var(--primary-color);
}

.pagination-item--disabled {
  color: var(--site-muted-color);
}
</style>

<i18n>
{
  "ru": {
    "pages": "Страницы",
    "previous": "Предыдущая страница",
    "next": "Следующая страница"
  },
  "en": {
    "pages": "Pages",
    "previous": "Previous page",
    "next": "Next page"
  }
}
</i18n>
