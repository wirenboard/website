<script setup lang="ts">
import vTooltip from 'primevue/tooltip';
import type { BasketItem, CatalogMoney } from '#shared/types';

const props = defineProps<{
  item: BasketItem;
  count: number;
  busy: boolean;
  flash?: boolean;
}>();

const emit = defineEmits<{
  count: [value: number];
  edit: [];
  remove: [];
  exchangeLeadTime: [value: boolean];
}>();

const { t, locale } = useI18n();
const { resolve } = useSiteLink();

const money = (value: CatalogMoney) => {
  const { value: amount, currency } = localPrice(value, locale.value);
  return formatPrice(amount, currency);
};
const plus = (a: CatalogMoney, b: CatalogMoney): CatalogMoney => ({ rub: a.rub + b.rub, usd: Math.round((a.usd + b.usd) * 100) / 100 });
const times = (a: CatalogMoney, n: number): CatalogMoney => ({ rub: a.rub * n, usd: Math.round(a.usd * n * 100) / 100 });

const productUrl = computed(() => (props.item.product.slug ? resolve(`/product/${props.item.product.slug.toLowerCase()}`) : undefined));

const retailUnit = computed(() => plus(props.item.retail_price, props.item.components_price));
const discounted = computed(() => props.item.retail_price.rub > props.item.price.rub);

const maxCount = computed(() => props.item.product.max_per_order || undefined);
const maxReached = computed(() => Boolean(maxCount.value && props.count >= maxCount.value));

const setCount = (value: number) => {
  let count = Math.max(1, Math.floor(value) || 1);
  if (maxCount.value) count = Math.min(count, maxCount.value);
  emit('count', count);
};

const stock = (entry: { in_stock: boolean; backorder: boolean; lead_time_days: number | null }) => {
  if (entry.in_stock) return null;
  if (entry.backorder) return { text: t('backorder', { n: entry.lead_time_days ?? 0 }), kind: 'backorder' };
  return { text: t('notAvailable'), kind: 'unavailable' };
};

const itemStock = computed(() => stock(props.item));

const brokenImages = reactive(new Set<string>());
const shows = (image: { src: string } | null) => Boolean(image && !brokenImages.has(image.src));
const noteId = computed(() => `basket-item-note-${props.item.id}`);
</script>

<template>
  <li :id="`basket-item-${item.id}`" class="basket-item" :class="{ 'basket-item_busy': busy, 'basket-item_flash': flash }">
    <div class="basket-item-image">
      <CatalogPicture
        v-if="shows(item.product.image)"
        :image="item.product.image!"
        alt=""
        @error.capture="brokenImages.add(item.product.image!.src)"
      />
    </div>

    <div class="basket-item-body">
      <div class="basket-item-head">
        <div class="basket-item-title">
          <NuxtLink v-if="productUrl" :to="productUrl" class="basket-item-name">{{ item.product.name }}</NuxtLink>
          <span v-else class="basket-item-name">{{ item.product.name }}</span>
          <BasketSku v-if="item.sku" :sku="item.sku" />
        </div>
        <button
          v-tooltip.top="t('removeTip')"
          type="button"
          class="basket-icon-btn basket-item-remove"
          :aria-label="t('remove', { name: item.product.name })"
          :aria-disabled="busy || undefined"
          @click="!busy && emit('remove')"
        >
          <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <ul v-if="item.options.length" class="basket-item-options">
        <li v-for="option in item.options" :key="option.option_id">
          <span class="basket-item-option-name">{{ option.name }}:</span> {{ option.value }}
        </li>
      </ul>

      <ul v-if="item.components.length" class="basket-item-components">
        <li v-for="component in item.components" :key="`${component.component_id}-${component.product_id}`" class="basket-component">
          <span class="basket-component-image">
            <CatalogPicture
              v-if="shows(component.image)"
              :image="component.image!"
              alt=""
              @error.capture="brokenImages.add(component.image!.src)"
            />
          </span>
          <span class="basket-component-text">
            <span class="basket-component-name">
              {{ component.name }}<template v-if="component.qty > 1">&nbsp;×&nbsp;{{ component.qty }}</template>
            </span>
            <BasketSku v-if="component.sku" :sku="component.sku" />
            <span
              v-if="stock(component)"
              class="basket-item-note"
              :class="`basket-item-note_${stock(component)!.kind}`"
            >{{ stock(component)!.text }}</span>
          </span>
          <span class="basket-component-price">{{ money(times(component.price, component.qty)) }}</span>
        </li>
      </ul>

      <p
        v-if="itemStock"
        class="basket-item-note"
        :class="`basket-item-note_${itemStock.kind}`"
      >{{ itemStock.text }}</p>

      <div v-if="item.discount" class="basket-item-discount">
        <span
          class="basket-item-discount-text"
          :class="{ 'basket-item-discount-text_off': !item.discount.applied }"
        >{{ item.discount.description }}</span>
        <label v-if="item.can_exchange_lead_time" class="basket-checkbox">
          <input
            type="checkbox"
            :checked="item.exchange_lead_time"
            :aria-disabled="busy || undefined"
            @click="busy && $event.preventDefault()"
            @change="emit('exchangeLeadTime', ($event.target as HTMLInputElement).checked)"
          >
          <span>{{ t('exchangeLeadTime') }}</span>
        </label>
      </div>

      <div class="basket-item-footer">

        <div class="basket-item-qty">
          <NumberInput
            :model-value="count"
            :min="1"
            :max="maxCount"
            :described-by="maxReached ? noteId : undefined"
            :decrease-label="t('decreaseQty', { name: item.product.name })"
            :increase-label="t('increaseQty', { name: item.product.name })"
            :input-label="t('qty', { name: item.product.name })"
            @increment="setCount(count + $event)"
            @update:model-value="setCount"
          />
          <span v-if="maxReached" :id="noteId" class="basket-item-note basket-item-note_warning">{{ t('maxPerOrder', { n: maxCount }) }}</span>
        </div>
        <button
          v-if="item.product.has_calculator"
          type="button"
          class="basket-link-btn"
          :aria-label="t('editLabel', { name: item.product.name })"
          :aria-disabled="busy || undefined"
          @click="!busy && emit('edit')"
        >
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="2.5" y="1.5" width="11" height="13" rx="1.5" stroke="currentColor" />
            <path d="M5 4.5h6M5 8h1M8 8h1M11 8h0M5 11h1M8 11h1M11 11h0" stroke="currentColor" stroke-linecap="round" />
          </svg>
          {{ t('edit') }}
        </button>

        <div class="basket-item-prices" :aria-busy="busy || undefined">
          <span v-if="discounted || item.count > 1" class="basket-item-unit">
            <s v-if="discounted" class="basket-item-old">{{ money(retailUnit) }}</s>
            {{ money(item.total_price) }}<template v-if="item.count > 1">&nbsp;×&nbsp;{{ item.count }}</template>
          </span>
          <span class="basket-item-sum">{{ money(item.sum) }}</span>
        </div>
      </div>
    </div>
  </li>
</template>

<i18n>
{
  "ru": {
    "remove": "Удалить «{name}» из корзины",
    "removeTip": "Удалить из корзины",
    "edit": "Изменить",
    "editLabel": "Изменить комплектацию «{name}»",
    "qty": "Количество «{name}»",
    "decreaseQty": "Уменьшить количество «{name}»",
    "increaseQty": "Увеличить количество «{name}»",
    "backorder": "Нет на складе, отгрузка до {n} рабочих дней",
    "notAvailable": "Нет в наличии",
    "maxPerOrder": "Максимум {n} шт. в заказе",
    "exchangeLeadTime": "Получить быстро, но без скидки"
  },
  "en": {
    "remove": "Remove \"{name}\" from the basket",
    "removeTip": "Remove from the basket",
    "edit": "Edit",
    "editLabel": "Edit the configuration of \"{name}\"",
    "qty": "Quantity of \"{name}\"",
    "decreaseQty": "Decrease the quantity of \"{name}\"",
    "increaseQty": "Increase the quantity of \"{name}\"",
    "backorder": "Not in stock, ships in up to {n} business days",
    "notAvailable": "Not available",
    "maxPerOrder": "Maximum {n} pcs. per order",
    "exchangeLeadTime": "Get quickly, but without a discount"
  }
}
</i18n>

<style>
.basket-item {
  display: flex;
  gap: 16px;
  padding: 20px 0;
  border-bottom: 1px solid var(--border-color, #dcdcdc);
}

.basket-item_flash {
  animation: basket-item-flash 1.6s ease-out;
}

@keyframes basket-item-flash {
  0%, 30% { background: #eaf5de; }
  100% { background: transparent; }
}

@media (prefers-reduced-motion: reduce) {
  .basket-item_flash {
    animation: none;
    background: #eaf5de;
  }
}

.basket-item:last-child {
  border-bottom: none;
}

.basket-item_busy .basket-item-prices {
  opacity: 0.45;
  transition-delay: 0.2s;
}

.basket-item-image {
  flex-shrink: 0;
  width: 80px;
  height: 80px;
}

.basket-item-image img,
.basket-component-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 8px;
}

.basket-item-body {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.basket-item-head {
  display: flex;
  align-items: flex-start;
  gap: 4px;
}

.basket-item-title {
  margin-right: 8px;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.basket-item-name {
  align-self: flex-start;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--text-strong-color, #000);
  text-decoration: none;
}

a.basket-item-name:hover {
  color: var(--primary-color, #5cb300);
  text-decoration: underline;
}


.basket-icon-btn {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--text-muted-color, #6b6b6b);
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.basket-icon-btn svg {
  width: 12px;
  height: 12px;
}

.basket-icon-btn:hover:not(:disabled):not([aria-disabled="true"]) {
  background: var(--gray-color, #f0f0f0);
  color: var(--danger-color, #f0001c);
}

.basket-icon-btn:focus-visible,
.basket-link-btn:focus-visible,
.basket-checkbox input:focus-visible {
  outline: 2px solid var(--focus-color, #448500);
  outline-offset: 2px;
}

.basket-item-options {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 14px;
  line-height: 1.45;
  color: var(--text-body-color, #4a4a4a);
}

.basket-item-option-name {
  color: var(--text-strong-color, #000);
}

.basket-item-components {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.basket-component {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border-radius: 8px;
  background: var(--gray-color, #f7f7f7);
  font-size: 14px;
}

.basket-component-image {
  display: flex;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
}

.basket-component-text {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.basket-component-name {
  color: var(--text-strong-color, #000);
}

.basket-component-price {
  flex-shrink: 0;
  white-space: nowrap;
  color: var(--text-body-color, #4a4a4a);
}

.basket-item-note {
  margin: 0;
  font-size: 14px;
  line-height: 1.4;
  color: var(--text-body-color, #4a4a4a);
}

.basket-item-note_warning {
  color: #cc0018;
  font-weight: 700;
}

.basket-item-note_unavailable {
  color: #cc0018;
  font-weight: 700;
}

.basket-item-note_backorder {
  align-self: flex-start;
  padding: 2px 8px;
  border-radius: 4px;
  background: #fff4d1;
  color: #7a4d00;
}

.basket-item-discount {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 16px;
  font-size: 14px;
}

.basket-item-discount-text {
  color: var(--primary-color-hover, #4d9900);
  font-weight: 700;
}

.basket-item-discount-text_off {
  color: var(--text-muted-color, #6b6b6b);
  text-decoration: line-through;
  font-weight: 400;
}

.basket-checkbox {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--text-strong-color, #000);
  cursor: pointer;
}

.basket-checkbox input {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--primary-color, #5cb300);
  cursor: pointer;
}

.basket-item-footer {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-top: 4px;
}

.basket-link-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border: 1px solid var(--border-color, #dcdcdc);
  border-radius: 999px;
  background: #fff;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 14px;
  color: var(--text-strong-color, #000);
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.basket-link-btn svg {
  width: 16px;
  height: 16px;
}

.basket-link-btn:hover:not(:disabled):not([aria-disabled="true"]) {
  border-color: var(--primary-color, #5cb300);
  color: var(--primary-color-hover, #4d9900);
}

.basket-item-qty {
  display: flex;
  align-items: center;
  gap: 8px;
}

.basket-item-prices {
  position: relative;
  margin-left: auto;
  transition: opacity 0.15s ease;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  white-space: nowrap;
}

.basket-item-unit {
  position: absolute;
  right: 0;
  bottom: 100%;
  font-size: 14px;
  color: var(--text-body-color, #4a4a4a);
}

.basket-item-old {
  margin-right: 4px;
}

.basket-item-sum {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-strong-color, #000);
}

.basket-item-components {
  gap: 0;
  padding: 0 12px;
  border-radius: 8px;
  background: #fafafa;
}

.basket-component {
  padding: 8px 0;
  border-radius: 0;
  background: none;
}

.basket-component + .basket-component {
  border-top: 1px solid #ececec;
}

.basket-component-image {
  width: 32px;
  height: 32px;
}

@media (max-width: 600px) {
  .basket-item-image {
    width: 56px;
    height: 56px;
  }

  .basket-item-name {
    font-size: 16px;
  }
}
</style>
