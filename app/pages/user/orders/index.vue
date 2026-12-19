<script lang="ts" setup>
import Alert from '~/components/Alert.vue';
import type { UserOrder } from '#shared/types';
import { useUserOrders } from '~/api/orders';

definePageMeta({ middleware: ['auth'] });

const { t } = useI18n();

usePageSeo({ title: t('title'), noindex: true });

const { filters, dateRange, page, pageSize, sort, sortAttr, sortDesc, toggleSort, queryParams } = useOrdersFilters();
const setSort = (value: string) => {
  sort.value = value;
  page.value = 1;
};

const { data, pending } = await useUserOrders(queryParams);

const {
  repeatingId, cancelingId, updId, repeatOrder: postRepeat, cancelOrder: postCancel, openUpd: postUpd,
} = useOrderRowActions();
const actionMessage = ref<{ type: 'success' | 'warning' | 'error'; text: string; orderId?: number } | null>(null);

const repeatOrder = async (id: number) => {
  const res = await postRepeat(id);
  if (!res) return;
  if ('error' in res) {
    actionMessage.value = { type: 'error', text: res.error ?? t('genericError') };
    return;
  }
  actionMessage.value = res.unavailable.length
    ? { type: 'warning', text: t('repeatPartial', { products: res.unavailable.join(', ') }) }
    : null;
};

const openUpd = async (order: UserOrder) => {
  const res = await postUpd(order);
  if (res && 'error' in res) actionMessage.value = { type: 'error', text: res.error ?? t('updError') };
};

const cancelDialogOrder = ref<UserOrder | null>(null);
const cancelOrder = (order: UserOrder) => {
  cancelDialogOrder.value = order;
};

const confirmCancelOrder = async () => {
  const order = cancelDialogOrder.value;
  cancelDialogOrder.value = null;
  if (!order) return;
  const res = await postCancel(order);
  if (!res) return;
  actionMessage.value = 'error' in res
    ? { type: 'error', text: res.error ?? t('cancelError') }
    : { type: 'success', text: '', orderId: order.id };
};

const localePath = useLocalePath();
const orderInfoUrl = (id: number) => localePath(`/user/orders/${id}`);
</script>

<template>
  <PageHeading :title="t('title')" />
  <div class="orders">
    <Alert v-if="actionMessage" :variant="actionMessage.type" class="orders-message">
      <i18n-t v-if="actionMessage.orderId" keypath="cancelSuccess">
        <template #order>
          <a :href="orderInfoUrl(actionMessage.orderId)" target="_blank">№{{ actionMessage.orderId }}</a>
        </template>
      </i18n-t>
      <template v-else>{{ actionMessage.text }}</template>
      <button type="button" class="orders-message-close" @click="actionMessage = null">&times;</button>
    </Alert>

    <OrdersList
      v-model:dateRange="dateRange"
      :data="data"
      :pending="pending"
      :filters="filters"
      :sortAttr="sortAttr"
      :sortDesc="sortDesc"
      :repeatingId="repeatingId"
      :cancelingId="cancelingId"
      :updId="updId"
      @toggle-sort="toggleSort"
      @set-sort="setSort"
      @repeat="repeatOrder"
      @cancel="cancelOrder"
      @upd="openUpd"
    />

    <OrdersPager
      v-if="data && data.orders.length"
      v-model:page="page"
      v-model:pageSize="pageSize"
      :pageCount="data.pagination.pages"
    />

    <Alert variant="info" class="orders-hint">
      <i18n-t keypath="hint">
        <template #settings>
          <NuxtLink :to="localePath('/user/settings')">{{ t('hintSettingsLink') }}</NuxtLink>
        </template>
      </i18n-t>
    </Alert>

    <ConfirmDialog
      :visible="!!cancelDialogOrder"
      :message="t('cancelConfirm')"
      @confirm="confirmCancelOrder"
      @cancel="cancelDialogOrder = null"
    />
  </div>
</template>

<style>
.orders-hint {
  margin-top: 24px;
}

.orders-hint a {
  text-decoration: underline;
}

.orders-message {
  position: relative;
  margin-bottom: 20px;
}

.orders-message-close {
  position: absolute;
  right: 12px;
  top: 8px;
  border: 0;
  background: none;
  font-size: 20px;
  cursor: pointer;
  line-height: 1;
}
</style>

<i18n>
{
  "ru": {
    "title": "Мои заказы",
    "hint": "Здесь отображаются заказы, сделанные с вашего email и с дополнительных email, указанных в {settings}",
    "hintSettingsLink": "настройках",
    "cancelConfirm": "Вы уверены, что хотите отменить этот заказ?",
    "cancelSuccess": "Заказ {order} был отменён",
    "cancelError": "Невозможно отменить этот заказ",
    "updError": "Не удалось получить документы. Попробуйте позже",
    "repeatPartial": "Часть товаров заказа не удалось добавить в корзину, так как они не доступны к продаже: {products}",
    "genericError": "Произошла ошибка"
  },
  "en": {
    "title": "My Orders",
    "hint": "Here is the list of orders made using your email and also additional emails from the {settings}",
    "hintSettingsLink": "account settings",
    "cancelConfirm": "Are you sure you want to cancel this order?",
    "cancelSuccess": "Order {order} has been cancelled",
    "cancelError": "Unable to cancel this order",
    "updError": "The documents could not be taken. Try again later",
    "repeatPartial": "Some order items could not be added to the cart as they are no longer available: {products}",
    "genericError": "An error occurred"
  }
}
</i18n>
