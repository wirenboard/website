<script lang="ts" setup>
import { useCatalogCategories } from '~/api/catalog';

const { t } = useI18n();
const { resolve } = useSiteLink();

const { data: categories } = await useCatalogCategories();

usePageSeo({ title: t('title'), description: t('description') });

defineOptions({
  name: 'Catalog',
});

const search = reactive(useCatalogSearch());

const stripAndTruncate = (html: string | null, maxLength = 500) => {
  if (!html) return '';
  const text = html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).replace(/\s+\S*$/, '')}...`;
};
</script>

<template>
  <PageHeading :title="t('title')" flush />
  <div class="catalog">
    <CatalogCategoryNav
      v-if="categories"
      v-model:search-query="search.query"
      :searching="search.pending"
      :categories="categories"
    />

    <CatalogSearchResults
      v-if="search.results"
      :pending="search.pending"
      :results="search.results"
    />

    <div v-else class="catalog-categories">
      <NuxtLink
        v-for="cat in categories"
        :key="cat.id"
        :to="resolve(`/catalog/${cat.slug}`)"
        class="catalog-categoryCard"
      >
        <div class="catalog-categoryInfo">
          <h2>{{ cat.name }}</h2>
          <div class="catalog-categoryDesc">{{ stripAndTruncate(cat.description) }}</div>
          <span class="catalog-categoryLink">
            {{ t('viewProducts') }}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M6 3l5 5-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
        </div>
        <div class="catalog-categoryImg">
          <CatalogPicture v-if="cat.image" :image="cat.image" :alt="cat.name" />
        </div>
      </NuxtLink>
    </div>
  </div>
</template>

<style scoped>
.catalog-categories {
  display: flex;
  flex-direction: column;
}

.catalog-categoryCard {
  display: flex;
  align-items: flex-start;
  gap: 40px;
  padding: 40px 32px;
  border-bottom: 1px solid var(--border-color);
  text-decoration: none;
  color: inherit;
  background: #f9f9f9;
  margin-bottom: 16px;
}

.catalog-categoryCard:hover {
  background-color: #f4f4f4;
}

.catalog-categoryCard:nth-child(even) {
  flex-direction: row-reverse;
}

.catalog-categoryInfo {
  flex: 1;
  min-width: 0;
}

.catalog-categoryInfo h2 {
  margin: 0 0 16px;
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
  text-transform: uppercase;
  color: var(--text-color);
}

.catalog-categoryDesc {
  font-size: 15px;
  line-height: 1.7;
  color: #555;
  margin-bottom: 20px;
}

.catalog-categoryLink {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 500;
  color: var(--primary-color);
}

.catalog-categoryCard:hover .catalog-categoryLink {
  text-decoration: underline;
}

.catalog-categoryImg {
  flex-shrink: 0;
  width: 340px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.catalog-categoryImg :deep(img) {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
  object-fit: contain;
}

@media (max-width: 768px) {
  .catalog-categoryCard {
    flex-direction: column-reverse;
    gap: 16px;
    padding: 24px 16px;
  }

  .catalog-categoryImg {
    width: 100%;
    max-width: 300px;
  }

  .catalog-categoryInfo h2 {
    font-size: 22px;
  }
}
</style>

<i18n>
{
  "ru": {
    "title": "Каталог продукции",
    "description": "Wiren Board — оборудование и программное обеспечение для автоматизации, диспетчеризации и мониторинга. Программируемые контроллеры, модули ввода-вывода и датчики.",
    "viewProducts": "Смотреть товары группы"
  },
  "en": {
    "title": "Product Catalog",
    "description": "Wiren Board — hardware and software for automation, dispatching and monitoring. Programmable controllers, I/O modules and sensors.",
    "viewProducts": "View products"
  }
}
</i18n>
