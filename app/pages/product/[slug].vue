<script lang="ts" setup>
import { contentImagePath, firstParagraph } from '#shared/seo';
import { contentTitleKey } from '~/composables/useContentHead';
import { useProduct } from '~/composables/useProduct';

const route = useRoute();
// Контентные файлы лежат с slug в нижнем регистре; артикулы в ссылках (в т.ч. старых/внешних)
// бывают в исходном регистре (WB-MCM8) — приводим перед точным поиском по пути.
const slug = String(route.params.slug).toLowerCase();
const { data } = await useLocalizedData(`/catalog/${slug}`);

if (!data.value) {
  throw createError({
    statusCode: 404,
    statusMessage: `Page not found: ${route.path}`,
  });
}

const { data: product } = await useProduct(data.value.article);

defineOptions({
  name: 'Product',
});

definePageMeta({
  key: (route) => route.fullPath,
});

const { locale } = useI18n();

// The type and name come from the shop; without them (the shop did not answer) the article from
// the content keeps the title from being empty.
const productTitle = computed(() =>
  [product.value?.type, product.value?.name].filter(Boolean).join(' ') || data.value!.article);
const image = computed(() => contentImagePath(locale.value, 'catalog', data.value!.cover));

provide(contentTitleKey, productTitle);

usePageSeo({
  title: productTitle,
  // the meta description of the content, the shop subtitle, the first paragraph of the text
  description: () => data.value!.metaDescription || product.value?.sub_title || firstParagraph(data.value!.body),
  image,
  type: 'product',
});

// JSON-LD Product; the offer only with a price from the shop
useSchemaOrg([
  defineProduct({
    name: productTitle,
    sku: () => data.value!.article,
    brand: { '@type': 'Brand', name: 'Wiren Board' },
    image: () => image.value || undefined,
    description: () => data.value!.metaDescription || undefined,
    offers: () => (product.value?.price
      ? [{
          price: product.value.price,
          priceCurrency: locale.value === 'ru' ? 'RUB' : 'EUR',
          availability: product.value.discontinued ? 'Discontinued' : product.value.can_order ? 'InStock' : 'OutOfStock',
        }]
      : undefined),
  }),
]);
</script>

<template>
  <ContentRenderer v-if="data" :value="data" />
  <NewsProductNews v-if="data" :article="data.article" />
  <ScrollTopButton />
</template>
