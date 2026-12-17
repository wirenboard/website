<script setup lang="ts">
import Drawer from 'primevue/drawer';
import type { FetchError } from 'ofetch';
import { basketExportUrl, fetchBasket } from '~/api/basket';
import BasketIcon from '~/assets/icons/basket.svg';
import type { BasketItem, CatalogMoney } from '#shared/types';

const { t, locale } = useI18n();
const { resolve } = useSiteLink();
const localePath = useLocalePath();
const {
  basket, isOpen, close, addItem, changeItem, removeItem, clear, validate, highlighted,
} = useBasket();
const { open: openCalculator } = useCalculator();

const loading = ref(false);
const loadError = ref<string | null>(null);
const actionError = ref<string | null>(null);
const busyItems = reactive(new Set<string>());
const clearing = ref(false);
const confirmClear = ref(false);
const checkingOut = ref(false);

const errorMessage = (e: unknown) => (e as FetchError).data?.message ?? t('actionError');

const items = computed(() => basket.value?.items ?? []);
const isEmpty = computed(() => Boolean(basket.value && !basket.value.items.length));

const money = (value: CatalogMoney) => {
  const { value: amount, currency } = localPrice(value, locale.value);
  return formatPrice(amount, currency);
};
const total = computed(() => (basket.value ? localPrice(basket.value.total, locale.value) : null));

const discountRows = computed(() => {
  const b = basket.value;
  if (!b) return [];
  return [
    { key: 'promocode', label: t('promocodeDiscount'), money: b.promocode_discount },
    { key: 'bulk', label: t('bulkDiscount'), money: b.bulk_discount },
    { key: 'partner', label: t('partnerDiscount'), money: b.partner_discount },
  ].filter((row) => row.money.rub > 0);
});

// a slow answer must not replace the basket the person has changed since
let loadId = 0;
const refresh = async () => {
  const id = ++loadId;
  loading.value = !basket.value;
  loadError.value = null;
  try {
    const fresh = await fetchBasket(locale.value);
    if (id === loadId) basket.value = fresh;
  } catch (e) {
    if (id === loadId) loadError.value = errorMessage(e);
  } finally {
    if (id === loadId) loading.value = false;
  }
};

watch(isOpen, (open) => {
  if (!open) return;
  actionError.value = null;
  confirmClear.value = false;
  refresh();
}, { immediate: true });

useBodyScrollLock(isOpen);

// PrimeVue does not give the focus back to what opened the drawer
let opener: HTMLElement | null = null;
let handingOver = false;
watch(isOpen, (open) => {
  if (open) opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
}, { immediate: true });
const route = useRoute();
watch(() => route.fullPath, () => {
  if (!isOpen.value) return;
  handingOver = true;
  close();
});

const afterHide = () => {
  if (!handingOver && opener?.isConnected) opener.focus();
  handingOver = false;
  opener = null;
};

const run = async (action: () => Promise<unknown>) => {
  actionError.value = null;
  ++loadId;
  try {
    await action();
  } catch (e) {
    actionError.value = errorMessage(e);
  }
};

const withItem = async (id: string, action: () => Promise<unknown>) => {
  busyItems.add(id);
  await run(action);
  busyItems.delete(id);
};

const pendingCounts = reactive(new Map<string, number>());
const countTimers = new Map<string, ReturnType<typeof setTimeout>>();
const shownCount = (id: string, count: number) => pendingCounts.get(id) ?? count;

const setCount = (id: string, count: number) => {
  pendingCounts.set(id, count);
  clearTimeout(countTimers.get(id));
  countTimers.set(id, setTimeout(async () => {
    countTimers.delete(id);
    await withItem(id, () => changeItem(id, { count }));
    if (pendingCounts.get(id) === count) pendingCounts.delete(id);
  }, 300));
};

onScopeDispose(() => countTimers.forEach((timer) => clearTimeout(timer)));

const editItem = (id: string) => {
  handingOver = true;
  close();
  openCalculator({ itemId: id });
};

const UNDO_TIME = 6000;
const removed = shallowRef<BasketItem | null>(null);
const restoring = ref(false);
let undoTimer: ReturnType<typeof setTimeout> | undefined;

const forgetRemoved = () => {
  clearTimeout(undoTimer);
  removed.value = null;
};

const focusAfterRemoval = (index: number) => {
  const next = items.value[index] ?? items.value[index - 1];
  const target = next
    ? document.querySelector<HTMLElement>(`#basket-item-${next.id} .basket-item-remove`)
    : document.querySelector<HTMLElement>('.basket-undo-btn, .basket-empty .basket-btn');
  target?.focus();
};

const remove = async (item: BasketItem) => {
  const index = items.value.findIndex((entry) => entry.id === item.id);
  const hadFocus = Boolean(document.activeElement?.closest(`#basket-item-${item.id}`));
  await withItem(item.id, async () => {
    await removeItem(item.id);
    clearTimeout(undoTimer);
    removed.value = item;
    undoTimer = setTimeout(forgetRemoved, UNDO_TIME);
  });
  if (!hadFocus) return;
  await nextTick();
  focusAfterRemoval(index);
};

// it comes back at the end of the list: the API has no place to put it
const restore = async () => {
  const item = removed.value;
  if (!item || restoring.value) return;
  clearTimeout(undoTimer);
  restoring.value = true;
  const before = new Set(items.value.map((entry) => entry.id));
  await run(async () => {
    const options = Object.fromEntries(item.options
      .filter((option) => option.value_id !== null)
      .map((option) => [option.option_id, option.value_id!]));
    const components = item.components.map(({ component_id, product_id, qty }) => ({ component_id, product_id, qty }));
    const fresh = await addItem(item.product.id, { count: item.count, options, components });
    const added = fresh.items.find((entry) => !before.has(entry.id));
    if (added && item.exchange_lead_time) await changeItem(added.id, { exchange_lead_time: true });
    removed.value = null;
  });
  restoring.value = false;
};

onScopeDispose(() => clearTimeout(undoTimer));
watch(isOpen, (open) => {
  if (!open) forgetRemoved();
});

const flashId = ref<string | null>(null);
let flashTimer: ReturnType<typeof setTimeout> | undefined;
watch([isOpen, loading, highlighted, items], async ([open, busy, id]) => {
  if (!open || busy || !id || !items.value.some((item) => item.id === id)) return;
  highlighted.value = null;
  await nextTick();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(`basket-item-${id}`)?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  flashId.value = id;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => (flashId.value = null), 1600);
}, { flush: 'post' });
onScopeDispose(() => clearTimeout(flashTimer));

const askClear = async (ask: boolean) => {
  confirmClear.value = ask;
  await nextTick();
  document.getElementById(ask ? 'basket-clear-no' : 'basket-clear')?.focus();
};

const doClear = async () => {
  clearing.value = true;
  await run(clear);
  clearing.value = false;
  confirmClear.value = false;
  await nextTick();
  document.querySelector<HTMLElement>('.basket-empty .basket-btn, #basket-clear')?.focus();
};


const checkout = async () => {
  if (!basket.value?.items.length || checkingOut.value) return;
  checkingOut.value = true;
  actionError.value = null;
  try {
    const result = await validate();
    if (!result.ok) {
      actionError.value = result.message;
      return;
    }
    handingOver = true;
    close();
    await navigateTo(localePath('/order'));
  } catch (e) {
    actionError.value = errorMessage(e);
  } finally {
    checkingOut.value = false;
  }
};

const exportUrl = computed(() => basketExportUrl(locale.value));
const catalogUrl = computed(() => resolve('/catalog'));
const catalogSections = computed(() => (
  siteNavigation(locale.value, 'header').find((item) => item.to === '/catalog')?.children ?? []
).slice(0, 4).map((item) => ({ label: item.label, to: resolve(item.to) })));
</script>

<template>
  <Drawer
    v-model:visible="isOpen"
    position="right"
    class="basket"
    aria-labelledby="basket-title"
    :close-button-props="{ 'aria-label': t('close') }"
    @hide="close"
    @after-hide="afterHide"
  >
    <template #header>
      <div class="basket-header" :class="{ 'basket-header_confirm': confirmClear }">
        <h2 id="basket-title" class="basket-title">
          {{ t('title') }}
          <template v-if="basket?.count">
            <span class="basket-title-count" aria-hidden="true">{{ basket.count }}</span>
            <span class="basket-sr-only">, {{ t('count', { n: basket.count }, basket.count) }}</span>
          </template>
        </h2>
        <div v-if="items.length" class="basket-header-actions">
          <a :href="exportUrl" class="basket-header-btn" download>
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 2v8m0 0L5 7m3 3l3-3M2.5 11.5v2h11v-2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span class="basket-header-label">{{ t('export') }}</span>
          </a>
          <span v-if="confirmClear" class="basket-header-group" role="group" aria-labelledby="basket-clear-question">
            <span id="basket-clear-question" class="basket-header-confirm">{{ t('clearConfirm') }}</span>
            <button
              type="button"
              class="basket-header-btn basket-header-btn_danger"
              :aria-disabled="clearing || undefined"
              @click="!clearing && doClear()"
            >{{ t('yes') }}</button>
            <button
              id="basket-clear-no"
              type="button"
              class="basket-header-btn"
              :aria-disabled="clearing || undefined"
              @click="!clearing && askClear(false)"
            >{{ t('no') }}</button>
          </span>
          <button v-else id="basket-clear" type="button" class="basket-header-btn" @click="askClear(true)">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M2.5 4h11M6.5 4V2.5h3V4M4 4l.7 9.1a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9L12 4M6.75 6.5v5M9.25 6.5v5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <span class="basket-header-label">{{ t('clear') }}</span>
          </button>
        </div>
      </div>
    </template>

    <div v-if="loading" class="basket-body" role="status" :aria-label="t('loading')">
      <div v-for="n in 3" :key="n" class="basket-skeleton-item">
        <div class="basket-skeleton-block basket-skeleton-image"></div>
        <div class="basket-skeleton-lines">
          <div class="basket-skeleton-block basket-skeleton-line"></div>
          <div class="basket-skeleton-block basket-skeleton-line basket-skeleton-line_short"></div>
        </div>
      </div>
    </div>
    <div v-else-if="loadError && !basket" class="basket-status basket-status_error" role="alert">{{ loadError }}</div>
    <div v-else-if="isEmpty" class="basket-status basket-empty">
      <BasketIcon class="basket-empty-icon" aria-hidden="true" />
      <p class="basket-empty-title">{{ t('empty') }}</p>
      <NuxtLink :to="catalogUrl" class="basket-btn">{{ t('toCatalog') }}</NuxtLink>
      <nav v-if="catalogSections.length" class="basket-empty-sections" :aria-label="t('sections')">
        <NuxtLink v-for="section in catalogSections" :key="section.to" :to="section.to" class="basket-header-btn">
          {{ section.label }}
        </NuxtLink>
      </nav>
    </div>

    <div v-else-if="basket" class="basket-body">
      <Alert v-if="basket.merged" variant="info" class="basket-alert">{{ t('merged') }}</Alert>
      <Alert v-for="entry in basket.limited" :key="entry.component_id" variant="warning" class="basket-alert">
        {{ entry.message }}
      </Alert>

      <ul class="basket-items">
        <BasketItem
          v-for="item in items"
          :key="item.id"
          :item="item"
          :count="shownCount(item.id, item.count)"
          :busy="busyItems.has(item.id)"
          :flash="flashId === item.id"
          @count="setCount(item.id, $event)"
          @edit="editItem(item.id)"
          @remove="remove(item)"
          @exchange-lead-time="withItem(item.id, () => changeItem(item.id, { exchange_lead_time: $event }))"
        />
      </ul>

    </div>

    <template #footer>
      <div v-if="removed" class="basket-undo" role="status">
        <span class="basket-undo-text">{{ t('removed', { name: removed.product.name }) }}</span>
        <button type="button" class="basket-undo-btn" :disabled="restoring" @click="restore">{{ t('undo') }}</button>
      </div>
      <div v-if="basket && items.length" class="basket-footer">
        <Alert v-if="locale === 'ru'" variant="info" class="basket-bill-info">{{ t('billInfo') }}</Alert>
        <dl v-if="discountRows.length" class="basket-sums">
          <div class="basket-sums-row">
            <dt>{{ t('itemsSum') }}</dt>
            <dd>{{ money(basket.items_sum) }}</dd>
          </div>
          <div v-for="row in discountRows" :key="row.key" class="basket-sums-row basket-sums-row_discount">
            <dt>{{ row.label }}</dt>
            <dd>−{{ money(row.money) }}</dd>
          </div>
        </dl>

        <p v-if="actionError" class="basket-error" role="alert">{{ actionError }}</p>
        <p v-else-if="!basket.order_allowed" id="basket-cannot-order" class="basket-error">{{ t('cannotOrder') }}</p>

        <div class="basket-footer-row basket-footer-row_main">
          <div class="basket-total-wrap">
            <span v-if="basket.max_lead_time_days" class="basket-lead-time">
              {{ t('leadTime', { n: basket.max_lead_time_days }, basket.max_lead_time_days) }}
            </span>
            <div class="basket-total" aria-live="polite" aria-atomic="true">
              <span class="basket-total-label">{{ t('total') }}:</span>
              <span v-if="total" class="basket-total-value">
                <template v-if="total.currency === 'EUR'">
                  <span class="basket-currency">€</span>{{ formatAmount(total.value, 'EUR') }}
                </template>
                <template v-else>
                  {{ formatAmount(total.value, 'RUB') }}&nbsp;<span class="basket-currency">₽</span>
                </template>
              </span>
            </div>
          </div>
          <button
            type="button"
            class="basket-btn"
            :class="{ 'basket-btn_loading': checkingOut }"
            :disabled="!basket.order_allowed || checkingOut"
            :aria-describedby="!basket.order_allowed && !actionError ? 'basket-cannot-order' : undefined"
            @click="checkout"
          >
            <span v-if="checkingOut" class="basket-btn-spinner" aria-hidden="true"></span>
            <span :class="{ 'basket-btn-label_hidden': checkingOut }">{{ t('checkout') }}</span>
          </button>
        </div>
      </div>
      <p v-else-if="actionError" class="basket-error" role="alert">{{ actionError }}</p>
    </template>
  </Drawer>
</template>

<i18n>
{
  "ru": {
    "title": "Корзина",
    "count": "{n} товар | {n} товара | {n} товаров",
    "close": "Закрыть",
    "loading": "Загрузка…",
    "actionError": "Не удалось изменить корзину. Попробуйте ещё раз",
    "export": "Скачать xlsx",
    "clear": "Очистить",
    "clearConfirm": "Очистить корзину?",
    "yes": "Да",
    "no": "Нет",
    "empty": "Ваша корзина пуста.",
    "toCatalog": "Перейти в каталог",
    "sections": "Разделы каталога",
    "removed": "«{name}» удалён из корзины",
    "undo": "Вернуть",
    "merged": "Мы добавили сюда товары, которые вы положили в корзину до входа.",
    "freeDelivery": "Бесплатная доставка",
    "itemsSum": "Товары",
    "promocodeDiscount": "Скидка по промокоду",
    "bulkDiscount": "Скидка за количество",
    "partnerDiscount": "Партнёрская скидка",
    "total": "Итого",
    "leadTime": "Отгрузка до {n} рабочего дня | Отгрузка до {n} рабочих дней | Отгрузка до {n} рабочих дней",
    "billInfo": "Счёт на юр. лицо можно получить, указав ИНН при оформлении заказа",
    "cannotOrder": "Некоторых товаров нет в наличии — уберите их из корзины, чтобы оформить заказ",

    "checkout": "Оформить заказ"
  },
  "en": {
    "title": "Basket",
    "count": "{n} item | {n} items",
    "close": "Close",
    "loading": "Loading…",
    "actionError": "Could not change the basket. Please try again",
    "export": "Download xlsx",
    "clear": "Clear",
    "clearConfirm": "Clear the basket?",
    "yes": "Yes",
    "no": "No",
    "empty": "Your basket is empty.",
    "toCatalog": "Go to the catalog",
    "sections": "Catalog sections",
    "removed": "\"{name}\" was removed from the basket",
    "undo": "Undo",
    "merged": "We have added the products you put into the basket before logging in.",
    "freeDelivery": "Free delivery",
    "itemsSum": "Products",
    "promocodeDiscount": "Promo code discount",
    "bulkDiscount": "Quantity discount",
    "partnerDiscount": "Partner discount",
    "total": "Total",
    "leadTime": "Ships within {n} business day | Ships within {n} business days",
    "cannotOrder": "Some products are not available — remove them from the basket to check out",

    "checkout": "Checkout"
  }
}
</i18n>

<style>
.basket[data-pc-section="root"] {
  --focus-color: #448500;
  width: 720px;
  max-width: 100%;
  /* the fixed mask is the visible area; 100vh on phones runs under the browser's toolbar */
  height: 100%;
  background: #fff;
  box-shadow: -2px 0 16px rgba(0, 0, 0, 0.15);
  display: flex;
  flex-direction: column;
  /* a foreign [data-pc-section="root"] rule sets line-height: 0, which clips small text */
  line-height: normal;
  font-family: 'Plumb', sans-serif;
}

.basket[data-pc-section="root"].p-drawer-enter-from,
.basket[data-pc-section="root"].p-drawer-leave-to {
  transform: translateX(100%);
}

.basket[data-pc-section="root"].p-drawer-enter-active,
.basket[data-pc-section="root"].p-drawer-leave-active {
  transition: transform 0.3s ease;
}

.basket [data-pc-section="header"] {
  flex: 0 0 auto;
  min-height: 64px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 16px 0 24px;
  border-bottom: 1px solid var(--border-color, #dcdcdc);
}

.basket [data-pc-section="header"] button[data-pc-name="pcclosebutton"] {
  flex-shrink: 0;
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

.basket-header {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 12px 0;
}

.basket-title {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 22px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-strong-color, #000);
}

.basket-title-count {
  flex-shrink: 0;
  min-width: 24px;
  height: 24px;
  padding: 0 8px;
  box-sizing: border-box;
  line-height: 24px;
  border-radius: 999px;
  background: var(--primary-color, #5cb300);
  color: #fff;
  font-size: 14px;
  letter-spacing: 0;
  text-align: center;
}

.basket-header-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
}

.basket-header-group {
  display: flex;
  align-items: center;
  gap: 6px;
}

.basket-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.basket-header-confirm {
  font-size: 14px;
  color: var(--text-strong-color, #000);
}

.basket-header-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1px solid var(--border-color, #dcdcdc);
  border-radius: 999px;
  background: #fff;
  font-family: inherit;
  font-size: 14px;
  color: var(--text-strong-color, #000);
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.basket-header-btn svg {
  width: 16px;
  height: 16px;
}

.basket-header-btn:hover:not(:disabled):not([aria-disabled="true"]) {
  border-color: var(--primary-color, #5cb300);
  color: var(--primary-color-hover, #4d9900);
}

.basket-header-btn_danger {
  border-color: var(--danger-color, #f0001c);
  background: var(--danger-color, #f0001c);
  color: #fff;
}

.basket-header-btn_danger:hover:not(:disabled):not([aria-disabled="true"]) {
  border-color: #cc0018;
  background: #cc0018;
  color: #fff;
}

.basket-header-btn:focus-visible,
.basket-btn:focus-visible {
  outline: 2px solid var(--focus-color, #448500);
  outline-offset: 2px;
}

.basket [data-pc-section="content"] {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding: 0 24px;
}

.basket-body {
  display: flex;
  flex-direction: column;
  padding-bottom: 20px;
}

.basket-items {
  list-style: none;
  margin: 0;
  padding: 0;
}

.basket-alert {
  margin-top: 16px;
  font-size: 14px;
}

.basket .basket-bill-info.wb-alert {
  padding: 6px 10px;
  font-size: 14px;
  line-height: 1.4;
}

.basket-status {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 24px;
  font-size: 18px;
  text-align: center;
  color: var(--text-muted-color, #6b6b6b);
}

.basket-status p {
  margin: 0;
}

.basket-empty-icon {
  width: 64px;
  height: 64px;
  color: var(--border-color-hover, #94a3b8);
}

.basket-empty-title {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-strong-color, #000);
}

.basket-empty-sections {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  max-width: 480px;
  margin-top: 8px;
}

.basket-undo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  padding: 8px 8px 8px 14px;
  border-radius: 8px;
  border: 1px solid var(--border-color, #dcdcdc);
  background: var(--gray-color, #f5f5f5);
  color: var(--text-strong-color, #000);
  font-size: 14px;
}

.basket-undo-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.basket-undo-btn {
  flex-shrink: 0;
  padding: 6px 14px;
  border: 1px solid var(--border-color, #dcdcdc);
  border-radius: 999px;
  background: #fff;
  color: var(--text-strong-color, #000);
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.basket-undo-btn:hover:not(:disabled) {
  border-color: var(--primary-color, #5bb200);
  color: var(--primary-color-hover, #4d9900);
}

.basket-undo-btn:focus-visible {
  outline: 2px solid var(--focus-color, #448500);
  outline-offset: 2px;
}

.basket-status_error {
  color: var(--danger-color, #f0001c);
}


.basket-error {
  margin: 0;
  font-size: 14px;
  color: var(--danger-color, #f0001c);
}

.basket [data-pc-section="footer"] {
  flex: 0 0 auto;
  padding: 12px 24px calc(12px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--border-color, #dcdcdc);
}

/* nothing to say under an empty basket; v-if leaves only comments, which :empty ignores */
.basket [data-pc-section="footer"]:empty {
  display: none;
}

.basket-footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.basket-sums {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 14px;
  color: var(--text-body-color, #4a4a4a);
}

.basket-sums-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.basket-sums-row dd {
  margin: 0;
  white-space: nowrap;
}

.basket-sums-row_discount dd {
  color: var(--primary-color-hover, #4d9900);
}

.basket-footer-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 16px;
}

.basket-total {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.basket-footer-row_main {
  flex-wrap: nowrap;
  align-items: flex-end;
}

.basket-total-label {
  font-size: 18px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-strong-color, #000);
}

.basket-total-value {
  font-size: 34px;
  line-height: 1;
  font-weight: 700;
  letter-spacing: -1px;
  color: var(--primary-color, #5cb300);
  white-space: nowrap;
}

.basket-currency {
  font-size: 0.45em;
}


.basket-total-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.basket-total-wrap .basket-lead-time {
  color: var(--text-body-color, #4a4a4a);
}

.basket-lead-time,
.basket-note {
  margin: 0;
  font-size: 14px;
  color: var(--text-muted-color, #6b6b6b);
}


.basket-footer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.basket-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-family: 'Plumb', sans-serif;
  font-size: 16px;
  font-weight: 700;
  color: #fff;
  background: var(--primary-color, #5cb300);
  border: 1px solid var(--primary-color, #5cb300);
  border-radius: 4px;
  padding: 12px 24px;
  text-decoration: none;
  cursor: pointer;
}

.basket-btn:hover:not(:disabled) {
  background: var(--primary-color-hover, #4d9900);
}

.basket-btn:disabled {
  background: #aeaeae;
  border-color: #aeaeae;
  cursor: default;
}

.basket-btn_secondary {
  color: var(--text-strong-color, #000);
  background: #fff;
  border-color: var(--border-color, #dcdcdc);
}

.basket-btn_secondary:hover:not(:disabled) {
  background: #fff;
  border-color: var(--primary-color, #5cb300);
  color: var(--primary-color-hover, #4d9900);
}

.basket-btn_secondary:disabled {
  color: #fff;
}

.basket-btn_loading:disabled {
  background: var(--primary-color, #5cb300);
  border-color: var(--primary-color, #5cb300);
  opacity: 0.7;
}

/* opacity, not visibility: a hidden label leaves the button without a name */
.basket-btn-label_hidden {
  opacity: 0;
}

.basket-btn-spinner {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 18px;
  height: 18px;
  margin: -9px 0 0 -9px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: basket-spin 0.7s linear infinite;
}

@keyframes basket-spin {
  to { transform: rotate(360deg); }
}

@keyframes basket-skeleton-pulse {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}

.basket-skeleton-item {
  display: flex;
  gap: 16px;
  padding: 20px 0;
  border-bottom: 1px solid var(--border-color, #dcdcdc);
}

.basket-skeleton-block {
  background: var(--gray-color, #ececec);
  border-radius: 8px;
  animation: basket-skeleton-pulse 1.4s ease-in-out infinite;
}

.basket-skeleton-image {
  width: 80px;
  height: 80px;
}

.basket-skeleton-lines {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.basket-skeleton-line {
  height: 18px;
}

.basket-skeleton-line_short {
  width: 40%;
}

@media (max-width: 600px) {
  .basket [data-pc-section="header"] {
    padding-left: 16px;
  }

  .basket-header {
    flex-wrap: nowrap;
  }

  .basket-header_confirm {
    flex-wrap: wrap;
  }

  .basket-header-actions .basket-header-label {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
  }

  .basket-header-actions .basket-header-btn {
    padding: 8px;
  }

  .basket [data-pc-section="content"],
  .basket [data-pc-section="footer"] {
    padding-left: 16px;
    padding-right: 16px;
  }

  .basket-total-label {
    font-size: 15px;
  }

  .basket-total-value {
    font-size: 28px;
    letter-spacing: -0.5px;
  }

  .basket-footer-actions .basket-btn {
    flex: 1 1 0;
    padding: 12px;
  }

  .basket-footer-row_main .basket-btn {
    padding: 12px 16px;
  }
}
</style>
