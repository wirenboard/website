<script lang="ts" setup>
import Alert from '~/components/Alert.vue';
import Badge from '~/components/Badge.vue';
import Button from '~/components/Button.vue';
import { toTriads } from '~/utils/toTriads';
import { useUserOrder } from '~/api/orders';

definePageMeta({
  middleware: [
    // an order opened by its hash needs no login, as the old order/info/?hash=…
    (to) => (/^\d+$/.test(String(to.params.id)) ? requireLogin(to) : undefined),
  ],
});

const route = useRoute();
const idOrHash = String(route.params.id);

const { t, locale } = useI18n();

const { statusList, payStatusList, statusVariant, payStatusVariant } = useOrderStatusLabels();

const orderInfoPrefill = useOrderInfoPrefill(idOrHash);
const { data: order, error } = await useUserOrder(idOrHash, { prefill: () => orderInfoPrefill?.data });

usePageSeo({ title: t('pageTitle', { id: order.value?.id ?? idOrHash }), noindex: true });

const formatMoney = (value: number) => (
  order.value?.language === 'ru'
    ? `${toTriads(Math.round(value))} ₽`
    : `$${(value / (order.value?.rate ?? 1)).toFixed(2)}`
);

const formatDate = (timestamp: number) => new Date(timestamp * 1000).toLocaleDateString(locale.value === 'ru' ? 'ru-RU' : 'en-GB', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

const formatWeight = (kg: number) => t('kg', { value: kg.toFixed(1) });

const itemOriginalPrice = (discount: number, price: number) => price / (1 - discount * 0.01);
const itemUnitPrice = (sum: number, count: number) => sum / count;
const itemHasOldPrice = (discount: number, priceModify: number) => discount < 100 && (discount > 0 || priceModify !== 0);

const productUrl = (slug: string) => `/${locale.value}/product/${slug}/`;
</script>

<template>
  <PageHeading :title="t('pageTitle', { id: order?.id ?? idOrHash })" :breadcrumbs="[{ label: t('myOrders'), to: '/user/orders' }]" />
  <div class="orderInfo">
    <Alert v-if="error" variant="error">{{ t('notFound') }}</Alert>

    <template v-else-if="order">
      <section class="orderInfo-section">
        <h2>{{ t('summary') }}</h2>
        <div class="orderInfo-row">
          <span class="orderInfo-label">{{ t('fieldId') }}</span>
          <span>{{ order.id }}</span>
        </div>
        <div class="orderInfo-row">
          <span class="orderInfo-label">{{ t('fieldCreated') }}</span>
          <span>{{ formatDate(order.created) }}</span>
        </div>
        <div class="orderInfo-row">
          <span class="orderInfo-label">{{ t('fieldSum') }}</span>
          <span>{{ formatMoney(order.sum) }}</span>
        </div>
        <div v-if="order.paymentsRemain > 0" class="orderInfo-row orderInfo-row--center">
          <span class="orderInfo-label">{{ t('fieldPaymentsRemain') }}</span>
          <span class="orderInfo-paymentsRemainValue">
            {{ formatMoney(order.paymentsRemain) }}
            <Button
              v-if="order.canPayByCard && order.payUrl"
              :label="t('payByCard')"
              variant="primary"
              :outlined="false"
              size="small"
              @click="navigateTo(order.payUrl!, { external: true })"
            />
          </span>
        </div>
        <div v-if="order.isOverpayment" class="orderInfo-row">
          <span class="orderInfo-label">{{ t('fieldOverpayment') }}</span>
          <span>{{ formatMoney(order.paymentsTotal - order.sum) }}</span>
        </div>
        <div class="orderInfo-row orderInfo-row--center">
          <span class="orderInfo-label">{{ t('fieldStatus') }}</span>
          <span><Badge :variant="statusVariant(order.status)">{{ statusList[order.status] }}</Badge></span>
        </div>
        <div class="orderInfo-row orderInfo-row--center">
          <span class="orderInfo-label">{{ t('fieldPayStatus') }}</span>
          <span><Badge :variant="payStatusVariant(order.payStatus)">{{ payStatusList[order.payStatus] }}</Badge></span>
        </div>
        <div v-if="order.reserve" class="orderInfo-row">
          <span class="orderInfo-label">{{ t('fieldReserveAt') }}</span>
          <span>
            {{ formatDate(order.reserve.at) }}<br>
            {{ order.reserve.expiresInText ? t('reserveExpiresIn', { span: order.reserve.expiresInText }) : t('reserveExpired') }}
          </span>
        </div>
        <div v-if="order.paymentDateAt" class="orderInfo-row">
          <span class="orderInfo-label">{{ t('fieldPaymentDate') }}</span>
          <span>{{ formatDate(order.paymentDateAt) }}</span>
        </div>
      </section>

      <section class="orderInfo-section">
        <h2>{{ t('customerData') }}</h2>
        <template v-if="order.customer">
          <div class="orderInfo-row">
            <span class="orderInfo-label">{{ t('fieldFio') }}</span>
            <span>{{ order.customer.fio }}</span>
          </div>
          <div class="orderInfo-row">
            <span class="orderInfo-label">{{ t('fieldEmail') }}</span>
            <span>{{ order.customer.email }}</span>
          </div>
          <div class="orderInfo-row">
            <span class="orderInfo-label">{{ t('fieldPhone') }}</span>
            <span>{{ order.customer.phone }}</span>
          </div>
          <div class="orderInfo-row">
            <span class="orderInfo-label">{{ t('fieldFullAddress') }}</span>
            <span>{{ order.customer.fullAddress }}</span>
          </div>
          <template v-if="order.customer.org">
            <div class="orderInfo-row">
              <span class="orderInfo-label">{{ t('fieldOrgName') }}</span>
              <span>{{ order.customer.org.name }}</span>
            </div>
            <div class="orderInfo-row">
              <span class="orderInfo-label">{{ t('fieldOrgAddress') }}</span>
              <span>{{ order.customer.org.address }}</span>
            </div>
            <div class="orderInfo-row">
              <span class="orderInfo-label">{{ t('fieldOrgInn') }}</span>
              <span>{{ order.customer.org.inn }}</span>
            </div>
            <div class="orderInfo-row">
              <span class="orderInfo-label">{{ t('fieldOrgKpp') }}</span>
              <span>{{ order.customer.org.kpp }}</span>
            </div>
            <div class="orderInfo-row">
              <span class="orderInfo-label">{{ t('fieldOrgBankname') }}</span>
              <span>{{ order.customer.org.bankname }}</span>
            </div>
            <div class="orderInfo-row">
              <span class="orderInfo-label">{{ t('fieldOrgRsch') }}</span>
              <span>{{ order.customer.org.rsch }}</span>
            </div>
            <div class="orderInfo-row">
              <span class="orderInfo-label">{{ t('fieldOrgKsch') }}</span>
              <span>{{ order.customer.org.ksch }}</span>
            </div>
            <div class="orderInfo-row">
              <span class="orderInfo-label">{{ t('fieldOrgBik') }}</span>
              <span>{{ order.customer.org.bik }}</span>
            </div>
          </template>
          <div v-if="order.customer.comment" class="orderInfo-row">
            <span class="orderInfo-label">{{ t('fieldComment') }}</span>
            <span>{{ order.customer.comment }}</span>
          </div>
        </template>
        <Alert v-else-if="order.isGuest" variant="info">
          <i18n-t keypath="loginToSeeData">
            <template #link>
              <NuxtLink :to="loginPath(locale, route.fullPath)">{{ t('loginLink') }}</NuxtLink>
            </template>
          </i18n-t>
        </Alert>
        <Alert v-else variant="info">{{ t('noAccessToData') }}</Alert>
      </section>

      <section v-if="order.payments.length" class="orderInfo-section">
        <h2>{{ t('payments') }}</h2>
        <div v-for="(payment, i) in order.payments" :key="i" class="orderInfo-row">
          <span>{{ formatDate(payment.createdAt) }}</span>
          <span>{{ formatMoney(payment.cost) }}</span>
          <span><a v-if="payment.ofdLink" :href="payment.ofdLink">{{ t('cashReceipt') }}</a></span>
        </div>
      </section>

      <section v-if="order.showFulfillmentPlan" class="orderInfo-section">
        <h2>{{ t('fulfillmentPlan') }}</h2>
        <div class="orderInfo-row">
          <span class="orderInfo-label">{{ t('fieldLeadTimeDays') }}</span>
          <span>{{ t('leadTimeDays', order.leadTimeDays) }}</span>
        </div>
        <div v-if="order.whatPreventsShipping" class="orderInfo-row">
          <span class="orderInfo-label">{{ t('whatPreventsShipping') }}</span>
          <span>
            <div v-for="(shortage, i) in order.whatPreventsShipping" :key="i">
              {{ t('shortageLine', { count: shortage.shortage, sku: shortage.sku, pending: shortage.pendingText }) }}
            </div>
          </span>
        </div>
      </section>

      <section v-if="order.shipments.length" class="orderInfo-section">
        <h2>{{ t('shipments') }}</h2>
        <div v-for="(shipment, i) in order.shipments" :key="i" class="orderInfo-row orderInfo-row--shipment">
          <span>{{ formatDate(shipment.dateAt) }}</span>
          <span>{{ formatMoney(shipment.sum) }}</span>
          <span>
            <div v-for="(shipmentItem, j) in shipment.items" :key="j">
              {{ t('shipmentItem', { name: shipmentItem.name, count: shipmentItem.count }) }}
            </div>
          </span>
          <span>
            <a v-if="shipment.cdekTrackingUrl" :href="shipment.cdekTrackingUrl">{{ shipment.cdekTrackingNumber }}</a>
            <template v-else-if="shipment.manualTrackingNumber">{{ t('trackingNumber', { tracking: shipment.manualTrackingNumber }) }}</template>
            <br v-if="shipment.ofdLink">
            <a v-if="shipment.ofdLink" :href="shipment.ofdLink">{{ t('cashReceipt') }}</a>
          </span>
        </div>
      </section>

      <section class="orderInfo-section">
        <h2>{{ t('deliveryDetails') }}</h2>
        <div class="orderInfo-row">
          <span class="orderInfo-label">{{ t('fieldDeliveryType') }}</span>
          <span>
            <a v-if="order.delivery.isPickup" :href="order.delivery.pickupPageUrl">{{ t('pickup') }}</a>
            <template v-else>{{ order.delivery.typeText }}</template>
          </span>
        </div>
        <div v-if="order.delivery.trackNumber" class="orderInfo-row">
          <span class="orderInfo-label">{{ t('fieldTrackNumber') }}</span>
          <span><a v-if="order.delivery.trackingUrl" :href="order.delivery.trackingUrl">{{ order.delivery.trackNumber }}</a><template v-else>{{ order.delivery.trackNumber }}</template></span>
        </div>
        <div class="orderInfo-row">
          <span class="orderInfo-label">{{ t('fieldEstimatedWeight') }}</span>
          <span>{{ formatWeight(order.delivery.estimatedWeight) }}</span>
        </div>
        <div v-if="order.delivery.deliveryAmount > 0" class="orderInfo-row">
          <span class="orderInfo-label">{{ t('fieldDeliveryAmount') }}</span>
          <span>{{ formatMoney(order.delivery.deliveryAmount) }}</span>
        </div>
      </section>

      <section class="orderInfo-section">
        <h2>{{ t('orderContents') }}</h2>
        <div v-for="(item, i) in order.items" :key="i" class="orderInfo-item">
          <img v-if="item.image" class="orderInfo-itemImage" :src="item.image" :alt="item.name" loading="lazy">
          <div class="orderInfo-itemBody">
            <div class="orderInfo-itemHeader">
              <div class="orderInfo-itemShortDesc">{{ item.shortDesc }}</div>
              <a :href="productUrl(item.slug)">{{ item.name }}</a>
              <div v-if="item.sku" class="orderInfo-itemSku">{{ t('sku', { sku: item.sku }) }}</div>
            </div>
            <div v-if="item.options.length" class="orderInfo-itemOptions">
              <div v-for="(option, j) in item.options" :key="j">
                <span class="orderInfo-itemOptionName">{{ option.name }}:</span> {{ option.value }}
              </div>
            </div>
            <div class="orderInfo-itemFooter">
              <div class="orderInfo-itemPrice">
                <span v-if="itemHasOldPrice(item.discount, item.priceModify)" class="orderInfo-itemOldPrice">
                  {{ formatMoney(itemOriginalPrice(item.discount, item.price)) }}
                </span>
                {{ formatMoney(itemUnitPrice(item.sum, item.count)) }}
              </div>
              <div>{{ t('itemCount', { count: item.count }) }}</div>
              <div class="orderInfo-itemTotal">{{ formatMoney(item.sum) }}</div>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.orderInfo {
  margin: 0 auto;
  padding: 24px 0 48px;
}

.orderInfo-title {
  margin-bottom: 24px;
}

.orderInfo-section {
  margin-bottom: 32px;
}

.orderInfo-section h2 {
  margin-bottom: 12px;
}

.orderInfo-row {
  display: flex;
  gap: 16px;
  padding: 8px 0;
}

.orderInfo-row:not(:last-of-type) {
  border-bottom: 1px solid var(--border-color);
}

.orderInfo-row--shipment > span {
  flex: 1;
}

.orderInfo-row--center {
  align-items: center;
}

.orderInfo-label {
  flex: 0 0 240px;
  color: var(--text-secondary-color);
}

.orderInfo-paymentsRemainValue {
  display: flex;
  align-items: center;
  gap: 10px;
}

.orderInfo-item {
  display: flex;
  gap: 20px;
  padding: 20px 0;
}

.orderInfo-item:not(:last-of-type) {
  border-bottom: 1px solid var(--border-color);
}

.orderInfo-itemImage {
  width: 104px;
  height: 104px;
  object-fit: contain;
  flex-shrink: 0;
}

.orderInfo-itemBody {
  flex: 1;
}

.orderInfo-itemShortDesc {
  font-size: 13px;
  color: var(--text-secondary-color);
}

.orderInfo-itemSku {
  font-size: 13px;
  color: var(--text-secondary-color);
}

.orderInfo-itemOptions {
  margin-top: 8px;
  font-size: 14px;
}

.orderInfo-itemOptionName {
  color: var(--text-secondary-color);
}

.orderInfo-itemFooter {
  display: flex;
  gap: 16px;
  margin-top: 8px;
  align-items: baseline;
}

.orderInfo-itemOldPrice {
  text-decoration: line-through;
  color: var(--text-secondary-color);
  margin-right: 8px;
}

.orderInfo-itemTotal {
  font-weight: 600;
  margin-left: auto;
}

@media (max-width: 768px) {
  .orderInfo-row {
    flex-direction: column;
    gap: 4px;
  }

  .orderInfo-row--center {
    align-items: flex-start;
  }

  .orderInfo-label {
    flex: none;
  }

  .orderInfo-itemImage {
    width: 64px;
    height: 64px;
  }

  .orderInfo-itemFooter {
    flex-wrap: wrap;
    row-gap: 4px;
  }
}
</style>

<i18n>
{
  "ru": {
    "pageTitle": "Заказ №{id}",
    "myOrders": "Мои заказы",
    "notFound": "Заказ не найден или принадлежит не вам",
    "summary": "Основное",
    "fieldId": "Номер заказа",
    "fieldCreated": "Дата оформления заказа",
    "fieldSum": "Сумма заказа",
    "fieldPaymentsRemain": "К оплате",
    "fieldOverpayment": "Переплата",
    "fieldStatus": "Статус заказа",
    "fieldPayStatus": "Статус оплаты",
    "fieldReserveAt": "Резерв истекает",
    "reserveExpiresIn": "через {span}",
    "reserveExpired": "резерв уже истёк",
    "fieldPaymentDate": "Дата оплаты",
    "payByCard": "Оплатить картой",
    "customerData": "Данные",
    "loginToSeeData": "{link} чтобы увидеть информацию",
    "loginLink": "Войдите",
    "noAccessToData": "У вас нет доступа для просмотра этой информации",
    "fieldFio": "Имя",
    "fieldEmail": "Email",
    "fieldPhone": "Телефон",
    "fieldFullAddress": "Адрес",
    "fieldOrgName": "Наименование организации",
    "fieldOrgAddress": "Юридический адрес",
    "fieldOrgInn": "ИНН организации",
    "fieldOrgKpp": "КПП",
    "fieldOrgBankname": "Наименование банка",
    "fieldOrgRsch": "р/с",
    "fieldOrgKsch": "к/c",
    "fieldOrgBik": "БИК",
    "fieldComment": "Комментарий",
    "payments": "Платежи",
    "cashReceipt": "Кассовый чек",
    "fulfillmentPlan": "Планируемые отгрузки",
    "fieldLeadTimeDays": "Срок отгрузки",
    "leadTimeDays": "{n} рабочий день | {n} рабочих дня | {n} рабочих дней",
    "whatPreventsShipping": "Не хватает для отгрузки",
    "shortageLine": "{count} шт. {sku} ({pending})",
    "shipments": "Отгрузки",
    "shipmentItem": "{name}: {count} шт.",
    "trackingNumber": "Трек-номер: {tracking}",
    "deliveryDetails": "Доставка",
    "fieldDeliveryType": "Способ доставки",
    "pickup": "Самовывоз",
    "fieldTrackNumber": "Номер отслеживания",
    "fieldEstimatedWeight": "Примерный вес",
    "kg": "{value} кг",
    "fieldDeliveryAmount": "Стоимость доставки",
    "orderContents": "Состав заказа",
    "sku": "Артикул: {sku}",
    "itemCount": "× {count} шт."
  },
  "en": {
    "pageTitle": "Order #{id}",
    "myOrders": "My orders",
    "notFound": "The order is not found or is not yours",
    "summary": "Summary",
    "fieldId": "Order id",
    "fieldCreated": "Order created on",
    "fieldSum": "Order total",
    "fieldPaymentsRemain": "Payment due",
    "fieldOverpayment": "Overpayment",
    "fieldStatus": "Order status",
    "fieldPayStatus": "Payment status",
    "fieldReserveAt": "Reserved till",
    "reserveExpiresIn": "expire in {span}",
    "reserveExpired": "already expired",
    "fieldPaymentDate": "Payment date",
    "payByCard": "Pay by card",
    "customerData": "Data",
    "loginToSeeData": "Please {link} to see the information",
    "loginLink": "sign in",
    "noAccessToData": "You do not have access to view this information",
    "fieldFio": "Name",
    "fieldEmail": "Email",
    "fieldPhone": "Phone",
    "fieldFullAddress": "Address",
    "fieldOrgName": "Name of company",
    "fieldOrgAddress": "Legal address",
    "fieldOrgInn": "Taxpayer Identification Number",
    "fieldOrgKpp": "Tax Registration Reason Code",
    "fieldOrgBankname": "Name of the bank",
    "fieldOrgRsch": "Acc.",
    "fieldOrgKsch": "Corr. acc.",
    "fieldOrgBik": "RCBIC",
    "fieldComment": "Comment",
    "payments": "Payments",
    "cashReceipt": "Cash receipt",
    "fulfillmentPlan": "Planned shipments",
    "fieldLeadTimeDays": "Lead time",
    "leadTimeDays": "{n} business day | {n} business days",
    "whatPreventsShipping": "Not enough in stock",
    "shortageLine": "{count} pcs {sku} ({pending})",
    "shipments": "Shipments",
    "shipmentItem": "{name}: {count} pcs",
    "trackingNumber": "Tracking number: {tracking}",
    "deliveryDetails": "Delivery details",
    "fieldDeliveryType": "Delivery method",
    "pickup": "Pickup",
    "fieldTrackNumber": "Tracking number",
    "fieldEstimatedWeight": "Estimated weight",
    "kg": "{value} kg",
    "fieldDeliveryAmount": "Delivery cost",
    "orderContents": "Order contents",
    "sku": "SKU: {sku}",
    "itemCount": "× {count} pcs"
  }
}
</i18n>
