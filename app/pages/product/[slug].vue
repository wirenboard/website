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

const productTitle = computed(() =>
  [product.value?.short_desc, product.value?.name].filter(Boolean).join(' ') || data.value!.article);
const image = computed(() => contentImagePath(locale.value, 'catalog', data.value!.cover));

provide(contentTitleKey, productTitle);

usePageSeo({
  title: productTitle,
  // the meta description of the content, the shop subtitle, the first paragraph of the text
  description: () => data.value!.metaDescription || product.value?.subtitle || firstParagraph(data.value!.body),
  image,
  type: 'product',
});

const offerPrice = computed(() => {
  const price = product.value?.price;
  if (!price?.rub) return undefined;
  const { value, currency } = localPrice(price, locale.value);
  return { price: value, priceCurrency: currency };
});

useSchemaOrg([
  defineProduct(computed(() => ({
    name: productTitle.value,
    sku: data.value!.article,
    brand: { '@type': 'Brand' as const, name: 'Wiren Board' },
    image: image.value || undefined,
    description: data.value!.metaDescription || undefined,
    offers: product.value && offerPrice.value
      ? [{
          ...offerPrice.value,
          availability: product.value.discontinued ? 'Discontinued' as const : product.value.can_order ? 'InStock' as const : 'OutOfStock' as const,
        }]
      : undefined,
  }))),
]);
</script>

<template>
  <ContentRenderer v-if="data" :value="data" />
</template>
