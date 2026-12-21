<script setup lang="ts">
import { hardwarePlaylist } from '#shared/links';
import ProductOptions from '~/components/content/ProductOptions.vue';
import ProductSolutions from '~/components/content/ProductSolutions.vue';
import { useProduct } from '~/composables/useProduct';
import type { CatalogMoney } from '#shared/types';

const route = useRoute();
const { t, locale } = useI18n();
const slug = String(route.params.slug).toLowerCase();
const { data } = await useLocalizedData(`/catalog/${slug}`);
// the page shows this component only with its document, so this is a <product> put somewhere else
if (!data.value) throw createError({ statusCode: 404, statusMessage: 'Product not found' });
const { data: product } = await useProduct(data.value.article);
const { open: openCalculator } = useCalculator();
const { add: addToBasket, adding, error: addError } = useAddToBasket();

const invTotal = computed(() => {
  const expected = product.value?.stock.expected;
  return expected ? expected.final_assembly + expected.ready_to_assembly + expected.scheduled : 0;
});

// The cover is the largest picture of the page (LCP). Its proportions come from the file
// (modules/content-transformers/image-sizes.ts): the place is kept before it loads. Not the height
// prop: NuxtImg makes width and height a resize of the file (s_WxH), which would crop it.
const coverRatio = computed(() => {
  const [width, height] = (data.value?.coverSize as [number, number] | undefined) ?? [];
  return width && height ? `${width} / ${height}` : undefined;
});

const sections = computed(() => [
  { id: 'description', label: t('description'), shown: true },
  { id: 'useCases', label: t('useCases'), shown: !!data.value?.use_cases?.length },
  { id: 'video', label: t('video'), shown: !!data.value?.video?.length },
  { id: 'gallery', label: t('images'), shown: !!data.value?.images?.length },
  { id: 'options', label: t('options'), shown: !!product.value?.options?.length },
  { id: 'components', label: t('components'), shown: !!product.value?.components?.length },
].filter((section) => section.shown));

const activeSection = ref<string>();
const navigation = useTemplateRef<HTMLElement>('navigation');
const navigationList = useTemplateRef<HTMLElement>('navigationList');
let jumping = false;
let spyFrame = 0;

const spy = () => {
  spyFrame = 0;
  if (jumping || !navigation.value) return;
  const line = navigation.value.getBoundingClientRect().bottom + 24;
  let current = sections.value[0]?.id;
  for (const { id } of sections.value) {
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    if (top !== undefined && top <= line) current = id;
  }
  activeSection.value = current;
};
const onScroll = () => {
  spyFrame ||= requestAnimationFrame(spy);
};

const goTo = async (id: string) => {
  activeSection.value = id;
  jumping = true;
  await scrollToSection(id);
  jumping = false;
  spy();
};

watch(activeSection, (id) => {
  const index = sections.value.findIndex((section) => section.id === id);
  const list = navigationList.value;
  const item = list?.children[index] as HTMLElement | undefined;
  if (!list || !item) return;
  const { left, right } = item.getBoundingClientRect();
  const box = list.getBoundingClientRect();
  if (left < box.left || right > box.right) {
    list.scrollTo({ left: item.offsetLeft - 16, behavior: 'smooth' });
  }
});

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true });
  spy();
});
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
  cancelAnimationFrame(spyFrame);
});

const bigPrice = computed(() => (product.value ? localPrice(product.value.price_min, locale.value) : undefined));
const priceText = (money: CatalogMoney) => {
  const { value, currency } = localPrice(money, locale.value);
  return formatPrice(value, currency);
};
</script>

<template>
  <article v-if="data" class="product">
    <div class="product-promo">
      <div>
        <div class="product-subTitle">{{ product?.title }}</div>
        <h1 class="product-title">{{ product?.name || data.article }}</h1>
        <div>{{ product?.subtitle }}</div>
      </div>

      <div class="product-coverWrapper">
        <NuxtImg
          v-if="data.cover"
          :src="data.cover"
          class="product-cover"
          :alt="[product?.title, product?.name].filter(Boolean).join(' ') || data.article"
          width="552"
          :style="coverRatio && { aspectRatio: coverRatio }"
          sizes="xs:100vw sm:50vw lg:552px"
          format="webp"
          quality="80"
          :preload="{ fetchPriority: 'high' }"
          fetchpriority="high"
        />
      </div>
    </div>

    <nav ref="navigation" class="product-navigation">
      <ul ref="navigationList" class="product-navigationList">
        <li v-for="section in sections" :key="section.id" class="product-navigationItem">
          <a
            :href="`#${section.id}`"
            class="product-navigationLink"
            :class="{ 'product-navigationLink_active': activeSection === section.id }"
            :aria-current="activeSection === section.id ? 'location' : undefined"
            @click.prevent="goTo(section.id)"
          >{{ section.label }}</a>
        </li>
        <li class="product-navigationItem" v-if="data.documentation">
          <a :href="data.documentation" class="product-navigationLink product-externalLink" target="_blank">
            {{ t('documentation') }}<span class="visually-hidden">{{ t('newTab') }}</span>
          </a>
        </li>
      </ul>
    </nav>

    <div class="product-descriptionWrapper">
      <div class="product-description product-section" id="description" v-if="$slots.description || product?.discontinued">
        <p v-if="product?.discontinued" class="product-discontinued">
          {{ t('discontinued') }} — <a href="https://wirenboard.com/ru/pages/contacts/" class="product-contactLink">{{ t('contactUs') }}</a>.
        </p>
        <slot name="description" />
      </div>

      <aside class="product-orderInfo" v-if="!product?.discontinued">
        <div class="product-price" v-if="bigPrice?.value">
          <sup v-if="bigPrice.currency === 'EUR'" class="product-priceUnit">€</sup>{{ formatAmount(bigPrice.value, bigPrice.currency) }}<sup v-if="bigPrice.currency === 'RUB'" class="product-priceUnit">₽</sup>
        </div>
        <div class="product-note">{{ t('retailPrice') }} <span v-if="product?.has_price_range && product.price_min.rub !== product.price_max.rub">{{ t('from') }} {{ priceText(product.price_min) }} {{ t('to') }} {{ priceText(product.price_max) }} {{ t('dependsOnOptions') }}</span></div>
        <div class="product-availability">
          <template v-if="!product?.stock.available && !invTotal">
            {{ t('notAvailable') }}
          </template>

          <template v-else>
            <span>{{ t('inStock', { n: toTriads(product?.stock.available ?? 0) }) }}</span>
            <span v-if="invTotal">, {{ t('scheduled', { n: toTriads(invTotal) }) }}</span>
          </template>

          <ul v-if="invTotal" class="product-scheduled">
            <li v-if="product?.stock.expected.final_assembly">
              {{ t('invFinalAssembly', { n: toTriads(product.stock.expected.final_assembly) }) }}
            </li>
            <li v-if="product?.stock.expected.ready_to_assembly">
              {{ t('invReadyToAssembly', { n: toTriads(product.stock.expected.ready_to_assembly) }) }}
            </li>
            <li v-if="product?.stock.expected.scheduled">
              {{ t('invScheduled', { n: toTriads(product.stock.expected.scheduled) }) }}
            </li>
          </ul>
        </div>
        <button
          v-if="product?.has_calculator"
          class="product-orderButton"
          type="button"
          :disabled="!product.can_order"
          @click="openCalculator({ product })"
        >
          {{ t('chooseOptions') }}
        </button>
        <BasketAddButton
          v-else
          class="product-orderButton"
          :busy="adding"
          :disabled="!product?.can_order"
          @click="product && addToBasket(product.id)"
        >
          {{ t('addToBasket') }}
        </BasketAddButton>
        <p v-if="addError" class="product-orderError" role="alert">{{ addError }}</p>
      </aside>
    </div>

    <div class="product-section">
      <slot name="info" mdc-unwrap="p" />
    </div>

    <div class="product-section" id="useCases" v-if="data?.use_cases?.length">
      <h2>{{ t('useCases') }}</h2>
      <ProductSolutions :data="data?.use_cases" />
    </div>

    <div class="product-section" id="video" v-if="data?.video?.length">
      <h2>{{ t('video') }}</h2>
      <LazyVideoGallery hydrate-on-visible :data="data?.video" view="tile" />
      <div class="product-otherVideos">{{ t('otherVideos') }} <a :href="hardwarePlaylist">{{ t('videosLink') }}</a>.</div>
    </div>

    <div class="product-section" id="gallery" v-if="data?.images?.length">
      <h2>{{ t('images') }}</h2>
      <LazyGallery hydrate-on-visible :data="data.images" withBorder />
    </div>

    <div class="product-section" id="options" v-if="product?.options?.length">
      <h2>{{ t('options') }}</h2>
      <ProductOptions :product="product" type="option" :options="product.options" />
    </div>

    <div class="product-section" id="components" v-if="product?.components?.length">
      <h2>{{ t('components') }}</h2>
      <ProductOptions :product="product" type="component" :options="product.components" />
    </div>
  </article>
</template>

<style>
:root {
  --nav-height: 48px;
  --nav-margin: 34px;
}

.product {
  line-height: 32px;
  margin-bottom: 40px;
}

.product h2 {
  display: flex;
  align-items: center;
  white-space: nowrap;
  color: #000;
  font-size: 36px;
  margin: 24px 0;

  @media (max-width: 768px) {
    font-size: 24px;
  }
}

.product h2 a {
  color: var(--text-color);
}
.product h2::before,
.product h2::after {
  background: var(--border-color);
  width: 100%;
  content: '';
  height: 1px;
  display: inline-block;
  margin: 0 12px;

  @media (max-width: 768px) {
    display: none;
  }
}

.product-promo {
  display: grid;
  gap: 24px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  max-height: 600px;
  height: 100%;
  align-items: center;
  width: 100%;
  margin-bottom: var(--nav-margin);
  padding: 34px 20px;
  font-size: 22px;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    height: auto;
    font-size: 18px;
    line-height: 24px;
  }
}

.product-subTitle {
  font-weight: bold;
  letter-spacing: -1px;
  margin-bottom: 8px;
  max-width: 448px;

  @media (max-width: 768px) {
    font-size: 16px;
  }
}

.product-title {
  font-size: 70px;
  margin: 0 0 22px;
  line-height: 80px;
  font-weight: 800;
  letter-spacing: -2px;
  color: #000;

  @media (max-width: 768px) {
    font-size: 40px;
    line-height: 40px;
  }
}

.product-coverWrapper {
  height: inherit;
}

.product-cover {
  display: block;
  width: 100%;
  height: auto;
  object-fit: contain;
  max-height: 560px;

  @media (max-width: 768px) {
    max-height: 400px;
  }
}

.product-navigation {
  position: sticky;
  background: #fff linear-gradient(#000, #000) bottom / 100% 4px no-repeat;
  margin-bottom: 48px;
  z-index: 100;
  padding: 8px 0 0;
  top: var(--app-bar-height);

  @media (max-width: 768px) {
    margin-bottom: 12px;
  }
}

.product-navigation .product-navigationLink {
  color: var(--text-muted-color, #6b6b6b);
  transition: color 0.15s ease;
}

.product-navigation .product-navigationLink:hover,
.product-navigation .product-navigationLink_active {
  color: var(--text-color);
}

.product-navigationItem:has(.product-navigationLink_active)::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 4px;
  background: var(--primary-color);
}

.product-navigationList {
  display: flex;
  gap: 24px;
  margin: 0;
  padding: 0;
  list-style: none;
  overflow-x: auto;
  scrollbar-width: none;
}

.product-navigationList::-webkit-scrollbar {
  display: none;
}

.product-navigationItem {
  position: relative;
  flex: 0 0 auto;
  padding-bottom: 12px;
  cursor: pointer;
  text-transform: uppercase;
  font-weight: bold;
  font-size: 15px;
}

.product-navigationItem a {
  color: var(--text-color);
}

.product-navigation a {
  color: var(--text-color);
}

.product-externalLink {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}


.product-externalLink::after {
  content: '';
  width: 0.85em;
  height: 0.85em;
  background: currentColor;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='none' stroke='%23000' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M12 6H7a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-5m-6 0l7.5-7.5M15 3h6v6'/%3E%3C/svg%3E") center / contain no-repeat;
}

.product-section {
  font-size: 21px;
  scroll-margin-top: calc(var(--app-bar-height) + var(--nav-height));
}

.product-section img {
  width: 100%
}

.product-discontinued {
  color: var(--danger-color);
}

.product-discontinued a {
  color: var(--danger-color);
}

.product-description {
  font-size: 21px;
  flex-grow: 1;

  @media (max-width: 768px) {
    font-size: 18px;
    line-height: 26px;
  }
}

.product-description p:first-of-type {
  margin-top: 0;
}

.product-descriptionWrapper {
  display: flex;
  gap: 30px;


  @media (max-width: 1024px) {
    flex-direction: column-reverse;
  }
}

.product-orderInfo {
  min-width: 450px;
  margin-left: auto;

  @media (max-width: 768px) {
    min-width: auto;
  }
}

.product-price {
  color: var(--primary-color);
  font-size: 100px;
  line-height: 100px;
  font-weight: bold;
  white-space: nowrap;
  margin: 0 0 31px;

  @media (max-width: 768px) {
    font-size: 56px;
    margin: 0;
  }
}

.product-priceUnit {
  font-size: 36px;
  line-height: 50px;
  display: inline-block;
  vertical-align: top;
  margin: 8px 0 -10px;

  @media (max-width: 768px) {
    font-size: 24px;
    margin-top: 14px;
  }
}

.product-note {
  letter-spacing: -.36px;
  margin: 0 0 6px;
}

.product-availability {
  font-weight: bold;
  font-size: 15px;
  user-select: none;
  cursor: pointer;
}

.product-scheduled {
  font-weight: normal;
  margin-top: 6px;
  padding-left: 18px;
}

.product-scheduled li {
  line-height: 1.6em;
}

.product-scheduled li::marker {
  color: var(--primary-color);
  font-size: 20px;
}

.product-contactLink {
  text-decoration: underline;
}

.product-orderError {
  margin: 8px 0 0;
  font-size: 14px;
  color: var(--danger-color);
}

.product-orderButton {
  color: var(--primary-color);
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  border: 2px solid var(--primary-color);
  background: #fff;
  cursor: pointer;
  text-align: center;
  font-size: 18px;
  font-weight: bold;
  border-radius: 8px;
  display: block;
  width: 100%;
  padding: 24px 16px;
  transition: all .3s ease;
  margin-top: 36px;

  @media (max-width: 768px) {
    margin-top: 12px;
  }
}

.product-orderButton:hover {
  color: #fff;
  background: var(--primary-color);
}

.product-orderButton:disabled {
  background: #aeaeae;
  border-color: #aeaeae;
  color: #fff;
  cursor: not-allowed ;
}

.product-otherVideos {
  font-size: 16px;
  margin-top: 36px;
}
</style>

<i18n>
{
  "ru": {
    "days": "дня",
    "weeks": "недели",
    "months": "месяца",
    "description": "Обзор",
    "images": "Фотографии",
    "options": "Опции",
    "components": "Комплектация",
    "video": "Видео",
    "useCases": "Примеры использования",
    "documentation": "Документация",
    "newTab": "(откроется в новой вкладке)",
    "discontinued": "Товар не продаётся, чтобы заказать",
    "contactUs": "свяжитесь с нами",
    "notAvailable": "Нет в наличии",
    "addToBasket": "Добавить в заказ",
    "chooseOptions": "Посмотреть опции",
    "retailPrice": "Розничная цена",
    "from": "от",
    "to": "до",
    "dependsOnOptions": "в зависимости от опций",
    "inStock": "На складе {n} шт.",
    "scheduled": "ещё {n} шт. ожидается:",
    "invFinalAssembly": "{n} шт. в течение недели",
    "invReadyToAssembly": "{n} шт. через 1-2 недели",
    "invScheduled": "{n} шт. через 1-2 месяца",
    "otherVideos": "Все ролики про оборудование можно",
    "videosLink": "посмотреть здесь"
  },
  "en": {
    "days": "days",
    "weeks": "weeks",
    "months": "months",
    "description": "Overview",
    "images": "Photos",
    "options": "Options",
    "components": "Configuration",
    "video": "Video",
    "useCases": "Use cases",
    "documentation": "Documentation",
    "newTab": "(opens in a new tab)",
    "discontinued": "Product is no longer available to order",
    "contactUs": "contact us",
    "notAvailable": "Not available",
    "addToBasket": "Add to Basket",
    "chooseOptions": "View options",
    "retailPrice": "Retail price",
    "from": "from",
    "to": "to",
    "dependsOnOptions": "depending on options",
    "inStock": "In stock {n} pcs",
    "scheduled": "{n} more on order:",
    "invFinalAssembly": "{n} more within a week",
    "invReadyToAssembly": "{n} more in 1-2 weeks",
    "invScheduled": "{n} more in 1-2 months",
    "otherVideos": "Other hardware videos",
    "videosLink": "here"
  }
}
</i18n>
