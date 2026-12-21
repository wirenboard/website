<script lang="ts" setup>
import InputText from 'primevue/inputtext';
import Select from '~/components/Select.vue';
import type { UserOrder, UserOrders } from '#shared/types';
import type { OrdersFiltersState } from '~/composables/useOrdersFilters';
import type { TableColumn } from '~/components/Table.vue';

const props = withDefaults(defineProps<{
  data: UserOrders | null | undefined;
  pending: boolean;
  sortAttr: string;
  sortDesc: boolean;
  repeatingId: number | null;
  cancelingId: number | null;
  updId: number | null;
  bordered?: boolean;
}>(), {
  bordered: false,
});

const emit = defineEmits<{
  toggleSort: [attr: string];
  setSort: [sort: string];
  repeat: [id: number];
  cancel: [order: UserOrder];
  upd: [order: UserOrder];
}>();

const dateRange = defineModel<(Date | null)[] | null>('dateRange');
const filters = defineModel<OrdersFiltersState>('filters', { required: true });

const { t, locale } = useI18n();

const { statusList, payStatusList, statusOptions, payStatusOptions, statusVariant, payStatusVariant } = useOrderStatusLabels();

const sawOrgColumn = ref(false);
watchEffect(() => {
  if (props.data?.orders.some((order) => order.org_name)) {
    sawOrgColumn.value = true;
  }
});

const columns = computed<TableColumn[]>(() => [
  { sortAttr: 'id', label: t('fieldId') },
  { sortAttr: 'created', label: t('fieldDate'), class: 'orders-col-date' },
  { sortAttr: 'email', label: t('fieldEmail'), class: 'orders-col-email' },
  ...(sawOrgColumn.value ? [{ sortAttr: 'org_name', label: t('fieldOrgName') }] : []),
  { sortAttr: 'status', label: t('fieldStatus'), class: 'orders-col-status' },
  { sortAttr: 'pay_status', label: t('fieldPayStatus'), class: 'orders-col-paystatus' },
  { sortAttr: 'total', label: t('fieldSum'), class: 'orders-col-sum' },
]);

const localePath = useLocalePath();
const orderInfoUrl = (id: number) => localePath(`/user/orders/${id}`);

// Calling t() directly inside a <template #slotName> that Table renders via <slot> throws
// "$setup.t is not a function" — the local-scope i18n macro's injected t isn't reachable from
// inside a slot closure passed into a child component. Resolving the strings here, outside any
// slot, and referencing the plain values in the template sidesteps it.
const filterLabels = computed(() => ({
  id: t('fieldId'),
  email: t('fieldEmail'),
  orgName: t('fieldOrgName'),
  status: t('fieldStatus'),
  payStatus: t('fieldPayStatus'),
  sum: t('fieldSum'),
}));
const emptyLabel = computed(() => t('empty'));

const filtersOpen = ref(false);
const activeFilters = computed(() =>
  [filters.value.email, filters.value.org, filters.value.total, filters.value.status, filters.value.payStatus]
    .filter(Boolean).length + (dateRange.value?.[0] && dateRange.value?.[1] ? 1 : 0));
const sortOptions = computed(() => [
  { value: '-id', label: t('sortNew') },
  { value: 'id', label: t('sortOld') },
  { value: '-total', label: t('sortTotalDown') },
  { value: 'total', label: t('sortTotalUp') },
]);
const currentSort = computed(() => `${props.sortDesc ? '-' : ''}${props.sortAttr}`);

const formatSum = (order: UserOrder) => orderMoney(order.total, order.language);

const formatDate = (timestamp: number) => new Date(timestamp * 1000).toLocaleDateString(locale.value === 'ru' ? 'ru-RU' : 'en-GB', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
</script>

<template>
  <div class="orders-mobile">
    <div class="orders-mobile-tools">
      <InputText
        v-model="filters.id"
        class="orders-mobile-search"
        inputmode="numeric"
        :placeholder="t('searchId')"
        :aria-label="t('searchId')"
      />
      <button
        type="button"
        class="orders-mobile-filterBtn"
        :class="{ 'orders-mobile-filterBtn--on': filtersOpen || activeFilters }"
        :aria-expanded="filtersOpen"
        @click="filtersOpen = !filtersOpen"
      >
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M3 5h14M6 10h8M9 15h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        </svg>
        {{ t('filters') }}
        <span v-if="activeFilters" class="orders-mobile-filterCount">{{ activeFilters }}</span>
      </button>
    </div>

    <div v-show="filtersOpen" class="orders-mobile-panel">
      <div class="orders-mobile-field orders-mobile-field--wide">
        <span>{{ t('fieldDate') }}</span>
        <OrdersDateRangeFilter v-model="dateRange" />
      </div>
      <div class="orders-mobile-field">
        <span>{{ t('fieldStatus') }}</span>
        <Select
          v-model="filters.status"
          :options="statusOptions"
          optionLabel="label"
          optionValue="value"
          :placeholder="t('any')"
          showClear
        />
      </div>
      <div class="orders-mobile-field">
        <span>{{ t('fieldPayStatus') }}</span>
        <Select
          v-model="filters.payStatus"
          :options="payStatusOptions"
          optionLabel="label"
          optionValue="value"
          :placeholder="t('any')"
          showClear
        />
      </div>
      <label class="orders-mobile-field">
        <span>{{ t('fieldEmail') }}</span>
        <InputText v-model="filters.email" />
      </label>
      <label class="orders-mobile-field">
        <span>{{ t('fieldSum') }}</span>
        <InputText v-model="filters.total" inputmode="decimal" />
      </label>
      <label v-if="sawOrgColumn" class="orders-mobile-field orders-mobile-field--wide">
        <span>{{ t('fieldOrgName') }}</span>
        <InputText v-model="filters.org" />
      </label>
      <div class="orders-mobile-field orders-mobile-field--wide">
        <span>{{ t('sort') }}</span>
        <Select
          :modelValue="currentSort"
          :options="sortOptions"
          optionLabel="label"
          optionValue="value"
          :placeholder="t('sort')"
          @update:modelValue="emit('setSort', $event)"
        />
      </div>
    </div>

    <div v-if="pending" class="orders-cards">
      <div v-for="n in 4" :key="n" class="orders-card orders-card--skeleton">
        <div class="orders-card-bar" />
        <div class="orders-card-bar orders-card-bar--short" />
      </div>
    </div>
    <div v-else-if="!data?.orders.length" class="orders-cards-empty">{{ t('empty') }}</div>
    <ul v-else class="orders-cards">
      <li v-for="order in data.orders" :key="order.id" class="orders-card">
        <div class="orders-card-head">
          <NuxtLink :to="orderInfoUrl(order.id)" class="orders-card-id">№{{ order.id }}</NuxtLink>
          <span class="orders-card-date">{{ formatDate(order.created) }}</span>
        </div>
        <div class="orders-card-badges">
          <Badge :variant="statusVariant(order.status)">{{ statusList[order.status] }}</Badge>
          <Badge :variant="payStatusVariant(order.pay_status)">{{ payStatusList[order.pay_status] }}</Badge>
        </div>
        <div v-if="order.org_name || order.email" class="orders-card-who">
          <span v-if="order.org_name">{{ order.org_name }}</span>
          <span v-if="order.email">{{ order.email }}</span>
        </div>
        <div class="orders-card-foot">
          <span class="orders-card-sum">{{ formatSum(order) }}</span>
          <OrdersRowActions
            :order="order"
            :repeatingId="repeatingId"
            :cancelingId="cancelingId"
            :updId="updId"
            @repeat="emit('repeat', $event)"
            @cancel="emit('cancel', $event)"
            @upd="emit('upd', $event)"
          />
        </div>
      </li>
    </ul>
  </div>

  <Table
    class="orders-desktop"
    :columns="columns"
    :sortAttr="sortAttr"
    :sortDesc="sortDesc"
    :bordered="bordered"
    :striped="false"
    :pending="pending"
    :empty="!data?.orders.length"
    @toggle-sort="emit('toggleSort', $event)"
  >
    <template #filters>
      <th><InputText v-model="filters.id" :placeholder="filterLabels.id" :aria-label="filterLabels.id" /></th>
      <th class="orders-col-date"><OrdersDateRangeFilter v-model="dateRange" /></th>
      <th class="orders-col-email"><InputText v-model="filters.email" :placeholder="filterLabels.email" :aria-label="filterLabels.email" /></th>
      <th v-if="sawOrgColumn"><InputText v-model="filters.org" :placeholder="filterLabels.orgName" :aria-label="filterLabels.orgName" /></th>
      <th class="orders-col-status">
        <Select
          v-model="filters.status"
          :options="statusOptions"
          optionLabel="label"
          optionValue="value"
          :placeholder="filterLabels.status"
          size="small"
          showClear
        />
      </th>
      <th class="orders-col-paystatus">
        <Select
          v-model="filters.payStatus"
          :options="payStatusOptions"
          optionLabel="label"
          optionValue="value"
          :placeholder="filterLabels.payStatus"
          size="small"
          showClear
        />
      </th>
      <th class="orders-col-sum"><InputText v-model="filters.total" :placeholder="filterLabels.sum" :aria-label="filterLabels.sum" /></th>
      <th></th>
    </template>

    <template #rows>
      <tr v-for="order in data?.orders ?? []" :key="order.id">
        <td><a :href="orderInfoUrl(order.id)" target="_blank">{{ order.id }}</a></td>
        <td class="orders-col-date">{{ formatDate(order.created) }}</td>
        <td class="orders-col-email">{{ order.email }}</td>
        <td v-if="sawOrgColumn">{{ order.org_name ?? '-' }}</td>
        <td class="orders-col-status"><Badge :variant="statusVariant(order.status)">{{ statusList[order.status] }}</Badge></td>
        <td class="orders-col-paystatus"><Badge :variant="payStatusVariant(order.pay_status)">{{ payStatusList[order.pay_status] }}</Badge></td>
        <td class="orders-col-sum">{{ formatSum(order) }}</td>
        <td>
          <OrdersRowActions
            :order="order"
            :repeatingId="repeatingId"
            :cancelingId="cancelingId"
            :updId="updId"
            @repeat="emit('repeat', $event)"
            @cancel="emit('cancel', $event)"
            @upd="emit('upd', $event)"
          />
        </td>
      </tr>
    </template>

    <template #empty>{{ emptyLabel }}</template>
  </Table>
</template>

<style>
.orders-mobile {
  display: none;
}

@media (max-width: 1100px) {
  .orders-mobile {
    display: block;
    margin-bottom: 20px;
  }

  .data-table-wrapper.orders-desktop {
    display: none;
  }
}

.orders-mobile-tools {
  display: flex;
  gap: 8px;
}

.orders-mobile .orders-mobile-search {
  flex: 1;
  min-width: 0;
}

.orders-mobile input[data-pc-name="inputtext"],
.orders-mobile [data-pc-extend="inputtext"] {
  box-sizing: border-box;
  width: 100%;
  height: 44px;
  padding: 0 14px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 16px;
  color: var(--heading-color);
  background: #fff;
}

.orders-mobile [data-pc-name="select"] {
  box-sizing: border-box;
  width: 100%;
  height: 44px;
  align-items: center;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: #fff;
  box-shadow: none;
}

.orders-mobile [data-pc-name="select"] [data-pc-section="label"] {
  padding: 0 12px;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 15px;
  line-height: 42px;
  color: var(--heading-color);
}

.orders-mobile [data-pc-name="select"] [data-pc-section="label"][data-p~="placeholder"],
.orders-mobile [data-pc-name="select"] .p-placeholder {
  color: var(--text-secondary-color);
}

.orders-mobile [data-pc-name="datepicker"],
.orders-mobile [data-pc-name="datepicker"] input {
  width: 100%;
}

.orders-mobile-filterBtn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 44px;
  padding: 0 14px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: #fff;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 15px;
  color: var(--heading-color);
  cursor: pointer;
}

.orders-mobile-filterBtn svg {
  width: 18px;
  height: 18px;
}

.orders-mobile-filterBtn--on {
  border-color: var(--primary-color);
  color: var(--primary-color-hover);
}

.orders-mobile-filterCount {
  display: inline-grid;
  place-items: center;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 10px;
  background: var(--primary-color);
  color: #fff;
  font-size: 12px;
}

.orders-mobile-panel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 12px;
  padding: 16px;
  border-radius: 12px;
  background: var(--gray-color);
}

.orders-mobile-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  font-size: 13px;
  color: var(--text-secondary-color);
}

.orders-mobile-field--wide {
  grid-column: 1 / -1;
}

.orders-cards {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}

@media (min-width: 640px) {
  .orders-cards {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  .orders-mobile-tools {
    max-width: 560px;
  }

  .orders-mobile-panel {
    grid-template-columns: repeat(3, 1fr);
  }
}

.orders-card {
  display: flex;
  flex-direction: column;
  padding: 16px;
  border: 1px solid var(--card-border-color);
  border-radius: 12px;
  background: #fff;
  box-shadow: var(--card-shadow);
}

.orders-card-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.orders-card-id {
  font-size: 18px;
  font-weight: 500;
  color: var(--heading-color);
  text-decoration: none;
}

.orders-card-date {
  font-size: 13px;
  color: var(--text-secondary-color);
  white-space: nowrap;
}

.orders-card-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.orders-card-who {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 10px;
  font-size: 14px;
  color: var(--text-color);
  overflow-wrap: anywhere;
}

.orders-card-foot {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--card-border-color);
}

.orders-card-who + .orders-card-foot,
.orders-card-badges + .orders-card-foot {
  margin-top: auto;
}

.orders-card-badges,
.orders-card-who {
  margin-bottom: 12px;
}

.orders-card-sum {
  font-size: 18px;
  font-weight: 500;
  color: var(--heading-color);
  white-space: nowrap;
}

.orders-card-foot .orders-actions {
  gap: 4px;
}

.orders-card-foot .orders-action-icon {
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: var(--gray-color);
}

.orders-card-foot .orders-action-icon svg {
  width: 18px;
  height: 18px;
}

.orders-cards-empty {
  margin-top: 16px;
  padding: 32px 16px;
  border-radius: 12px;
  background: var(--gray-color);
  text-align: center;
  color: var(--text-secondary-color);
}

.orders-card--skeleton {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.orders-card-bar {
  height: 16px;
  border-radius: 4px;
  background: var(--gray-color);
  animation: data-table-skeleton-pulse 1.4s ease-in-out infinite;
}

.orders-card-bar--short {
  width: 55%;
}

.data-table th:first-child,
.data-table td:first-child {
  width: 70px;
}

.data-table th.orders-col-date,
.data-table td.orders-col-date {
  width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.data-table th.orders-col-sum,
.data-table td.orders-col-sum {
  width: 110px;
  white-space: nowrap;
}

.data-table th:last-child,
.data-table td:last-child {
  width: 70px;
  white-space: nowrap;
}

.data-table th.orders-col-email,
.data-table td.orders-col-email {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.data-table th.orders-col-status,
.data-table td.orders-col-status {
  width: 200px;
}

.data-table th.orders-col-paystatus,
.data-table td.orders-col-paystatus {
  min-width: 140px;
}

.data-table-filterrow [data-pc-name="inputtext"],
.data-table-filterrow [data-pc-extend="inputtext"] {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 7px 10px;
  border: 1px solid var(--border-color);
  border-radius: 2px;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 13px;
  color: var(--text-color);
  background: #fff;
}

.data-table-filterrow [data-pc-name="inputtext"]:focus,
.data-table-filterrow [data-pc-extend="inputtext"]:focus {
  outline: 2px solid var(--link-color);
  outline-offset: 2px;
  border-color: var(--border-color-hover);
}

.data-table-filterrow [data-pc-name="select"] {
  width: 100%;
  height: 31px;
  font-size: 13px;
  box-shadow: none;
}

.data-table-filterrow [data-pc-section="label"] {
  font-size: 13px;
  line-height: normal;
  color: var(--text-color);
}

.data-table-filterrow [data-pc-section="dropdown"],
.data-table-filterrow [data-pc-section="clearicon"] {
  margin-right: 6px;
}
</style>

<i18n>
{
  "ru": {
    "fieldId": "№",
    "fieldDate": "Дата",
    "fieldEmail": "Email",
    "fieldOrgName": "Организация",
    "fieldStatus": "Статус заказа",
    "fieldPayStatus": "Статус оплаты",
    "fieldSum": "Сумма",
    "empty": "Заказов не найдено",
    "searchId": "Номер заказа",
    "filters": "Фильтры",
    "any": "Любой",
    "sort": "Сортировка",
    "sortNew": "Сначала новые",
    "sortOld": "Сначала старые",
    "sortTotalDown": "Сначала дорогие",
    "sortTotalUp": "Сначала дешёвые"
  },
  "en": {
    "fieldId": "#",
    "fieldDate": "Date",
    "fieldEmail": "Email",
    "fieldOrgName": "Organization",
    "fieldStatus": "Order status",
    "fieldPayStatus": "Payment status",
    "fieldSum": "Sum",
    "empty": "No orders found",
    "searchId": "Order number",
    "filters": "Filters",
    "any": "Any",
    "sort": "Sort",
    "sortNew": "Newest first",
    "sortOld": "Oldest first",
    "sortTotalDown": "Highest sum first",
    "sortTotalUp": "Lowest sum first"
  }
}
</i18n>
