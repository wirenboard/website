<script setup lang="ts">
import Drawer from 'primevue/drawer';
import type { FetchError } from 'ofetch';
import { fetchCatalogProduct } from '~/api/catalog';
import type { CatalogMoney, CatalogProductDetail } from '#shared/types';
import type { CalculatorContext } from '~/composables/useCalculator';
import { radioDomId, type Category, type CategoryItem } from '~/composables/useCalculatorCategories';
import { choiceRequest, defaultChoice, itemChoice, type CalculatorChoice } from '~/composables/useCalculatorSelection';

const { t, locale } = useI18n();
const { resolve } = useSiteLink();
const { isOpen, context, close } = useCalculator();
const { load: loadBasket, addItem, changeItem, open: openBasket, highlighted } = useBasket();

const product = shallowRef<CatalogProductDetail | null>(null);
const initialChoice = shallowRef<CalculatorChoice | null>(null);
const loading = ref(false);
const submitting = ref(false);
const error = ref<string | null>(null);
const submitError = ref<string | null>(null);
const activeCategoryId = ref<string | null>(null);
const priceBreakdownOpen = ref(false);
const itemCount = ref(1);

const isMobile = ref(false);
let mobileQuery: MediaQueryList | null = null;
const handleMobileQueryChange = (e: MediaQueryList | MediaQueryListEvent) => {
  isMobile.value = e.matches;
};

const { choice, reset: resetSelection, selectOptionValue, selectComponentProduct, setQty } = useCalculatorSelection();
const { quote, quoting, failed: quoteFailed, reset: resetQuote } = useCalculatorQuote(product, choice, itemCount);
const { conflictSource } = useCalculatorConflicts(product, choice);
const { categories } = useCalculatorCategories(product, choice, initialChoice, conflictSource, {
  none: () => t('none'),
  notAvailable: () => t('notAvailable'),
  incompatibleWith: (name) => t('incompatibleWith', { name }),
  productUrl: (slug) => resolve(`/product/${slug.toLowerCase()}`),
});

const errorMessage = (e: unknown) => (e as FetchError).data?.message ?? t('loadError');

const loadProduct = async (ctx: CalculatorContext) => {
  if (ctx.itemId) {
    const basket = await loadBasket();
    const item = basket.items.find((i) => i.id === ctx.itemId);
    if (!item) throw new Error(t('itemGone'));
    const detail = await fetchCatalogProduct(locale.value, { slug: item.product.slug });
    return { detail, choice: itemChoice(detail, item), count: item.count };
  }
  const detail = ctx.product ?? await fetchCatalogProduct(locale.value, { sku: ctx.sku! });
  return { detail, choice: defaultChoice(detail), count: 1 };
};

// PrimeVue does not give the focus back to what opened the drawer
let opener: HTMLElement | null = null;
watch(isOpen, (open) => {
  if (open) opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
}, { immediate: true });
// the basket takes the focus itself when the calculator hands over to it
const returnToBasket = ref(false);
const afterHide = () => {
  if (returnToBasket.value || context.value?.itemId) openBasket();
  else if (opener?.isConnected) opener.focus();
  returnToBasket.value = false;
  opener = null;
};

// a slow answer for the product opened before must not replace the one opened now
let loadId = 0;
watch([isOpen, context], async ([open, ctx]) => {
  if (!open || !ctx) return;
  const id = ++loadId;
  product.value = null;
  error.value = null;
  submitError.value = null;
  activeCategoryId.value = ctx.openCategoryId ?? null;
  priceBreakdownOpen.value = false;
  resetQuote();
  loading.value = true;
  try {
    const loaded = await loadProduct(ctx);
    if (id !== loadId) return;
    product.value = loaded.detail;
    initialChoice.value = loaded.choice;
    itemCount.value = loaded.count;
    resetSelection(loaded.choice);
  } catch (e) {
    if (id === loadId) error.value = e instanceof Error && !(e as FetchError).data ? e.message : errorMessage(e);
  } finally {
    if (id === loadId) loading.value = false;
  }
}, { immediate: true });

useBodyScrollLock(isOpen);

const money = (value: CatalogMoney) => {
  const { value: amount, currency } = localPrice(value, locale.value);
  return formatPrice(amount, currency);
};
const minus = (a: CatalogMoney, b: CatalogMoney): CatalogMoney => ({ rub: a.rub - b.rub, usd: Math.round((a.usd - b.usd) * 100) / 100 });
const times = (a: CatalogMoney, n: number): CatalogMoney => ({ rub: a.rub * n, usd: Math.round(a.usd * n * 100) / 100 });

const totalPrice = computed(() => (quote.value ? localPrice(quote.value.sum, locale.value) : null));

// a product with ready configurations is sold only as one of them
const isNonstandard = computed(() => Boolean(product.value?.sets.length && quote.value && !quote.value.set));

const availability = computed(() => {
  const q = quote.value;
  if (!q || isNonstandard.value) return '';
  if (q.available > 0 && q.in_stock) return t('available', { count: q.available });
  return q.production_time_days ? t('backorder', { days: q.production_time_days }) : t('notAvailable');
});

const isEditingItem = computed(() => Boolean(context.value?.itemId));

const canAddToCart = computed(() => {
  if (!product.value || product.value.discontinued || !quote.value || quoting.value) return false;
  return quote.value.can_order && !quote.value.conflicts.length && !isNonstandard.value;
});

const selectItem = (category: Category, item: CategoryItem) => {
  if (category.multi || item.disabled) return;
  if (category.kind === 'option') selectOptionValue(category.refId, item.key);
  else selectComponentProduct(category.refId, item.id);
};

const setItemQty = (category: Category, item: CategoryItem, qty: number) => {
  const component = product.value?.components.find((c) => c.id === category.refId);
  if (component) setQty(component, item.id, qty);
};

const qtyLimitNote = (category: Category) => {
  if (!category.multi || !category.qtyMax) return null;
  const remaining = Math.max(0, category.qtyMax - category.qtyTotal);
  return remaining > 0
    ? { text: t('qtyLimitAvailable', { n: remaining }), reached: false }
    : { text: t('qtyLimitReached', { n: category.qtyMax }), reached: true };
};

const setItemCount = (value: number) => {
  let count = Math.max(1, Math.floor(value) || 1);
  const max = product.value?.max_per_order;
  if (max) count = Math.min(count, max);
  itemCount.value = count;
};

const itemCountLimitNote = computed(() => {
  const max = product.value?.max_per_order;
  return max && itemCount.value >= max ? t('maxPerOrderReached', { n: max }) : null;
});

const selectedExtras = computed(() => {
  const extras: { key: string; name: string; categoryId: string }[] = [];
  for (const category of categories.value) {
    for (const item of category.items) {
      if (!item.selected || !item.id || !item.price) continue;
      if (category.multi) {
        extras.push({ key: item.key, name: item.qty! > 1 ? `${item.name} ×${item.qty}` : item.name, categoryId: category.id });
      } else if (item.price.rub > 0) {
        extras.push({ key: item.key, name: item.name, categoryId: category.id });
      }
    }
  }
  return extras;
});

// from the quote: its prices are rounded the way the basket rounds them
const priceBreakdown = computed(() => {
  const q = quote.value;
  if (!q) return null;
  const options = q.options.filter((o) => o.price.rub);
  const base = options.reduce((sum, o) => minus(sum, o.price), q.price);
  return {
    base,
    lines: [
      ...options.map((o) => ({ key: o.key, name: o.value, price: o.price })),
      ...q.components.map((c) => ({ key: c.key, name: c.qty > 1 ? `${c.name} ×${c.qty}` : c.name, price: times(c.price, c.qty) })),
    ],
  };
});

// one text for aria-live: the parts of the price in spans are read as separate numbers;
// the stock and the configuration change with the price
const priceAnnouncement = computed(() => {
  if (!quote.value || quoting.value) return '';
  const state = isNonstandard.value ? t('nonstandardLabel') : availability.value;
  return [`${t('total')}: ${money(quote.value.sum)}.`, state].filter(Boolean).join(' ');
});

const submit = async () => {
  if (!product.value || !canAddToCart.value || submitting.value) return;
  submitting.value = true;
  submitError.value = null;
  const request = choiceRequest(product.value, choice.value, itemCount.value);
  try {
    const itemId = context.value?.itemId;
    if (itemId) {
      await changeItem(itemId, request);
      highlighted.value = itemId;
    }
    else await addItem(product.value.id, request);
    returnToBasket.value = true;
    close();
  } catch (e) {
    submitError.value = errorMessage(e);
  } finally {
    submitting.value = false;
  }
};

const closePopovers = () => {
  priceBreakdownOpen.value = false;
};

onMounted(() => {
  document.addEventListener('click', closePopovers);
  mobileQuery = window.matchMedia('(max-width: 900px)');
  handleMobileQueryChange(mobileQuery);
  mobileQuery.addEventListener('change', handleMobileQueryChange);
});

onUnmounted(() => {
  document.removeEventListener('click', closePopovers);
  mobileQuery?.removeEventListener('change', handleMobileQueryChange);
});

const handleCardKeydown = (event: KeyboardEvent, category: Category, item: CategoryItem) => {
  if (category.multi) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    selectItem(category, item);
    return;
  }
  const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight';
  const backward = event.key === 'ArrowUp' || event.key === 'ArrowLeft';
  if (!forward && !backward) return;
  event.preventDefault();
  const items = category.items.filter((i) => !i.disabled || i.key === item.key);
  const index = items.findIndex((i) => i.key === item.key);
  if (index === -1 || items.length < 2) return;
  const next = items[(index + (forward ? 1 : -1) + items.length) % items.length]!;
  selectItem(category, next);
  nextTick(() => document.getElementById(radioDomId(category.id, next.key))?.focus());
};

// the button that led here may be gone with the panel it was in
const goToCategory = (id: string) => {
  activeCategoryId.value = id;
  const target = isMobile.value ? `calculator-accordion-${id}` : `calculator-tab-${id}`;
  nextTick(() => document.getElementById(target)?.focus());
};

// an empty list is a product still loading: the tab asked for in openCategoryId stays
watch(categories, (list) => {
  if (list.length && !list.some((c) => c.id === activeCategoryId.value)) activeCategoryId.value = list[0]!.id;
});

const activeCategory = computed(() => categories.value.find((c) => c.id === activeCategoryId.value) ?? null);

const toggleAccordion = (id: string) => {
  activeCategoryId.value = activeCategoryId.value === id ? null : id;
};

const accordionHint = (category: Category) => {
  if (category.multi) return category.selectedCount > 0 ? String(category.selectedCount) : null;
  return category.selectedItemName;
};

const productUrl = computed(() => (product.value?.slug ? resolve(`/product/${product.value.slug.toLowerCase()}`) : undefined));
const productImage = computed(() => product.value?.image ?? product.value?.main_image);
</script>

<template>
  <Drawer
    v-model:visible="isOpen"
    position="right"
    class="calculator"
    :aria-labelledby="product ? 'calculator-title' : undefined"
    :close-button-props="{ 'aria-label': t('close') }"
    @hide="close"
    @after-hide="afterHide"
  >
    <template #header>
      <div class="calculator-title-wrap">
        <template v-if="loading">
          <div class="calculator-skeleton-block calculator-title-image-skeleton" aria-hidden="true"></div>
          <div class="calculator-title-skeleton-text" aria-hidden="true">
            <div class="calculator-skeleton-block calculator-title-eyebrow-skeleton"></div>
            <div class="calculator-skeleton-block calculator-title-main-skeleton"></div>
          </div>
        </template>
        <template v-else>
          <CatalogPicture v-if="productImage" :image="productImage" alt="" loading="eager" class="calculator-title-image" />
          <div id="calculator-title" class="calculator-title">
            <span v-if="product" class="calculator-title-eyebrow">{{ t('title') }}</span>
            <span class="calculator-title-name-row">
              <a
                v-if="product && productUrl"
                :href="productUrl"
                target="_blank"
                rel="noopener"
                class="calculator-title-main"
              >{{ product.name }}<span class="calculator-sr-only">, {{ t('newTab') }}</span></a>
              <span v-else class="calculator-title-main">{{ product?.name ?? t('title') }}</span>
              <span v-if="product && !isMobile" class="calculator-title-qty">
                <NumberInput
                  :model-value="itemCount"
                  :min="1"
                  :max="product.max_per_order || undefined"
                  described-by="calculator-count-note"
                  :decrease-label="t('decreaseQty')"
                  :increase-label="t('increaseQty')"
                  :input-label="t('itemCountLabel')"
                  @increment="setItemCount(itemCount + $event)"
                  @update:model-value="setItemCount"
                />
                <span
                  v-if="itemCountLimitNote"
                  id="calculator-count-note"
                  class="calculator-qty-limit-note calculator-qty-limit-note_reached calculator-title-qty-note"
                >{{ itemCountLimitNote }}</span>
              </span>
              <span v-if="availability" class="calculator-title-availability">{{ availability }}</span>
            </span>
          </div>
        </template>
      </div>
    </template>

    <div v-if="loading" class="calculator-body" role="status" :aria-label="t('loading')">
      <div class="calculator-inner calculator-skeleton">
        <div class="calculator-skeleton-nav">
          <div v-for="n in 5" :key="n" class="calculator-skeleton-block calculator-skeleton-nav-item"></div>
        </div>
        <div class="calculator-skeleton-panel">
          <div v-for="n in 6" :key="n" class="calculator-skeleton-block calculator-skeleton-card"></div>
        </div>
      </div>
    </div>
    <div v-else-if="error" class="calculator-status calculator-status_error" role="alert">{{ error }}</div>

    <div v-else-if="product" class="calculator-body">
      <div v-if="!isMobile" class="calculator-inner">
        <CalculatorNav
          :categories="categories"
          :active-category-id="activeCategoryId"
          @select="activeCategoryId = $event"
        />

        <div
          v-if="activeCategory"
          :id="`calculator-panel-${activeCategory.id}`"
          class="calculator-panel"
          role="tabpanel"
          :aria-labelledby="`calculator-tab-${activeCategory.id}`"
          tabindex="0"
        >
          <div v-if="activeCategory.image || activeCategory.description" class="calculator-intro">
            <CatalogPicture v-if="activeCategory.image" :image="activeCategory.image" alt="" class="calculator-intro-image" />
            <div v-if="activeCategory.description" class="calculator-description" v-html="activeCategory.description"></div>
          </div>
          <p
            v-if="qtyLimitNote(activeCategory)"
            :id="`calculator-qty-note-${activeCategory.id}`"
            class="calculator-qty-limit-note"
            aria-live="polite"
            :class="{ 'calculator-qty-limit-note_reached': qtyLimitNote(activeCategory)?.reached }"
          >{{ qtyLimitNote(activeCategory)?.text }}</p>
          <ul
            class="calculator-list"
            :class="{ 'calculator-list_col': activeCategory.items.length > 7 }"
            :role="activeCategory.multi ? 'group' : 'radiogroup'"
            :aria-label="activeCategory.name"
          >
            <CalculatorCard
              v-for="item in activeCategory.items"
              :key="item.key"
              :category="activeCategory"
              :item="item"
              :qty-note-id="qtyLimitNote(activeCategory) ? `calculator-qty-note-${activeCategory.id}` : undefined"
              @select="selectItem(activeCategory, item)"
              @keydown="handleCardKeydown($event, activeCategory, item)"
              @increment-qty="setItemQty(activeCategory, item, (item.qty ?? 0) + $event)"
              @qty-input="setItemQty(activeCategory, item, $event)"
              @jump-to-category="goToCategory"
            />
          </ul>
        </div>
      </div>

      <div v-else class="calculator-accordion">
        <div v-for="c in categories" :key="c.id" class="calculator-accordion-item">
          <button
            :id="`calculator-accordion-${c.id}`"
            type="button"
            class="calculator-accordion-header"
            :class="{ 'calculator-accordion-header_open': c.id === activeCategoryId }"
            :aria-expanded="c.id === activeCategoryId"
            :aria-controls="`calculator-panel-${c.id}`"
            @click="toggleAccordion(c.id)"
          >
            <span class="calculator-accordion-name">{{ c.name }}</span>
            <span class="calculator-accordion-hint">
              <span v-if="accordionHint(c)" class="calculator-accordion-hint-text">{{ accordionHint(c) }}</span>
              <svg class="calculator-accordion-chevron" viewBox="0 0 14 8" fill="none" aria-hidden="true">
                <path d="M1 1L7 7L13 1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
          </button>

          <div
            v-if="c.id === activeCategoryId"
            :id="`calculator-panel-${c.id}`"
            class="calculator-accordion-content"
          >
            <div v-if="c.image || c.description" class="calculator-intro">
              <CatalogPicture v-if="c.image" :image="c.image" alt="" class="calculator-intro-image" />
              <div v-if="c.description" class="calculator-description" v-html="c.description"></div>
            </div>
            <p
              v-if="qtyLimitNote(c)"
              :id="`calculator-qty-note-${c.id}`"
              class="calculator-qty-limit-note"
              aria-live="polite"
              :class="{ 'calculator-qty-limit-note_reached': qtyLimitNote(c)?.reached }"
            >{{ qtyLimitNote(c)?.text }}</p>
            <ul
              class="calculator-list"
              :class="{ 'calculator-list_col': c.items.length > 7 }"
              :role="c.multi ? 'group' : 'radiogroup'"
              :aria-label="c.name"
            >
              <CalculatorCard
                v-for="item in c.items"
                :key="item.key"
                :category="c"
                :item="item"
                :qty-note-id="qtyLimitNote(c) ? `calculator-qty-note-${c.id}` : undefined"
                @select="selectItem(c, item)"
                @keydown="handleCardKeydown($event, c, item)"
                @increment-qty="setItemQty(c, item, (item.qty ?? 0) + $event)"
                @qty-input="setItemQty(c, item, $event)"
                @jump-to-category="goToCategory"
              />
            </ul>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="calculator-footer-main">
        <p class="calculator-sr-only" aria-live="polite" aria-atomic="true">{{ priceAnnouncement }}</p>
        <p class="calculator-sr-only" aria-live="polite">{{ itemCountLimitNote }}</p>
        <template v-if="loading">
          <div class="calculator-footer-price">
            <div class="calculator-skeleton-block calculator-footer-price-skeleton" aria-hidden="true"></div>
          </div>
          <div class="calculator-footer-actions">
            <div class="calculator-skeleton-block calculator-footer-btn-skeleton" aria-hidden="true"></div>
          </div>
        </template>
        <template v-else>
          <div class="calculator-footer-top-row">
            <div class="calculator-footer-price">
              <template v-if="totalPrice">
                <span class="calculator-footer-price-label">{{ t('total') }}:</span>
                <span
                  class="calculator-footer-price-value"
                  :class="{ 'calculator-footer-price-value_stale': quoting }"
                  :aria-busy="quoting"
                >
                  <template v-if="totalPrice.currency === 'EUR'">
                    <span class="calculator-currency">€</span>{{ formatAmount(totalPrice.value, 'EUR') }}
                  </template>
                  <template v-else>
                    {{ formatAmount(totalPrice.value, 'RUB') }}&nbsp;<span class="calculator-currency">₽</span>
                  </template>
                </span>
                <span
                  v-if="priceBreakdown?.lines.length || itemCount > 1"
                  class="calculator-price-breakdown-wrap"
                  @click.stop
                  @keydown.esc.stop="priceBreakdownOpen = false"
                >
                  <button
                    type="button"
                    class="calculator-price-breakdown-btn"
                    :aria-label="t('priceBreakdownLabel')"
                    aria-controls="calculator-price-breakdown"
                    :aria-expanded="priceBreakdownOpen"
                    @click="priceBreakdownOpen = !priceBreakdownOpen"
                  >ⓘ</button>
                  <Transition name="calculator-popover-fade">
                    <div
                      v-if="priceBreakdownOpen && priceBreakdown && quote"
                      id="calculator-price-breakdown"
                      class="calculator-price-breakdown-popover"
                      role="note"
                      @click.stop
                    >
                      <div class="calculator-price-breakdown-row">
                        <span>{{ t('basePrice') }}</span>
                        <span>{{ money(priceBreakdown.base) }}</span>
                      </div>
                      <div v-for="line in priceBreakdown.lines" :key="line.key" class="calculator-price-breakdown-row">
                        <span>{{ line.name }}</span>
                        <span>{{ line.price.rub > 0 ? '+' : '' }}{{ money(line.price) }}</span>
                      </div>
                      <div v-if="itemCount > 1" class="calculator-price-breakdown-row">
                        <span>{{ t('itemCountLabel') }}</span>
                        <span>× {{ itemCount }}</span>
                      </div>
                      <div class="calculator-price-breakdown-row calculator-price-breakdown-row_total">
                        <span>{{ t('total') }}</span>
                        <span>{{ money(quote.sum) }}</span>
                      </div>
                    </div>
                  </Transition>
                </span>
              </template>
              <span v-else-if="quoteFailed" class="calculator-footer-error" role="alert">{{ t('quoteError') }}</span>
            </div>

            <div v-if="product && isMobile" class="calculator-footer-qty-row">
              <span class="calculator-footer-qty-label">{{ t('itemCountLabel') }}</span>
              <NumberInput
                :model-value="itemCount"
                :min="1"
                :max="product.max_per_order || undefined"
                described-by="calculator-count-note"
                :decrease-label="t('decreaseQty')"
                :increase-label="t('increaseQty')"
                :input-label="t('itemCountLabel')"
                @increment="setItemCount(itemCount + $event)"
                @update:model-value="setItemCount"
              />
              <span
                v-if="itemCountLimitNote"
                id="calculator-count-note"
                class="calculator-qty-limit-note calculator-qty-limit-note_reached calculator-footer-qty-note"
              >{{ itemCountLimitNote }}</span>
            </div>
          </div>

          <div
            v-if="product && isNonstandard"
            class="calculator-footer-available calculator-footer-available_warning"
          >
            {{ t('nonstandardLabel') }}
            <span class="calculator-footer-note">
              <i18n-t keypath="nonstandardNote">
                <template #link>
                  <NuxtLink :to="resolve('/contacts')">{{ t('contactUs') }}</NuxtLink>
                </template>
              </i18n-t>
            </span>
          </div>
          <ul v-else-if="selectedExtras.length" class="calculator-footer-chips">
            <li v-for="extra in selectedExtras" :key="extra.key">
              <button type="button" class="calculator-footer-chip" @click="goToCategory(extra.categoryId)">{{ extra.name }}</button>
            </li>
          </ul>

          <p v-if="submitError" class="calculator-footer-error" role="alert">{{ submitError }}</p>

          <div class="calculator-footer-actions">
            <button
              v-if="isEditingItem"
              type="button"
              class="calculator-footer-btn calculator-footer-btn_secondary"
              :disabled="submitting"
              @click="close"
            >{{ t('cancel') }}</button>
            <button
              type="button"
              class="calculator-footer-btn"
              :class="{ 'calculator-footer-btn_loading': submitting }"
              :disabled="!canAddToCart || submitting"
              @click="submit"
            >
              <span v-if="submitting" class="calculator-footer-btn-spinner" aria-hidden="true"></span>
              <span class="calculator-footer-btn-label" :class="{ 'calculator-footer-btn-label_hidden': submitting }">
                {{ isEditingItem ? t('apply') : t('addToCart') }}
              </span>
            </button>
          </div>
        </template>
      </div>
    </template>
  </Drawer>
</template>

<i18n>
{
  "ru": {
    "title": "Калькулятор",
    "loading": "Загрузка…",
    "loadError": "Не удалось загрузить товар",
    "quoteError": "Не удалось посчитать цену",
    "itemGone": "Этой позиции уже нет в корзине",
    "total": "Итого",
    "addToCart": "В корзину",
    "apply": "Применить",
    "cancel": "Отменить",
    "available": "На складе {count} шт.",
    "backorder": "Под заказ до {days} рабочих дней",
    "notAvailable": "Нет в наличии",
    "none": "Не нужно",
    "close": "Закрыть",
    "decreaseQty": "Уменьшить количество",
    "increaseQty": "Увеличить количество",
    "incompatibleWith": "Несовместимо с «{name}»",
    "nonstandardLabel": "Выбрана нестандартная конфигурация.",
    "nonstandardNote": "Чтобы заказать — {link}",
    "contactUs": "свяжитесь с нами",
    "qtyLimitAvailable": "Доступно ещё: {n}",
    "qtyLimitReached": "Достигнут лимит: максимум {n}",
    "priceBreakdownLabel": "Из чего складывается сумма",
    "basePrice": "Базовая цена",
    "itemCountLabel": "Количество",
    "maxPerOrderReached": "Максимум {n} шт. в одном заказе",
    "newTab": "откроется в новой вкладке"
  },
  "en": {
    "title": "Calculator",
    "loading": "Loading…",
    "loadError": "Could not load the product",
    "quoteError": "Could not calculate the price",
    "itemGone": "This item is no longer in the basket",
    "total": "Total",
    "addToCart": "Add to basket",
    "apply": "Apply",
    "cancel": "Cancel",
    "available": "In stock {count} pcs.",
    "backorder": "On order up to {days} business days",
    "notAvailable": "Not available",
    "none": "Not needed",
    "close": "Close",
    "decreaseQty": "Decrease quantity",
    "increaseQty": "Increase quantity",
    "incompatibleWith": "Incompatible with \"{name}\"",
    "nonstandardLabel": "Non-standard configuration is chosen.",
    "nonstandardNote": "To order it, {link}",
    "contactUs": "contact us",
    "qtyLimitAvailable": "Available: {n} more",
    "qtyLimitReached": "Limit reached: maximum {n}",
    "priceBreakdownLabel": "How the total is calculated",
    "basePrice": "Base price",
    "itemCountLabel": "Quantity",
    "maxPerOrderReached": "Maximum {n} pcs. per order",
    "newTab": "opens in a new tab"
  }
}
</i18n>

<style>
[data-pc-name="drawer"][data-pc-section="mask"] {
  z-index: 1100;
  background: rgba(0, 0, 0, 0.5);
}

.calculator[data-pc-section="root"] {
  --focus-color: #448500;
  width: 100%;
  height: 100%;
  background: #fff;
  box-shadow: -2px 0 16px rgba(0, 0, 0, 0.15);
  display: flex;
  flex-direction: column;
  line-height: normal;
}

.calculator[data-pc-section="root"].p-drawer-enter-from,
.calculator[data-pc-section="root"].p-drawer-leave-to {
  transform: translateX(100%);
}

.calculator[data-pc-section="root"].p-drawer-enter-active,
.calculator[data-pc-section="root"].p-drawer-leave-active {
  transition: transform 0.3s ease;
}

.calculator-inner {
  max-width: 1400px;
  width: 100%;
  margin: 0 auto;
  padding: 0 12px;
  box-sizing: border-box;
}

.calculator [data-pc-section="header"],
.calculator [data-pc-section="footer"] {
  width: 100%;
  box-sizing: border-box;
  padding-left: max(24px, calc((100% - 1400px) / 2 + 24px));
  padding-right: max(24px, calc((100% - 1400px) / 2 + 24px));
}

.calculator [data-pc-section="header"] {
  padding-right: 24px;
  flex: 0 0 auto;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--border-color, #dcdcdc);
}

.calculator-title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  overflow: hidden;
}

.calculator-title-image {
  display: flex;
  flex-shrink: 0;
  width: 52px;
  height: 52px;
}

.calculator-title-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 8px;
  background: #fff;
}

.calculator-title {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  overflow: hidden;
}

.calculator-title-eyebrow {
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-muted-color, #6b6b6b);
}

.calculator-title-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.calculator-title-main {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--text-strong-color, #000);
  text-decoration: none;
}

a.calculator-title-main:hover {
  color: var(--primary-color, #5cb300);
  text-decoration: underline;
}

.calculator-title-availability {
  flex-shrink: 0;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 12px;
  line-height: 1.3;
  color: var(--text-muted-color, #6b6b6b);
  white-space: nowrap;
}

.calculator-title-qty {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 6px;
}

.calculator-title-qty-note {
  margin: 0;
  font-size: 11px;
  white-space: nowrap;
}

.calculator-title-image-skeleton {
  flex-shrink: 0;
  width: 52px;
  height: 52px;
  border-radius: 8px;
}

.calculator-title-skeleton-text {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.calculator-title-eyebrow-skeleton {
  width: 70px;
  height: 10px;
  border-radius: 4px;
}

.calculator-title-main-skeleton {
  width: 180px;
  height: 18px;
  border-radius: 4px;
}

/* PrimeVue gives the close button no class of its own */
.calculator [data-pc-section="header"] button[data-pc-name="pcclosebutton"] {
  flex-shrink: 0;
  align-self: flex-start;
  margin-top: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  cursor: pointer;
  color: var(--text-muted-color, #6b6b6b);
}

.calculator [data-pc-section="content"] {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0;
}

.calculator [data-pc-section="footer"] {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 16px;
  padding-bottom: 16px;
  border-top: 1px solid var(--border-color, #dcdcdc);
}

.calculator-footer-chips {
  flex: 1 1 auto;
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.calculator-footer-chip {
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 13px;
  color: var(--text-strong-color, #000);
  background: var(--gray-color, #f0f0f0);
  border: none;
  border-radius: 999px;
  padding: 4px 10px;
  white-space: nowrap;
  cursor: pointer;
  transition: background 0.15s ease;
}

.calculator-footer-chip:hover {
  background: #e4e4e4;
}

.calculator-footer-chip:focus-visible {
  outline: 2px solid var(--focus-color, #448500);
  outline-offset: 2px;
}

.calculator-footer-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.calculator-footer-top-row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.calculator-footer-qty-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.calculator-footer-qty-label {
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-strong-color, #000);
}

.calculator-footer-qty-note {
  margin: 0;
}

.calculator-footer-price {
  flex-shrink: 0;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  display: flex;
  align-items: baseline;
  gap: 4px;
  min-height: 48px;
}

.calculator-footer-price-label {
  font-size: 22px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-strong-color, #000);
  margin-right: 4px;
}

.calculator-footer-price-value {
  font-size: 48px;
  line-height: 1;
  font-weight: 700;
  letter-spacing: -1px;
  color: var(--primary-color, #5cb300);
  white-space: nowrap;
  transition: opacity 0.15s ease;
}

.calculator-footer-price-value_stale {
  opacity: 0.5;
}

.calculator-footer-error {
  margin: 0;
  font-size: 14px;
  color: var(--danger-color, #f0001c);
}

.calculator-currency {
  font-size: 0.45em;
}

.calculator-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.calculator-price-breakdown-wrap {
  position: relative;
  flex-shrink: 0;
  align-self: center;
}

.calculator-price-breakdown-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 50%;
  background: var(--gray-color, #ececec);
  color: var(--text-muted-color, #6b6b6b);
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.calculator-price-breakdown-btn:hover {
  background: var(--primary-color, #5cb300);
  color: #fff;
}

.calculator-price-breakdown-popover {
  position: absolute;
  z-index: 10;
  bottom: calc(100% + 10px);
  left: 0;
  width: 280px;
  max-width: calc(100vw - 48px);
  padding: 12px 14px;
  border: 1px solid var(--border-color, #dcdcdc);
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 14px;
  color: var(--text-body-color, #4a4a4a);
  cursor: default;
}

.calculator-price-breakdown-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 0;
  white-space: nowrap;
}

.calculator-price-breakdown-row span:first-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.calculator-price-breakdown-row_total {
  margin-top: 4px;
  padding-top: 8px;
  border-top: 1px solid var(--border-color, #dcdcdc);
  font-weight: 700;
  color: var(--text-strong-color, #000);
}

.calculator-footer-available {
  flex: 1 1 auto;
  text-align: center;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 16px;
  color: var(--text-strong-color, #000);
}

.calculator-footer-available_warning {
  color: var(--danger-color, #f0001c);
  font-weight: 700;
}

.calculator-footer-note {
  display: block;
  font-weight: 400;
  font-size: 14px;
}

.calculator-footer-note a {
  color: var(--link-color, #00b7f4);
  text-decoration: none;
}

.calculator-footer-note a:hover {
  text-decoration: underline;
}

.calculator-footer-actions {
  flex-shrink: 0;
  margin-left: auto;
  display: flex;
  gap: 8px;
}

.calculator-footer-price-skeleton {
  width: 180px;
  height: 40px;
}

.calculator-footer-btn-skeleton {
  width: 160px;
  height: 48px;
}

.calculator-footer-btn {
  position: relative;
  flex-shrink: 0;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 16px;
  font-weight: 700;
  color: #fff;
  background: var(--primary-color, #5cb300);
  border: 1px solid var(--primary-color, #5cb300);
  border-radius: 4px;
  padding: 12px 24px;
  cursor: pointer;
}

.calculator-footer-btn:hover:not(:disabled) {
  background: var(--primary-color-hover, #4d9900);
}

.calculator-footer-btn:disabled {
  background: #aeaeae;
  border-color: #aeaeae;
  cursor: default;
}

.calculator-footer-btn_loading:disabled {
  background: var(--primary-color, #5cb300);
  border-color: var(--primary-color, #5cb300);
  opacity: 0.7;
}

.calculator-footer-btn_secondary.calculator-footer-btn_loading:disabled {
  background: var(--gray-color, #f0f0f0);
  border-color: var(--gray-color, #f0f0f0);
}

.calculator-footer-btn:focus-visible {
  outline: 2px solid var(--focus-color, #448500);
  outline-offset: 2px;
}

.calculator-footer-btn_secondary {
  color: var(--text-strong-color, #000);
  background: var(--gray-color, #f0f0f0);
  border-color: var(--gray-color, #f0f0f0);
}

.calculator-footer-btn_secondary:hover:not(:disabled) {
  background: #e4e4e4;
}

.calculator-footer-btn-label_hidden {
  visibility: hidden;
}

.calculator-footer-btn-spinner {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 18px;
  height: 18px;
  margin: -9px 0 0 -9px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: calculator-footer-btn-spin 0.7s linear infinite;
}

@keyframes calculator-footer-btn-spin {
  to { transform: rotate(360deg); }
}

.calculator-status {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 18px;
  color: var(--text-muted-color, #6b6b6b);
  padding: 24px;
}

.calculator-status_error {
  color: var(--danger-color, #f0001c);
}

.calculator-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  width: 100%;
}

.calculator-inner {
  display: flex;
  height: 100%;
}

.calculator-panel {
  flex: 1 1 auto;
  min-width: 0;
  overflow-y: auto;
  padding: 20px 12px;
}

.calculator-accordion {
  height: 100%;
  overflow-y: auto;
  padding: 0 12px;
}

.calculator-accordion-item {
  border-bottom: 1px solid var(--border-color, #dcdcdc);
}

.calculator-accordion-item:first-child {
  border-top: 1px solid var(--border-color, #dcdcdc);
}

.calculator-accordion-header {
  width: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border: none;
  border-radius: 8px;
  background: none;
  padding: 14px 12px;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 16px;
  color: var(--text-strong-color, #000);
  text-align: left;
  cursor: pointer;
}

.calculator-accordion-header_open {
  background: #eaf5de;
  color: var(--primary-color, #5cb300);
}

.calculator-accordion-name {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calculator-accordion-header_open .calculator-accordion-name {
  font-weight: 700;
}

.calculator-accordion-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  max-width: 55%;
  font-size: 14px;
  color: var(--text-muted-color, #6b6b6b);
}

.calculator-accordion-hint-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calculator-accordion-chevron {
  flex-shrink: 0;
  width: 10px;
  height: 6px;
  color: #a0a0a0;
  transition: transform 0.15s ease;
}

.calculator-accordion-header_open .calculator-accordion-chevron {
  transform: rotate(180deg);
}

.calculator-accordion-header:focus-visible {
  outline: 2px solid var(--focus-color, #448500);
  outline-offset: -2px;
}

.calculator-accordion-content {
  padding: 0 12px 16px;
}

.calculator-intro {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin: 0 0 16px;
}

.calculator-intro-image {
  flex: 0 0 auto;
}

.calculator-intro-image img {
  display: block;
  width: auto;
  max-width: 160px;
  height: auto;
  max-height: 120px;
  object-fit: contain;
  border-radius: 8px;
}

.calculator-description {
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 16px;
  line-height: 1.5;
  color: var(--text-muted-color, #6b6b6b);
  margin: 0;
}

@media (max-width: 520px) {
  .calculator-intro {
    flex-direction: column;
    gap: 12px;
  }
}

.calculator-description p {
  margin: 0 0 6px;
}

.calculator-description a {
  color: var(--link-color, #00b7f4);
  text-decoration: none;
}

.calculator-description a:hover {
  text-decoration: underline;
}

.calculator-qty-limit-note {
  margin: 0 0 12px;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 13px;
  color: var(--text-muted-color, #6b6b6b);
}

.calculator-qty-limit-note_reached {
  color: #cc0018;
  font-weight: 700;
}

.calculator-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.calculator-list_col {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px 16px;
}

@keyframes calculator-skeleton-pulse {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}

.calculator-skeleton-block {
  background: var(--gray-color, #ececec);
  border-radius: 8px;
  animation: calculator-skeleton-pulse 1.4s ease-in-out infinite;
}

.calculator-skeleton-nav {
  flex: 0 0 280px;
  margin-right: 32px;
  padding: 12px 0;
  display: flex;
  flex-direction: column;
}

.calculator-skeleton-nav-item {
  height: 45px;
  margin: 0 8px 4px;
}

.calculator-skeleton-panel {
  flex: 1 1 auto;
  padding: 20px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.calculator-skeleton-card {
  height: 58px;
}

@media (prefers-reduced-motion: reduce) {
  [data-pc-name="drawer"],
  [data-pc-name="drawer"] * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }

  .calculator-card_clickable:hover {
    transform: none;
  }
}

@media (max-width: 900px) {
  .calculator-list_col {
    grid-template-columns: 1fr;
  }

  .calculator-skeleton {
    flex-direction: column;
  }

  .calculator-skeleton-nav {
    flex: 0 0 auto;
    width: 100%;
    flex-direction: row;
    margin-right: 0;
    padding: 8px 0;
  }

  .calculator-skeleton-nav-item {
    flex: 1 1 0;
    height: 36px;
    margin: 0 8px;
  }

  .calculator-footer-main {
    flex-wrap: wrap;
    gap: 10px;
  }

  .calculator-footer-top-row {
    flex: 1 1 100%;
    justify-content: space-between;
  }

  .calculator-footer-price {
    min-height: auto;
  }

  .calculator-footer-price-label {
    font-size: 15px;
  }

  .calculator-footer-price-value {
    font-size: 26px;
    letter-spacing: -0.5px;
  }

  .calculator-footer-available {
    flex: 1 1 100%;
    font-size: 14px;
  }

  .calculator-footer-chips {
    display: none;
  }

  .calculator-footer-actions {
    flex: 1 1 100%;
    margin-left: 0;
  }

  .calculator-footer-actions .calculator-footer-btn {
    flex: 1 1 0;
  }

  .calculator-footer-price-skeleton {
    width: 140px;
    height: 32px;
  }

  .calculator-footer-btn-skeleton {
    width: 100%;
    height: 44px;
  }
}
</style>
