<script setup lang="ts">
import type { CatalogProductComponent, CatalogProductDetail, CatalogProductOption } from '#shared/types';

defineProps<{
  type: 'option' | 'component';
  product: CatalogProductDetail;
  options: (CatalogProductOption | CatalogProductComponent)[];
}>();

const { open: openCalculator } = useCalculator();
</script>

<template>
  <div class="product-options">
    <div v-for="option in options" :key="option.id" class="product-option">
      <!-- Не NuxtImg: магазин отдаёт готовые адреса нужного размера с подписью glide, любая
           добавка к query-строке сломала бы подпись. Картинка есть не у всех опций. -->
      <CatalogPicture v-if="option.image" class="product-optionImage" :image="option.image" alt="" />
      <div class="product-optionName">
        <!-- the description may hold paragraphs, so the button covers the tile instead of wrapping it -->
        <button
          type="button"
          class="product-optionButton"
          :aria-describedby="option.description ? `product-option-${type}-${option.id}` : undefined"
          @click="openCalculator({ product, openCategoryId: `${type}-${option.id}` })"
        >{{ option.name }}</button>
      </div>
      <div
        :id="`product-option-${type}-${option.id}`"
        v-html="option.description"
        class="product-optionDescription"
      ></div>
    </div>
  </div>
</template>

<style>


.product-options {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;

  @media (max-width: 800px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 520px) {
    grid-template-columns: 1fr;
  }
}

.product-option {
  position: relative;
  background: #fff;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 0 5px 0 var(--border-color);
  cursor: pointer;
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

.product-option:has(.product-optionButton:focus-visible) {
  outline: 2px solid #448500;
  outline-offset: 2px;
}

.product-option:hover {
  outline: 1px solid var(--border-color);
  box-shadow: 0 0 8px 0 var(--border-color);
}

.product-optionImage {
  display: block;
  background: #f7f7f7;
}

.product-optionImage img {
  max-height: 242px;
  object-fit: contain;
}

.product-optionName {
  margin: 0 16px 8px;
  font-weight: bold;
}

/* Без картинки название оказывается первым в карточке и иначе прилипает к её краю. */
.product-optionName:first-child {
  margin-top: 16px;
}

.product-optionDescription {
  margin: 0 16px 8px;
  font-size: 17px;
}

.product-optionDescription p {
  margin: 0;
}

.product-optionDescription ul {
  margin: 0;
}

.product-optionDescription i {
  white-space: nowrap;
}
</style>
