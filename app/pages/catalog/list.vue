<script lang="ts" setup>
import { useCatalog } from '~/api/catalog';

const { t } = useI18n();
const { resolve } = useSiteLink();

const { data: catalog } = await useCatalog();

if (!catalog.value) {
  throw createError({
    statusCode: 503,
    statusMessage: 'Catalog is not available',
  });
}

usePageSeo({ title: t('title'), description: t('description') });

defineOptions({
  name: 'CatalogList',
});

const search = reactive(useCatalogSearch());
</script>

<template>
  <PageHeading :title="t('title')" flush />
  <div class="catalogList">
    <CatalogCategoryNav
      v-if="catalog"
      v-model:search-query="search.query"
      :searching="search.pending"
      :categories="catalog.categories"
      view-mode="list"
    />

    <CatalogSearchResults
      v-if="search.results"
      :pending="search.pending"
      :results="search.results"
    />

    <template v-else>
      <div
        v-for="category in catalog?.categories"
        :id="`category-${category.slug}`"
        :key="category.id"
        class="catalogList-section"
      >
        <div class="catalogList-header">
          <div v-if="category.image" class="catalogList-headerImg">
            <CatalogPicture :image="category.image" :alt="category.name" />
          </div>
          <div class="catalogList-headerInfo">
            <h2>
              <NuxtLink :to="resolve(`/catalog/${category.slug}`)">{{ category.name }}</NuxtLink>
            </h2>
            <div class="catalogList-headerDesc" v-html="category.description"></div>
          </div>
        </div>
        <div class="catalogList-products">
          <LazyCatalogProductCard hydrate-on-visible
                                  v-for="product in category.products"
                                  :key="product.id"
                                  :product="product"
          />
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.catalogList-section {
  margin-bottom: 48px;
}

.catalogList-header {
  background: #f7f7f7;
  border-radius: 4px;
  padding: 40px;
  margin-bottom: 0;
  overflow: hidden;
}

.catalogList-headerImg {
  float: right;
  width: 40%;
  max-width: 480px;
  padding-left: 24px;
  padding-bottom: 16px;
}

.catalogList-headerImg :deep(img) {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
  object-fit: contain;
}

.catalogList-headerInfo h2 {
  margin: 0 0 16px;
  font-size: 28px;
  font-weight: 700;
  text-transform: uppercase;
}

.catalogList-headerInfo h2 a {
  color: var(--text-color);
  text-decoration: none;
}

.catalogList-headerInfo h2 a:hover {
  color: var(--primary-color);
}

.catalogList-headerDesc {
  font-size: 18px;
  line-height: 24px;
  color: #757575;
}

.catalogList-headerDesc :deep(img) {
  max-width: 100%;
  height: auto;
}

.catalogList-headerDesc :deep(a) {
  color: var(--primary-color);
  text-decoration: underline;
}

.catalogList-headerDesc :deep(u) {
  text-decoration: none;
}

.catalogList-products {
  border-top: 1px solid var(--border-color);
}

@media (max-width: 767px) {
  .catalogList-header {
    padding: 24px;
  }

  .catalogList-headerImg {
    display: none;
  }

  .catalogList-headerInfo h2 {
    font-size: 22px;
  }
}
</style>

<i18n>
{
  "ru": {
    "title": "Каталог продукции",
    "description": "Wiren Board — оборудование и программное обеспечение для автоматизации, диспетчеризации и мониторинга. Программируемые контроллеры, модули ввода-вывода и датчики."
  },
  "en": {
    "title": "Product Catalog",
    "description": "Wiren Board — hardware and software for automation, dispatching and monitoring. Programmable controllers, I/O modules and sensors."
  }
}
</i18n>
