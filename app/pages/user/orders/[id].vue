<script lang="ts" setup>
import Alert from '~/components/Alert.vue';
import Badge from '~/components/Badge.vue';
import Button from '~/components/Button.vue';
import ConfirmDialog from '~/components/ConfirmDialog.vue';
import SectionCard from '~/components/SectionCard.vue';
import { useUserOrder } from '~/api/orders';
import type { CatalogMoney, UserOrderItem, UserOrderShortage } from '#shared/types';

definePageMeta({
  middleware: [
    // an order opened by its hash needs no login, as the old order/info/?hash=…
    (to) => (/^\d+$/.test(String(to.params.id)) ? requireLogin(to) : undefined),
  ],
});

const route = useRoute();
const idOrHash = String(route.params.id);

const { t, locale } = useI18n();
const localePath = useLocalePath();
const user = useUser();
const { resolve } = useSiteLink();

const { statusList, payStatusList, statusVariant, payStatusVariant } = useOrderStatusLabels();

const { data: order, error, refresh } = await useUserOrder(idOrHash);

usePageSeo({ title: t('pageTitle', { id: order.value?.id ?? idOrHash }), noindex: true });

const money = (value: CatalogMoney) => orderMoney(value, order.value?.language);
const shownValue = (value: CatalogMoney) => (order.value?.language === 'en' && value.usd > 0 ? value.usd : value.rub);

const formatDate = (timestamp: number) => new Date(timestamp * 1000).toLocaleDateString(locale.value === 'ru' ? 'ru-RU' : 'en-GB', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

const isCancelled = computed(() => order.value?.status === 'cancelled');
const canPay = computed(() => !!order.value && order.value.remain.rub > 0 && !isCancelled.value);
const payPage = computed(() => order.value && localePath(`/order/pay?hash=${order.value.hash}`));
const overpayment = computed(() => order.value && {
  rub: order.value.paid.rub - order.value.total.rub,
  usd: order.value.paid.usd - order.value.total.usd,
});

const reserveLeft = computed(() => {
  const until = order.value?.reserve_until;
  if (!until) return null;
  const minutes = Math.floor((until - Date.now() / 1000) / 60);
  if (minutes <= 0) return null;
  return [
    Math.floor(minutes / 1440) && t('days', Math.floor(minutes / 1440)),
    Math.floor((minutes % 1440) / 60) && t('hours', Math.floor((minutes % 1440) / 60)),
    minutes % 60 && t('minutes', minutes % 60),
  ].filter(Boolean).join(' ');
});

const shortageText = (shortage: UserOrderShortage) => {
  const parts: string[] = [];
  if (shortage.out_of_stock) {
    parts.push(shortage.production_time_days ? t('backorder', shortage.production_time_days) : t('notAvailable'));
  }
  const { expected } = shortage;
  if (expected.total > 0) {
    const batches = [
      expected.final_assembly && t('invFinalAssembly', expected.final_assembly),
      expected.ready_to_assembly && t('invReadyToAssembly', expected.ready_to_assembly),
      expected.scheduled && t('invScheduled', expected.scheduled),
    ].filter(Boolean);
    parts.push(`${t('invTotal', { count: expected.total })}: ${batches.join(', ')}`);
  }
  return parts.join(', ');
};

const itemHasOldPrice = (item: UserOrderItem) => item.discount < 100 && (item.discount > 0 || item.price_modify.rub !== 0);
const itemOriginalPrice = (item: UserOrderItem) => {
  const currency = order.value?.language === 'en' && item.price.usd > 0 ? 'EUR' : 'RUB';
  return formatPrice(shownValue(item.price) / (1 - item.discount * 0.01), currency);
};
const itemUnitPrice = (item: UserOrderItem) => money({ rub: item.sum.rub / item.count, usd: item.sum.usd / item.count });

const customerFields = computed(() => {
  const customer = order.value?.customer;
  if (!customer) return [];
  const org = customer.org;
  return [
    { key: 'fio', value: customer.fio },
    { key: 'email', value: customer.email },
    { key: 'phone', value: customer.phone },
    { key: 'fullAddress', value: customer.full_address, wide: true },
    { key: 'orgName', value: org?.name, wide: true },
    { key: 'orgAddress', value: org?.address, wide: true },
    { key: 'orgInn', value: org?.inn },
    { key: 'orgKpp', value: org?.kpp },
    { key: 'orgBankname', value: org?.bank_name, wide: true },
    { key: 'orgRsch', value: org?.account },
    { key: 'orgKsch', value: org?.corr_account },
    { key: 'orgBik', value: org?.bik },
    { key: 'comment', value: customer.comment, wide: true },
  ].filter((field) => field.value);
});

const {
  repeatingId, cancelingId, updId, repeatOrder: postRepeat, cancelOrder: postCancel, openUpd: postUpd,
} = useOrderRowActions();
const actionMessage = ref<{ type: 'success' | 'warning' | 'error'; text: string } | null>(null);
const cancelAsked = ref(false);

const repeatOrder = async () => {
  if (!order.value) return;
  const res = await postRepeat(order.value.id);
  if (!res) return;
  if ('error' in res) actionMessage.value = { type: 'error', text: res.error ?? t('genericError') };
  else if (res.unavailable.length) {
    actionMessage.value = { type: 'warning', text: t('repeatPartial', { products: res.unavailable.join(', ') }) };
  }
};

const confirmCancel = async () => {
  cancelAsked.value = false;
  if (!order.value) return;
  const res = await postCancel(order.value);
  if (!res) return;
  if ('error' in res) {
    actionMessage.value = { type: 'error', text: res.error ?? t('cancelError') };
    return;
  }
  actionMessage.value = { type: 'success', text: t('cancelled') };
  await refresh();
};

const openUpd = async () => {
  if (!order.value) return;
  const res = await postUpd(order.value);
  if (res && 'error' in res) actionMessage.value = { type: 'error', text: res.error ?? t('updError') };
};
</script>

<template>
  <PageHeading :title="t('pageTitle', { id: order?.id ?? idOrHash })" :breadcrumbs="[{ label: t('myOrders'), to: '/user/orders' }]" />
  <Alert v-if="error" variant="error">{{ t('notFound') }}</Alert>

  <div v-else-if="order" class="orderInfo">
    <div class="orderInfo-main">
      <SectionCard :title="t('summary')">
        <div class="orderInfo-headTop">
          <div class="orderInfo-badges">
            <Badge :variant="statusVariant(order.status)">{{ statusList[order.status] }}</Badge>
            <Badge :variant="payStatusVariant(order.pay_status)">{{ payStatusList[order.pay_status] }}</Badge>
          </div>
          <span class="orderInfo-created">{{ t('created', { date: formatDate(order.created) }) }}</span>
        </div>

        <div class="orderInfo-money">
          <div class="orderInfo-stat">
            <span class="orderInfo-statLabel">{{ t('fieldSum') }}</span>
            <span class="orderInfo-statValue">{{ money(order.total) }}</span>
          </div>
          <div v-if="order.paid.rub > 0" class="orderInfo-stat">
            <span class="orderInfo-statLabel">{{ t('fieldPaid') }}</span>
            <span class="orderInfo-statValue">{{ money(order.paid) }}</span>
          </div>
          <div v-if="order.is_overpayment && overpayment" class="orderInfo-stat">
            <span class="orderInfo-statLabel">{{ t('fieldOverpayment') }}</span>
            <span class="orderInfo-statValue">{{ money(overpayment) }}</span>
          </div>
          <div v-if="canPay" class="orderInfo-stat orderInfo-stat--remain">
            <span class="orderInfo-statLabel">{{ t('fieldPaymentsRemain') }}</span>
            <span class="orderInfo-statValue">{{ money(order.remain) }}</span>
          </div>
          <Button
            v-if="canPay"
            :label="t('pay')"
            variant="primary"
            :outlined="false"
            class="orderInfo-pay"
            @click="navigateTo(payPage)"
          />
        </div>

        <p v-if="(order.reserve_until && !isCancelled) || order.payment_date" class="orderInfo-dates">
          <span v-if="order.reserve_until && !isCancelled">
            {{ t('reserveUntil', { date: formatDate(order.reserve_until) }) }}
            — {{ reserveLeft ? t('reserveExpiresIn', { span: reserveLeft }) : t('reserveExpired') }}
          </span>
          <span v-if="order.payment_date">{{ t('paidOn', { date: formatDate(order.payment_date) }) }}</span>
        </p>

        <div v-if="order.is_owner" class="orderInfo-actions">
          <Button
            :label="t('repeat')"
            size="small"
            outlined
            :isLoading="repeatingId === order.id"
            :disabled="repeatingId === order.id"
            @click="repeatOrder"
          />
          <Button
            v-if="order.can_upd"
            :label="t('upd')"
            size="small"
            outlined
            :isLoading="updId === order.id"
            :disabled="updId === order.id"
            @click="openUpd"
          />
          <button
            v-if="order.can_cancel"
            type="button"
            class="orderInfo-cancel"
            :disabled="cancelingId === order.id"
            @click="cancelAsked = true"
          >{{ t('cancel') }}</button>
        </div>

        <Alert v-if="actionMessage" :variant="actionMessage.type" class="orderInfo-message">
          {{ actionMessage.text }}
          <button type="button" class="orderInfo-messageClose" :aria-label="t('close')" @click="actionMessage = null">&times;</button>
        </Alert>
      </SectionCard>

      <SectionCard :title="t('orderContents')">
        <ul class="orderInfo-items">
          <li
            v-for="(item, i) in order.items"
            :key="i"
            class="orderInfo-item"
            :class="{ 'orderInfo-item--accessory': item.is_accessory }"
          >
            <img v-if="item.image" class="orderInfo-itemImage" :src="item.image" :alt="item.name ?? ''" loading="lazy">
            <span v-else class="orderInfo-itemImage orderInfo-itemImage--empty" />
            <div class="orderInfo-itemBody">
              <div class="orderInfo-itemDesc">{{ item.short_desc }}</div>
              <NuxtLink v-if="item.slug" :to="resolve(`/product/${item.slug}`)" class="orderInfo-itemName">{{ item.name }}</NuxtLink>
              <span v-else class="orderInfo-itemName">{{ item.name }}</span>
              <div v-if="item.sku" class="orderInfo-itemSku">{{ t('sku', { sku: item.sku }) }}</div>
              <ul v-if="item.options.length" class="orderInfo-itemOptions">
                <li v-for="(option, j) in item.options" :key="j">
                  <span>{{ option.name }}:</span> {{ option.value }}
                </li>
              </ul>
            </div>
            <div class="orderInfo-itemPrice">
              <div class="orderInfo-itemSum">{{ money(item.sum) }}</div>
              <div class="orderInfo-itemUnit">
                <s v-if="itemHasOldPrice(item)">{{ itemOriginalPrice(item) }}</s>
                {{ t('itemUnit', { price: itemUnitPrice(item), count: item.count }) }}
              </div>
            </div>
          </li>
        </ul>
      </SectionCard>

      <SectionCard :title="t('deliveryDetails')">
        <dl class="orderInfo-fields">
          <div class="orderInfo-field">
            <dt>{{ t('fieldDeliveryType') }}</dt>
            <dd>
              <NuxtLink v-if="order.delivery.is_pickup" :to="resolve('/contacts')">{{ t('pickup') }}</NuxtLink>
              <template v-else>{{ order.delivery.name }}</template>
            </dd>
          </div>
          <div v-if="order.delivery.amount.rub > 0" class="orderInfo-field">
            <dt>{{ t('fieldDeliveryAmount') }}</dt>
            <dd>{{ money(order.delivery.amount) }}</dd>
          </div>
          <div class="orderInfo-field">
            <dt>{{ t('fieldEstimatedWeight') }}</dt>
            <dd>{{ t('kg', { value: order.delivery.weight.toFixed(1) }) }}</dd>
          </div>
          <div v-if="order.delivery.track_number" class="orderInfo-field">
            <dt>{{ t('fieldTrackNumber') }}</dt>
            <dd>
              <a v-if="order.delivery.tracking_url" :href="order.delivery.tracking_url" target="_blank">{{ order.delivery.track_number }}</a>
              <template v-else>{{ order.delivery.track_number }}</template>
            </dd>
          </div>
          <template v-if="order.show_fulfillment_plan">
            <div class="orderInfo-field">
              <dt>{{ t('fieldLeadTimeDays') }}</dt>
              <dd>{{ t('leadTimeDays', order.lead_time_days) }}</dd>
            </div>
            <div v-if="order.shortages.length" class="orderInfo-field orderInfo-field--wide">
              <dt>{{ t('whatPreventsShipping') }}</dt>
              <dd>
                <div v-for="(shortage, i) in order.shortages" :key="i">
                  {{ t('shortageLine', { count: shortage.shortage, sku: shortage.sku, pending: shortageText(shortage) }) }}
                </div>
              </dd>
            </div>
          </template>
        </dl>
      </SectionCard>

      <SectionCard v-if="order.shipments.length" :title="t('shipments')">
        <ul class="orderInfo-list">
          <li v-for="(shipment, i) in order.shipments" :key="i" class="orderInfo-listRow">
            <div class="orderInfo-listMain">
              <div class="orderInfo-listHead">
                <span>{{ formatDate(shipment.date) }}</span>
                <span class="orderInfo-listSum">{{ money(shipment.sum) }}</span>
              </div>
              <div v-for="(shipmentItem, j) in shipment.items" :key="j" class="orderInfo-listNote">
                {{ t('shipmentItem', { name: shipmentItem.name, count: shipmentItem.count }) }}
              </div>
            </div>
            <div class="orderInfo-listLinks">
              <a v-if="shipment.cdek_tracking_url" :href="shipment.cdek_tracking_url" target="_blank">
                {{ t('trackingNumber', { tracking: shipment.cdek_tracking_number }) }}
              </a>
              <span v-else-if="shipment.manual_tracking_number">{{ t('trackingNumber', { tracking: shipment.manual_tracking_number }) }}</span>
              <a v-if="shipment.receipt_url" :href="shipment.receipt_url" target="_blank">{{ t('cashReceipt') }}</a>
            </div>
          </li>
        </ul>
      </SectionCard>

      <SectionCard v-if="order.payments.length" :title="t('payments')">
        <ul class="orderInfo-list">
          <li v-for="(payment, i) in order.payments" :key="i" class="orderInfo-listRow">
            <div class="orderInfo-listHead orderInfo-listMain">
              <span>{{ formatDate(payment.created) }}</span>
              <span class="orderInfo-listSum">{{ formatPrice(payment.cost, 'RUB') }}</span>
            </div>
            <div class="orderInfo-listLinks">
              <a v-if="payment.receipt_url" :href="payment.receipt_url" target="_blank">{{ t('cashReceipt') }}</a>
            </div>
          </li>
        </ul>
      </SectionCard>

      <SectionCard :title="t('customerData')">
        <dl v-if="customerFields.length" class="orderInfo-fields">
          <div
            v-for="field in customerFields"
            :key="field.key"
            class="orderInfo-field"
            :class="{ 'orderInfo-field--wide': field.wide }"
          >
            <dt>{{ t(`field.${field.key}`) }}</dt>
            <dd>{{ field.value }}</dd>
          </div>
        </dl>
        <Alert v-else-if="!user" variant="info">
          <i18n-t keypath="loginToSeeData">
            <template #link>
              <NuxtLink :to="loginPath(locale, route.fullPath)">{{ t('loginLink') }}</NuxtLink>
            </template>
          </i18n-t>
        </Alert>
        <Alert v-else variant="info">{{ t('noAccessToData') }}</Alert>
      </SectionCard>
    </div>

    <ConfirmDialog
      :visible="cancelAsked"
      :message="t('cancelConfirm')"
      @confirm="confirmCancel"
      @cancel="cancelAsked = false"
    />
  </div>
</template>

<style>
.orderInfo {
  color: var(--heading-color);
}

.orderInfo-main {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.orderInfo-headTop {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}

.orderInfo-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.orderInfo-created {
  font-size: 14px;
  color: var(--text-secondary-color);
}

.orderInfo-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 20px;
}

.orderInfo-cancel {
  margin-left: auto;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 14px;
  color: var(--danger-color);
  cursor: pointer;
}

.orderInfo-cancel:hover:not(:disabled) {
  text-decoration: underline;
}

.orderInfo-cancel:disabled {
  opacity: 0.5;
  cursor: default;
}

.orderInfo-message {
  position: relative;
  margin-top: 16px;
  padding-right: 36px;
}

.orderInfo-messageClose {
  position: absolute;
  top: 8px;
  right: 12px;
  border: 0;
  background: none;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}

.orderInfo-items {
  margin: 0;
  padding: 0;
  list-style: none;
}

.orderInfo-item {
  display: flex;
  gap: 16px;
  padding: 16px 0;
}

.orderInfo-item:first-child {
  padding-top: 0;
}

.orderInfo-item:last-child {
  padding-bottom: 0;
}

.orderInfo-item:not(:last-child) {
  border-bottom: 1px solid var(--card-border-color);
}

.orderInfo-item--accessory {
  padding-left: 40px;
}

.orderInfo-itemImage {
  flex-shrink: 0;
  width: 80px;
  height: 80px;
  border-radius: 8px;
  object-fit: contain;
}

.orderInfo-itemImage--empty {
  background: var(--gray-color);
}

.orderInfo-item--accessory .orderInfo-itemImage {
  width: 56px;
  height: 56px;
}

.orderInfo-itemBody {
  flex: 1;
  min-width: 0;
}

.orderInfo-itemDesc,
.orderInfo-itemSku {
  font-size: 13px;
  color: var(--text-secondary-color);
}

.orderInfo-itemName {
  display: inline-block;
  margin: 2px 0;
  font-size: 16px;
  font-weight: 500;
  color: var(--heading-color);
  text-decoration: none;
}

a.orderInfo-itemName:hover {
  color: var(--link-color);
}

.orderInfo-itemOptions {
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
  line-height: 1.5;
  color: var(--text-color);
}

.orderInfo-itemOptions span {
  color: var(--text-secondary-color);
}

.orderInfo-itemPrice {
  flex-shrink: 0;
  text-align: right;
}

.orderInfo-itemSum {
  font-size: 17px;
  font-weight: 500;
  white-space: nowrap;
}

.orderInfo-itemUnit {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-secondary-color);
  white-space: nowrap;
}

.orderInfo-itemUnit s {
  margin-right: 6px;
}

.orderInfo-fields {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px 24px;
  margin: 0;
}

.orderInfo-field--wide {
  grid-column: 1 / -1;
}

.orderInfo-field dt {
  margin-bottom: 4px;
  font-size: 13px;
  color: var(--text-secondary-color);
}

.orderInfo-field dd {
  margin: 0;
  font-size: 15px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.orderInfo-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.orderInfo-listRow {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
}

.orderInfo-listRow:first-child {
  padding-top: 0;
}

.orderInfo-listRow:last-child {
  padding-bottom: 0;
}

.orderInfo-listRow:not(:last-child) {
  border-bottom: 1px solid var(--card-border-color);
}

.orderInfo-listMain {
  flex: 1;
  min-width: 0;
}

.orderInfo-listHead {
  display: flex;
  gap: 16px;
  font-size: 15px;
}

.orderInfo-listSum {
  font-weight: 500;
}

.orderInfo-listNote {
  margin-top: 4px;
  font-size: 13px;
  color: var(--text-secondary-color);
}

.orderInfo-listLinks {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  font-size: 14px;
}

.orderInfo-listLinks a,
.orderInfo-field a {
  color: var(--link-color);
}

.orderInfo-money {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px 40px;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--card-border-color);
}

.orderInfo-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.orderInfo-statLabel {
  font-size: 13px;
  color: var(--text-secondary-color);
}

.orderInfo-statValue {
  font-size: 20px;
  font-weight: 500;
  white-space: nowrap;
}

.orderInfo-stat--remain .orderInfo-statValue {
  color: var(--primary-color);
}

.orderInfo-pay {
  margin-left: auto;
}

.orderInfo-dates {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
  margin: 14px 0 0;
  font-size: 14px;
  color: var(--text-secondary-color);
}

@media (max-width: 600px) {
  .orderInfo-fields {
    grid-template-columns: 1fr;
  }

  .orderInfo-item {
    flex-wrap: wrap;
  }

  .orderInfo-item--accessory {
    padding-left: 20px;
  }

  .orderInfo-itemImage {
    width: 56px;
    height: 56px;
  }

  .orderInfo-itemPrice {
    width: 100%;
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding-left: 72px;
    text-align: left;
  }

  .orderInfo-listRow {
    flex-direction: column;
    gap: 6px;
  }

  .orderInfo-listLinks {
    align-items: flex-start;
  }

  .orderInfo-cancel {
    margin-left: 0;
  }

  .orderInfo-money {
    gap: 12px 24px;
  }

  .orderInfo-pay {
    width: 100%;
    margin-left: 0;
  }
}
</style>

<i18n>
{
  "ru": {
    "pageTitle": "Заказ №{id}",
    "myOrders": "Мои заказы",
    "notFound": "Заказ не найден или принадлежит не вам",
    "summary": "Статус и оплата",
    "created": "Оформлен {date}",
    "repeat": "Положить товары в корзину",
    "upd": "УПД",
    "cancel": "Отменить заказ",
    "close": "Закрыть",
    "cancelConfirm": "Вы уверены, что хотите отменить этот заказ?",
    "cancelled": "Заказ отменён",
    "cancelError": "Невозможно отменить этот заказ",
    "updError": "Не удалось получить документы. Попробуйте позже",
    "repeatPartial": "Часть товаров заказа не удалось добавить в корзину, так как они не доступны к продаже: {products}",
    "genericError": "Произошла ошибка",
    "fieldSum": "Сумма заказа",
    "fieldPaid": "Оплачено",
    "fieldPaymentsRemain": "К оплате",
    "fieldOverpayment": "Переплата",
    "pay": "Оплатить",
    "reserveUntil": "Товары зарезервированы до {date}",
    "paidOn": "Оплачен {date}",
    "reserveExpiresIn": "истекает через {span}",
    "reserveExpired": "резерв уже истёк",
    "days": "{n} день | {n} дня | {n} дней",
    "hours": "{n} час | {n} часа | {n} часов",
    "minutes": "{n} минуту | {n} минуты | {n} минут",
    "customerData": "Покупатель",
    "loginToSeeData": "{link} чтобы увидеть информацию",
    "loginLink": "Войдите",
    "noAccessToData": "У вас нет доступа для просмотра этой информации",
    "field": {
      "fio": "Имя",
      "email": "Email",
      "phone": "Телефон",
      "fullAddress": "Адрес",
      "orgName": "Наименование организации",
      "orgAddress": "Юридический адрес",
      "orgInn": "ИНН",
      "orgKpp": "КПП",
      "orgBankname": "Банк",
      "orgRsch": "Расчётный счёт",
      "orgKsch": "Корр. счёт",
      "orgBik": "БИК",
      "comment": "Комментарий"
    },
    "payments": "Платежи",
    "cashReceipt": "Кассовый чек",
    "fieldLeadTimeDays": "Срок отгрузки",
    "leadTimeDays": "{n} рабочий день | {n} рабочих дня | {n} рабочих дней",
    "whatPreventsShipping": "Не хватает для отгрузки",
    "shortageLine": "{count} шт. {sku} ({pending})",
    "backorder": "под заказ до {n} рабочего дня | под заказ до {n} рабочих дней | под заказ до {n} рабочих дней",
    "notAvailable": "нет в наличии",
    "invTotal": "ещё {count} шт. ожидается",
    "invFinalAssembly": "{n} штука через 2-3 дня | {n} штуки через 2-3 дня | {n} штук через 2-3 дня",
    "invReadyToAssembly": "{n} штука через 1-2 недели | {n} штуки через 1-2 недели | {n} штук через 1-2 недели",
    "invScheduled": "{n} штука через 2-3 месяца | {n} штуки через 2-3 месяца | {n} штук через 2-3 месяца",
    "shipments": "Отгрузки",
    "shipmentItem": "{name}: {count} шт.",
    "trackingNumber": "Трек-номер {tracking}",
    "deliveryDetails": "Доставка",
    "fieldDeliveryType": "Способ доставки",
    "pickup": "Самовывоз",
    "fieldTrackNumber": "Номер отслеживания",
    "fieldEstimatedWeight": "Примерный вес",
    "kg": "{value} кг",
    "fieldDeliveryAmount": "Стоимость доставки",
    "orderContents": "Состав заказа",
    "sku": "Артикул: {sku}",
    "itemUnit": "{price} × {count} шт."
  },
  "en": {
    "pageTitle": "Order #{id}",
    "myOrders": "My orders",
    "notFound": "The order is not found or is not yours",
    "summary": "Status and payment",
    "created": "Placed on {date}",
    "repeat": "Add the items to the cart",
    "upd": "Documents",
    "cancel": "Cancel the order",
    "close": "Close",
    "cancelConfirm": "Are you sure you want to cancel this order?",
    "cancelled": "The order has been cancelled",
    "cancelError": "Unable to cancel this order",
    "updError": "The documents could not be taken. Try again later",
    "repeatPartial": "Some order items could not be added to the cart as they are no longer available: {products}",
    "genericError": "An error occurred",
    "fieldSum": "Order total",
    "fieldPaid": "Paid",
    "fieldPaymentsRemain": "Payment due",
    "fieldOverpayment": "Overpayment",
    "pay": "Pay",
    "reserveUntil": "Items reserved till {date}",
    "paidOn": "Paid on {date}",
    "reserveExpiresIn": "expires in {span}",
    "reserveExpired": "already expired",
    "days": "{n} day | {n} days",
    "hours": "{n} hour | {n} hours",
    "minutes": "{n} minute | {n} minutes",
    "customerData": "Customer",
    "loginToSeeData": "Please {link} to see the information",
    "loginLink": "sign in",
    "noAccessToData": "You do not have access to view this information",
    "field": {
      "fio": "Name",
      "email": "Email",
      "phone": "Phone",
      "fullAddress": "Address",
      "orgName": "Name of company",
      "orgAddress": "Legal address",
      "orgInn": "Taxpayer Identification Number",
      "orgKpp": "Tax Registration Reason Code",
      "orgBankname": "Bank",
      "orgRsch": "Account",
      "orgKsch": "Corr. account",
      "orgBik": "RCBIC",
      "comment": "Comment"
    },
    "payments": "Payments",
    "cashReceipt": "Cash receipt",
    "fieldLeadTimeDays": "Lead time",
    "leadTimeDays": "{n} business day | {n} business days",
    "whatPreventsShipping": "Not enough in stock",
    "shortageLine": "{count} pcs {sku} ({pending})",
    "backorder": "on order up to {n} business day | on order up to {n} business days",
    "notAvailable": "not available",
    "invTotal": "{count} more on order",
    "invFinalAssembly": "{n} more in a few days | {n} more in a few days",
    "invReadyToAssembly": "{n} more in 1-2 weeks | {n} more in 1-2 weeks",
    "invScheduled": "{n} more in 2-3 months | {n} more in 2-3 months",
    "shipments": "Shipments",
    "shipmentItem": "{name}: {count} pcs",
    "trackingNumber": "Tracking number {tracking}",
    "deliveryDetails": "Delivery",
    "fieldDeliveryType": "Delivery method",
    "pickup": "Pickup",
    "fieldTrackNumber": "Tracking number",
    "fieldEstimatedWeight": "Estimated weight",
    "kg": "{value} kg",
    "fieldDeliveryAmount": "Delivery cost",
    "orderContents": "Order contents",
    "sku": "SKU: {sku}",
    "itemUnit": "{price} × {count} pcs"
  }
}
</i18n>
