<script lang="ts" setup>
import { absoluteUrl } from '#shared/seo';
import { useCatalogCategories, useCatalogCategory } from '~/api/catalog';

const { t } = useI18n();
const route = useRoute();
const slug = String(route.params.slug);

const [{ data, error }, { data: categories }] = await Promise.all([useCatalogCategory(slug), useCatalogCategories()]);

if (!data.value) {
  const missing = !error.value || error.value.statusCode === 404;
  throw createError(missing
    ? { statusCode: 404, statusMessage: `Page not found: ${route.path}` }
    : { statusCode: 503, statusMessage: 'Catalog is not available' });
}

defineOptions({
  name: 'CatalogCategory',
});

definePageMeta({
  key: (route) => route.fullPath,
});

usePageSeo({
  title: () => data.value?.title || data.value?.name,
  description: () => data.value?.meta_description ?? undefined,
  image: () => data.value?.image?.src,
});
useHead({
  meta: [{ name: 'keywords', content: () => data.value?.meta_keywords || undefined }],
});

const { siteUrl } = useRuntimeConfig().public;
const { resolve } = useSiteLink();
useSchemaOrg([{
  '@type': 'ItemList',
  name: () => data.value?.title || data.value?.name,
  itemListElement: () => data.value?.products
    .filter((product) => product.slug)
    .map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: [product.short_desc, product.name].filter(Boolean).join(' '),
      url: absoluteUrl(siteUrl, resolve(`/product/${product.slug!.toLowerCase()}`)),
    })),
}]);

const search = reactive(useCatalogSearch());
</script>

<template>
  <PageHeading
    v-if="data"
    :title="data.title || data.name"
    :breadcrumbs="[{ label: t('catalog'), to: '/catalog' }]"
    flush
  />
  <div v-if="data" class="category">
    <CatalogCategoryNav
      v-model:search-query="search.query"
      :searching="search.pending"
      :categories="categories ?? []"
      :current-slug="slug"
    />

    <CatalogSearchResults
      v-if="search.results"
      :pending="search.pending"
      :results="search.results"
    />

    <template v-else>
      <div class="category-header">
        <div class="category-headerDesc" v-html="data.description"></div>
        <div v-if="data.image" class="category-headerImg">
          <CatalogPicture :image="data.image" :alt="data.name" loading="eager" />
        </div>
      </div>

      <div class="category-products">
        <LazyCatalogProductCard hydrate-on-visible
                                v-for="product in data.products"
                                :key="product.id"
                                :product="product"
                                image-loading="eager"
        />
      </div>
    </template>
  </div>
</template>

<style scoped>
.category-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 16px 0 40px;
  padding: 40px 0;
  border-radius: 4px;
  background-color: #f7f7f7;
  color: #4a4a4a;
  font-size: 18px;
  line-height: 24px;
}

.category-headerDesc {
  width: 50%;
  padding: 0 16px 0 40px;
}

.category-headerDesc :deep(p) {
  margin: 24px 0;
}

.category-headerDesc :deep(p:first-child) {
  margin-top: 0;
}

.category-headerDesc :deep(p:last-child) {
  margin-bottom: 0;
}

.category-headerDesc :deep(img) {
  max-width: 100%;
  height: auto;
}

.category-headerImg {
  width: 50%;
  padding: 0 40px 0 16px;
  text-align: center;
}

.category-headerImg :deep(img) {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
  object-fit: contain;
}

.category-products {
  margin: 40px 0;
}

@media (max-width: 1023px) {
  .category-headerDesc {
    width: 60%;
  }

  .category-headerImg {
    width: 40%;
  }

  .category-products {
    margin: 24px 0;
  }
}

@media (max-width: 767px) {
  .category-header {
    display: block;
    margin: 0 0 24px;
    padding: 16px 16px 24px;
    font-size: 16px;
  }

  .category-headerDesc {
    width: auto;
    padding: 0;
  }

  .category-headerDesc :deep(p) {
    margin: 16px 0;
  }

  .category-headerImg {
    display: none;
  }
}
</style>

<i18n>
{
  "ru": {
    "catalog": "Каталог продукции"
  },
  "en": {
    "catalog": "Product Catalog"
  }
}
</i18n>
