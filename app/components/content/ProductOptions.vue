<script setup lang="ts">
import type { CatalogMoney, CatalogProductComponent, CatalogProductDetail, CatalogProductOption } from '#shared/types';

const props = defineProps<{
  type: 'option' | 'component';
  product: CatalogProductDetail;
  options: (CatalogProductOption | CatalogProductComponent)[];
}>();

const CHIPS = 2;

const { t, locale } = useI18n();
const { open: openCalculator } = useCalculator();

const choices = (option: CatalogProductOption | CatalogProductComponent): { name: string; price: CatalogMoney }[] =>
  ('values' in option ? option.values : option.products);

const hasImages = computed(() => props.options.some((option) => option.image));

const tiles = computed(() => props.options.map((option) => {
  const list = choices(option);
  const extras = list
    .map((choice) => localPrice(choice.price, locale.value))
    .filter((price) => price.value > 0)
    .sort((a, b) => a.value - b.value);
  const cheapest = extras[0];
  let price: string | undefined;
  if (cheapest) {
    const amount = `+${formatPrice(cheapest.value, cheapest.currency)}`;
    price = extras.length > 1 || list.length > 1 ? t('from', { price: amount }) : amount;
  }
  return {
    option,
    id: `product-option-${props.type}-${option.id}`,
    chips: list.slice(0, CHIPS).map((choice) => choice.name),
    more: Math.max(list.length - CHIPS, 0),
    price,
  };
}));
</script>

<template>
  <ul class="product-options">
    <li v-for="tile in tiles" :key="tile.option.id" class="product-option">
      <span v-if="hasImages" class="product-optionFrame">
        <!-- Не NuxtImg: магазин отдаёт готовые адреса нужного размера с подписью glide, любая
             добавка к query-строке сломала бы подпись. -->
        <CatalogPicture v-if="tile.option.image" class="product-optionImage" :image="tile.option.image" alt="" />
      </span>
      <div class="product-optionBody">
        <h3 class="product-optionName">
          <button
            type="button"
            class="product-optionButton"
            :aria-describedby="tile.option.description ? tile.id : undefined"
            @click="openCalculator({ product, openCategoryId: `${type}-${tile.option.id}` })"
          >{{ tile.option.name }}</button>
        </h3>
        <ul v-if="tile.chips.length" class="product-optionChoices">
          <li v-for="chip in tile.chips" :key="chip" class="product-optionChoice">{{ chip }}</li>
          <li v-if="tile.more" class="product-optionChoice product-optionChoice_more">{{ t('more', { n: tile.more }) }}</li>
        </ul>
      </div>
      <div
        v-if="tile.option.description"
        :id="tile.id"
        v-html="tile.option.description"
        class="product-optionDescription"
      ></div>
      <div class="product-optionFooter">
        <span v-if="tile.price" class="product-optionPrice">{{ tile.price }}</span>
        <Button
          class="product-optionAction"
          :label="t('choose')"
          size="small"
          outlined
          tabindex="-1"
          aria-hidden="true"
        />
      </div>
    </li>
  </ul>
</template>

<style>
.product-options {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;

  @media (max-width: 800px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 520px) {
    grid-template-columns: 1fr;
  }
}

.product-option {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-rows: auto 1fr auto;
  align-content: start;
  column-gap: 14px;
  row-gap: 10px;
  padding: 14px;
  background: #fff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 0 5px 0 var(--border-color);
  cursor: pointer;
  transition: box-shadow 0.15s ease;
}

.product-option:hover {
  box-shadow: 0 2px 14px 0 rgba(0, 0, 0, 0.14);
}

.product-option:has(.product-optionButton:focus-visible) {
  outline: 2px solid #448500;
  outline-offset: 2px;
}

.product-optionFrame {
  width: 88px;
  height: 88px;
}

.product-optionDescription,
.product-optionFooter {
  grid-column: 1 / -1;
}

.product-optionDescription {
  grid-row: 2;
}

.product-optionFooter {
  grid-row: 3;
}

.product-optionBody:first-child {
  grid-column: 1 / -1;
}

.product-optionImage,
.product-optionImage img {
  display: block;
  width: 100%;
  height: 100%;
}

.product-optionImage img {
  object-fit: contain;
}

.product-optionBody {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.product-optionName {
  margin: 0;
  font-size: 18px;
  line-height: 1.25;
}

.product-optionButton {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
}

.product-optionButton::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 16px;
}

.product-optionButton:focus-visible {
  outline: none;
}

.product-optionChoices {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.product-optionChoice {
  max-width: 100%;
  padding: 1px 6px;
  border-radius: 6px;
  background: #f2f2f2;
  font-size: 13px;
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-optionChoice_more {
  background: none;
  color: var(--text-muted-color, #6b6b6b);
}

.product-optionDescription {
  font-size: 15px;
  line-height: 1.45;
  color: var(--text-muted-color, #6b6b6b);
}

.product-optionDescription p,
.product-optionDescription ul {
  margin: 0 0 6px;
}

.product-optionDescription ul {
  padding-left: 18px;
}

.product-optionDescription > :last-child {
  margin-bottom: 0;
}

.product-optionDescription i {
  white-space: nowrap;
}

.product-optionFooter {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 2px;
}

.product-optionPrice {
  font-weight: bold;
  font-size: 16px;
  white-space: nowrap;
}

.product-optionAction {
  margin-left: auto;
  pointer-events: none;
}

.product-option:hover .product-optionAction {
  background: var(--primary-color);
  color: #fff;
}
</style>

<i18n>
{
  "ru": {
    "choose": "Выбрать",
    "from": "от {price}",
    "more": "ещё {n}"
  },
  "en": {
    "choose": "Choose",
    "from": "from {price}",
    "more": "{n} more"
  }
}
</i18n>
