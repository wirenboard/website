<script setup lang="ts">
import type { CatalogMoney } from '#shared/types';
import { radioDomId, type Category, type CategoryItem } from '~/composables/useCalculatorCategories';

const props = defineProps<{
  category: Category;
  item: CategoryItem;
  qtyNoteId?: string;
}>();

defineEmits<{
  select: [];
  keydown: [event: KeyboardEvent];
  incrementQty: [delta: number];
  qtyInput: [value: number];
  jumpToCategory: [categoryId: string];
}>();

const { t, locale } = useI18n();

const priceText = (money: CatalogMoney) => {
  const { value, currency } = localPrice(money, locale.value);
  return `${value > 0 ? '+' : ''}${formatPrice(value, currency)}`;
};

const noteId = computed(() => `calculator-note-${props.category.id}-${props.item.key}`);

const hasImages = computed(() => props.category.items.some((other) => other.image));

const qtyMax = computed(() => {
  const { qtyMax: max, qtyTotal } = props.category;
  return max ? (props.item.qty ?? 0) + Math.max(0, max - qtyTotal) : undefined;
});
</script>

<template>
  <li
    class="calculator-card"
    :class="{
      'calculator-card_clickable': !category.multi && !item.disabled,
      'calculator-card_selected': item.selected,
      'calculator-card_disabled': item.disabled,
      'calculator-card_ghost': !item.id,
    }"
    :role="category.multi ? undefined : 'none'"
    @click="!item.disabled && $emit('select')"
  >
    <span
      :id="!category.multi ? radioDomId(category.id, item.key) : undefined"
      class="calculator-card-choice"
      :role="category.multi ? undefined : 'radio'"
      :aria-checked="category.multi ? undefined : item.selected"
      :aria-disabled="category.multi || !item.disabled ? undefined : true"
      :aria-describedby="item.note ? noteId : undefined"
      :tabindex="category.multi ? undefined : (item.selected ? 0 : -1)"
      @keydown="$emit('keydown', $event)"
    >
      <span
        v-if="!category.multi"
        class="calculator-check"
        :class="{ 'calculator-check_checked': item.selected }"
        aria-hidden="true"
      >
        <svg class="calculator-check-icon" viewBox="0 0 16 16" fill="none">
          <path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
      <span v-if="item.image" class="calculator-card-image">
        <CatalogPicture :image="item.image" alt="" />
      </span>
      <span v-else-if="hasImages" class="calculator-card-image" aria-hidden="true" />
      <span class="calculator-card-name">{{ item.name }}</span>
      <span v-if="item.price && !category.multi" class="calculator-card-price">{{ priceText(item.price) }}</span>
    </span>

    <span v-if="category.multi" class="calculator-qty-wrap" @click.stop>
      <span v-if="item.price" class="calculator-card-price">{{ priceText(item.price) }}</span>
      <NumberInput
        :model-value="item.qty ?? 0"
        :max="qtyMax"
        :described-by="qtyNoteId"
        :decrease-label="t('decreaseQty', { name: item.name })"
        :increase-label="t('increaseQty', { name: item.name })"
        :input-label="t('qtyFor', { name: item.name })"
        @increment="$emit('incrementQty', $event)"
        @update:model-value="$emit('qtyInput', $event)"
      />
    </span>

    <span v-if="item.url" class="calculator-info-wrap" @click.stop>
      <a
        :href="item.url"
        target="_blank"
        rel="noopener"
        class="calculator-info-btn"
        :aria-label="t('productPage', { name: item.name })"
      >?</a>
    </span>

    <button
      v-if="item.note && item.noteCategoryId"
      :id="noteId"
      type="button"
      class="calculator-conflict-note calculator-conflict-note_link"
      @click.stop="$emit('jumpToCategory', item.noteCategoryId)"
    >{{ item.note }}</button>
    <span v-else-if="item.note" :id="noteId" class="calculator-conflict-note">{{ item.note }}</span>
  </li>
</template>

<i18n>
{
  "ru": {
    "decreaseQty": "Уменьшить количество: {name}",
    "increaseQty": "Увеличить количество: {name}",
    "qtyFor": "Количество: {name}",
    "productPage": "Страница товара {name}, откроется в новой вкладке"
  },
  "en": {
    "decreaseQty": "Decrease quantity: {name}",
    "increaseQty": "Increase quantity: {name}",
    "qtyFor": "Quantity: {name}",
    "productPage": "Product page of {name}, opens in a new tab"
  }
}
</i18n>

<style>
.calculator-card {
  position: relative;
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  min-height: 58px;
  padding: 6px 16px;
  border: 1px solid var(--border-color, #dcdcdc);
  border-radius: 10px;
  background: #fff;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 16px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease, transform 0.15s ease;
}

.calculator-card_clickable {
  cursor: pointer;
}

.calculator-card_clickable:hover {
  border-color: var(--primary-color, #5cb300);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  transform: translateY(-1px);
}

.calculator-card_selected {
  border-color: var(--primary-color, #5cb300);
  background: #f4f9ef;
  box-shadow: 0 2px 8px rgba(92, 179, 0, 0.16);
}

.calculator-card_selected.calculator-card_clickable:hover {
  transform: none;
}

.calculator-card_disabled .calculator-card-choice {
  opacity: 0.5;
}

.calculator-card_disabled {
  background: var(--gray-color, #f7f7f7);
  box-shadow: none;
}

.calculator-card_ghost {
  border-style: dashed;
  background: transparent;
  box-shadow: none;
}

.calculator-card_ghost.calculator-card_selected {
  background: #f4f9ef;
}

.calculator-card-choice {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 12px;
  min-width: 0;
  outline: none;
}

.calculator-card:has(.calculator-card-choice:focus-visible) {
  outline: 2px solid var(--focus-color, #448500);
  outline-offset: 2px;
}

.calculator-conflict-note {
  flex-basis: 100%;
  font-size: 12px;
  /* --danger-color is below 4.5:1 for small text */
  color: #cc0018;
  margin-top: -6px;
}

.calculator-card[role="none"] .calculator-conflict-note {
  padding-left: 32px;
}

.calculator-conflict-note_link {
  display: inline-block;
  border: none;
  background: none;
  padding: 0;
  font-family: inherit;
  text-align: left;
  text-decoration: underline;
  text-decoration-style: dotted;
  cursor: pointer;
}

.calculator-conflict-note_link:hover {
  text-decoration-style: solid;
}

.calculator-conflict-note_link:focus-visible {
  outline: 2px solid var(--focus-color, #448500);
  outline-offset: 2px;
}

.calculator-check {
  flex-shrink: 0;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: 2px solid var(--border-color, #dcdcdc);
  border-radius: 50%;
  background: #fff;
  transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;
}

.calculator-check-icon {
  width: 10px;
  height: 10px;
  color: #fff;
  transform: scale(0);
  transition: transform 0.15s ease;
}

.calculator-check_checked .calculator-check-icon {
  transform: scale(1);
}

.calculator-check_checked {
  border-color: var(--primary-color, #5cb300);
  background: var(--primary-color, #5cb300);
}

.calculator-card-image {
  flex: 0 0 44px;
  width: 44px;
  height: 44px;
}

.calculator-card-image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.calculator-card-name {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex: 1 1 auto;
  flex-wrap: wrap;
  min-width: 0;
  color: var(--text-strong-color, #000);
}

.calculator-card_selected .calculator-card-name {
  color: var(--primary-color, #5cb300);
}

.calculator-info-wrap {
  position: absolute;
  top: -8px;
  right: -8px;
}

.calculator-info-btn {
  display: inline-flex;
  text-decoration: none;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border: none;
  border-radius: 50%;
  background: var(--gray-color, #ececec);
  color: var(--text-muted-color, #6b6b6b);
  font-size: 12px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.calculator-info-btn:hover {
  background: var(--primary-color, #5cb300);
  color: #fff;
}

.calculator-popover-fade-enter-active,
.calculator-popover-fade-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.calculator-popover-fade-enter-from,
.calculator-popover-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.calculator-card-price {
  flex-shrink: 0;
  color: var(--text-muted-color, #6b6b6b);
  white-space: nowrap;
}

.calculator-card_selected .calculator-card-price {
  color: var(--text-strong-color, #000);
  font-weight: 600;
}

.calculator-qty-wrap {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 16px;
  cursor: default;
}

.calculator-info-btn:focus-visible {
  outline: 2px solid var(--focus-color, #448500);
  outline-offset: 2px;
}
</style>
