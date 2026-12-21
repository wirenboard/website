<script setup lang="ts">
import type { CatalogMoney, CatalogProduct } from '#shared/types';

const props = defineProps<{
  product: CatalogProduct;
  imageLoading?: 'lazy' | 'eager';
}>();

const { t, locale } = useI18n();
const { resolve } = useSiteLink();
const { open: openCalculator } = useCalculator();
const { add: addToBasket, adding, error: addError } = useAddToBasket();

const productUrl = computed(() => (props.product.slug ? resolve(`/product/${props.product.slug.toLowerCase()}`) : undefined));

const title = computed(() => [props.product.short_desc, props.product.name].filter(Boolean).join(' '));

const prices = computed(() => {
  const { product } = props;
  const range = product.has_price_range && product.price_min.rub !== product.price_max.rub;
  const rows: { label?: 'priceFrom' | 'priceTo'; money: CatalogMoney }[] = range
    ? [{ label: 'priceFrom', money: product.price_min }, { label: 'priceTo', money: product.price_max }]
    : product.has_calculator ? [{ label: 'priceFrom', money: product.price_min }] : [{ money: product.price }];
  return rows.map((row) => ({ label: row.label, price: localPrice(row.money, locale.value) }));
});
</script>

<template>
  <div class="productCard" :class="{ 'productCard--linked': productUrl }">
    <div class="productCard-img">
      <CatalogPicture v-if="product.image" :image="product.image" :alt="title" :loading="imageLoading" />
    </div>
    <div class="productCard-content">
      <div class="productCard-info">
        <div class="productCard-title">
          <NuxtLink v-if="productUrl" :to="productUrl" class="productCard-link">{{ title }}</NuxtLink>
          <template v-else>{{ title }}</template>
        </div>
        <div v-if="product.description" class="productCard-desc" v-html="product.description"></div>
        <div v-if="product.discontinued" class="productCard-discontinued">
          <i18n-t keypath="discontinued">
            <template #link>
              <NuxtLink :to="resolve('/contacts')">{{ t('contactUs') }}</NuxtLink>
            </template>
          </i18n-t>
        </div>
      </div>
      <div class="productCard-purchase">
        <div class="productCard-purchaseInner">
          <template v-if="product.discontinued">
            <div class="productCard-availability productCard-notAvailable">
              {{ t('notAvailable') }}
            </div>
          </template>
          <template v-else>
            <div class="productCard-availability">
              <template v-if="!product.stock.available && !product.stock.reserve">
                {{ product.stock.production_time_days > 0 ? t('backorder', { days: product.stock.production_time_days }) : t('notAvailable') }}
              </template>
              <template v-else>
                {{ t('available', { count: product.stock.available }) }}
                <template v-if="product.stock.available < 10 && product.stock.reserve">,
                  {{ t('reserve', { count: product.stock.reserve }) }}
                </template>
              </template>
            </div>

            <div class="productCard-price" :class="{ 'productCard-price--range': prices.length > 1 }">
              <template v-for="(row, index) in prices" :key="index">
                <br v-if="index">
                <span v-if="row.label" class="productCard-priceFrom">{{ t(row.label) }}&nbsp;</span>
                <span class="productCard-priceValue">
                  <template v-if="row.price.currency === 'EUR'">
                    <span class="productCard-currency">€</span><strong>{{ formatAmount(row.price.value, 'EUR') }}</strong>
                  </template>
                  <template v-else>
                    <strong>{{ formatAmount(row.price.value, 'RUB') }}</strong>&nbsp;<span class="productCard-currency">₽</span>
                  </template>
                </span>
              </template>
            </div>
            <div class="productCard-buyBtn">
              <button
                v-if="product.has_calculator"
                type="button"
                class="productCard-btn"
                @click="openCalculator({ sku: product.sku })"
              >
                {{ t('openCalc') }}
              </button>
              <BasketAddButton
                v-else
                class="productCard-btn"
                :busy="adding"
                :disabled="!product.can_order"
                @click="addToBasket(product.id)"
              >
                {{ t('buy') }}
              </BasketAddButton>
              <p v-if="addError" class="productCard-error" role="alert">{{ addError }}</p>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.productCard {
  position: relative;
  display: flex;
  align-items: flex-start;
  padding: 24px 0;
  border-bottom: 1px solid #e2e2e2;
  font-size: 18px;
  line-height: 24px;
  color: #757575;
}

.productCard:last-child {
  border-bottom: 0;
}

.productCard-img {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 120px;
  height: 120px;
  margin-right: 24px;
}

.productCard-img :deep(img) {
  display: block;
  max-width: 100%;
  max-height: 120px;
}

.productCard-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: 1;
  min-width: 0;
}

.productCard-info {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.productCard-title {
  margin: 0 0 16px;
  font-size: 20px;
  font-weight: 700;
}

.productCard-title {
  color: #000;
}

.productCard-link {
  color: inherit;
  text-decoration: none;
  transition: color 0.2s linear;
}

.productCard-link::after {
  content: '';
  position: absolute;
  inset: 0;
}

.productCard--linked:hover .productCard-link,
.productCard-link:focus-visible {
  color: #5cb300;
}

/* the whole card is the link, so the focus lights up the whole card; the shadows widen it past the text */
.productCard-link:focus-visible {
  outline: none;
}

.productCard:has(.productCard-link:focus-visible) {
  background: #f2f2f2;
  box-shadow: -16px 0 0 #f2f2f2, 16px 0 0 #f2f2f2;
}

.productCard-desc :deep(a),
.productCard-discontinued a {
  position: relative;
  z-index: 1;
}

.productCard-desc :deep(p) {
  margin: 0;
}

.productCard-discontinued {
  margin-top: 15px;
  color: red;
}

.productCard-discontinued a {
  color: red;
  text-decoration: underline;
}

.productCard-purchase {
  flex: 0 0 264px;
  white-space: nowrap;
}

.productCard-purchaseInner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.productCard-availability {
  max-width: 240px;
  margin-left: 24px;
  font-size: 16px;
  font-weight: 700;
  white-space: normal;
}

.productCard-price {
  margin-left: 24px;
  color: #000;
  white-space: nowrap;
}

.productCard-currency {
  font-family: 'PT Sans', sans-serif;
}

.productCard-buyBtn {
  width: 240px;
  margin-left: 24px;
}

.productCard-error {
  margin: 8px 0 0;
  font-size: 14px;
  line-height: 1.3;
  color: var(--danger-color);
}

.productCard-btn {
  position: relative;
  z-index: 1;
  width: 100%;
  min-width: 102px;
  padding: 8px 16px;
  border: 0;
  border-radius: 2px;
  background-color: #5cb300;
  color: #fff;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 16px;
  font-weight: 700;
  line-height: 24px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  cursor: pointer;
}

.productCard-btn::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background-color: #000;
  opacity: 0;
  transition: opacity 0.2s linear;
}

.productCard-btn:hover::before {
  opacity: 0.1;
}

.productCard-btn:disabled {
  background-color: #aeaeae;
  cursor: default;
}

.productCard-btn:disabled::before {
  display: none;
}

@media (max-width: 1023px) {
  .productCard-buyBtn {
    margin-left: 16px;
  }
}

@media (max-width: 767px) {
  .productCard {
    display: block;
    padding: 16px 0;
    font-size: 15px;
    line-height: 19px;
  }

  .productCard-img {
    width: 72px;
    height: 72px;
    margin: 0 0 12px;
  }

  .productCard-img :deep(img) {
    max-height: 72px;
  }

  .productCard-content {
    display: block;
  }

  .productCard-title {
    margin: 0 0 8px;
    font-size: 16px;
    font-weight: 400;
    line-height: 24px;
  }

  .productCard-purchase {
    padding-top: 8px;
  }

  .productCard-purchaseInner {
    gap: 0;
  }

  .productCard-availability {
    flex-basis: 100%;
    max-width: none;
    margin: 0 0 10px;
    font-size: 15px;
  }

  .productCard-price {
    min-width: 72px;
    margin: 0;
    line-height: 24px;
  }

  .productCard-priceFrom {
    font-size: 12px;
  }

  .productCard-buyBtn {
    margin-left: 16px;
  }

  .productCard-btn {
    min-width: 96px;
    font-size: 15px;
    letter-spacing: 1px;
  }
}
</style>

<i18n>
{
  "ru": {
    "priceFrom": "от",
    "priceTo": "до",
    "buy": "Добавить в заказ",
    "openCalc": "Посмотреть опции",
    "available": "На складе {count} шт.",
    "reserve": "ещё {count} шт. в резерве",
    "backorder": "Под заказ до {days} рабочих дней",
    "notAvailable": "Нет в наличии",
    "discontinued": "Товар снят с продажи, чтобы заказать — {link}",
    "contactUs": "свяжитесь с нами"
  },
  "en": {
    "priceFrom": "from",
    "priceTo": "to",
    "buy": "Add to basket",
    "openCalc": "View options",
    "available": "In stock {count} pcs.",
    "reserve": "{count} pcs. more in reserve",
    "backorder": "On order up to {days} business days",
    "notAvailable": "Not available",
    "discontinued": "Product is no longer available to order — {link}",
    "contactUs": "contact us"
  }
}
</i18n>
