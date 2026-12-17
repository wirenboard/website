<script lang="ts" setup>
import { usePricelist } from '~/api/catalog';

const { t, locale } = useI18n();
const { resolve } = useSiteLink();

usePageSeo({
  title: t('title'),
  description: t('description'),
});

const { data: pricelist } = await usePricelist();

if (!pricelist.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Price list is not available',
  });
}

defineOptions({
  name: 'Pricelist',
});
</script>

<template>
  <PageHeading :title="t('title')" />
  <div class="pricelist">
    <div v-for="category in pricelist?.categories" :key="category.name" class="pricelist-category">
      <h3 class="pricelist-categoryTitle">{{ category.name }}</h3>

      <table class="pricelist-table">
        <thead>
          <tr>
            <th colspan="2">{{ t('fieldName') }}</th>
            <th class="pricelist-colSku">{{ t('fieldSku') }}</th>
            <th class="pricelist-colPrice">{{ t('fieldPrice') }}</th>
          </tr>
        </thead>
        <tbody v-for="(product, index) in category.products" :key="product.slug ?? index">
          <template v-if="product.type === 'detailed'">
            <tr>
              <td colspan="4" class="pricelist-productHeading">
                {{ product.short_desc }}
                <NuxtLink v-if="product.slug" :to="resolve(`/product/${product.slug}`)">{{ product.name }}</NuxtLink>
                <template v-else>{{ product.name }}</template>
              </td>
            </tr>
            <tr>
              <td colspan="2">{{ t('baseConfig') }}</td>
              <td class="pricelist-colSku">{{ product.sku }}</td>
              <td class="pricelist-colPrice">
                <PricelistPrice v-if="product.price" :money="product.price" />
                <template v-else>-</template>
              </td>
            </tr>

            <template v-if="product.options.length">
              <tr>
                <td colspan="4" class="pricelist-sectionHeading">{{ t('options') }}</td>
              </tr>
              <template v-for="option in product.options" :key="option.name">
                <tr v-for="(value, i) in option.values" :key="value.name">
                  <td v-if="i === 0" :rowspan="option.values.length">{{ option.name }}</td>
                  <td colspan="2">{{ value.name }}</td>
                  <td class="pricelist-colPrice">
                    <template v-if="value.price.rub">{{ value.price.rub > 0 ? '+' : '−' }}<PricelistPrice :money="value.price" /></template>
                    <template v-else>-</template>
                  </td>
                </tr>
              </template>
            </template>

            <template v-if="product.sets.length">
              <tr>
                <td colspan="4" class="pricelist-sectionHeading">{{ t('standardSets') }}</td>
              </tr>
              <tr v-for="set in product.sets" :key="set.sku ?? set.name">
                <td colspan="2">
                  {{ set.name }}
                  <br v-if="set.options.length" />
                  <template v-for="opt in set.options" :key="opt.name">{{ opt.name }}: {{ opt.value }}<br /></template>
                </td>
                <td class="pricelist-colSku">{{ set.sku }}</td>
                <td class="pricelist-colPrice"><PricelistPrice :money="set.price" /></td>
              </tr>
            </template>
          </template>

          <tr v-else>
            <td colspan="2">
              {{ product.short_desc }}
              <NuxtLink v-if="product.slug" :to="resolve(`/product/${product.slug}`)">{{ product.name }}</NuxtLink>
              <template v-else>{{ product.name }}</template>
            </td>
            <td class="pricelist-colSku">{{ product.sku }}</td>
            <td class="pricelist-colPrice">
              <PricelistPrice v-if="product.price" :money="product.price" />
              <template v-else>-</template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <a :href="`/api/catalog/pricelist.xlsx?locale=${locale}`" class="pricelist-exportLink" download>{{ t('export') }}</a>
  </div>
</template>

<style>
.pricelist-categoryTitle {
  margin-top: 40px;
}

.pricelist-categoryTitle:first-child {
  margin-top: 0;
}

.pricelist-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 40px;
}

.pricelist-table th,
.pricelist-table td {
  border: 1px solid var(--border-color);
  padding: 6px 10px;
  text-align: left;
  vertical-align: top;
  font-size: 16px;
}

.pricelist-table th {
  font-size: 14px;
  background: var(--gray-color);
}

.pricelist-table .pricelist-colSku,
.pricelist-table .pricelist-colPrice {
  text-align: center;
}

.pricelist-table th.pricelist-colSku {
  width: 180px;
}

.pricelist-table th.pricelist-colPrice {
  width: 160px;
}

.pricelist-productHeading,
.pricelist-sectionHeading {
  text-align: center !important;
  background: var(--gray-color);
}

.pricelist-sectionHeading {
  font-weight: bold;
}

.pricelist-exportLink {
  display: inline-block;
  color: var(--link-color);
}
</style>

<i18n>
{
  "ru": {
    "title": "Прайс-лист",
    "description": "Актуальные розничные цены на контроллеры, модули расширения, датчики и другое оборудование Wiren Board с артикулами и опциями.",
    "fieldName": "Название",
    "fieldSku": "Артикул",
    "fieldPrice": "Цена",
    "baseConfig": "Базовая конфигурация",
    "options": "Опции",
    "standardSets": "Стандартные конфигурации",
    "export": "Скачать прайс-лист в Excel"
  },
  "en": {
    "title": "Price list",
    "description": "Current retail prices for Wiren Board controllers, extension modules, sensors and other devices, with SKUs and options.",
    "fieldName": "Name",
    "fieldSku": "SKU",
    "fieldPrice": "Price",
    "baseConfig": "Base configuration",
    "options": "Options",
    "standardSets": "Standard configurations",
    "export": "Download as Excel file"
  }
}
</i18n>
