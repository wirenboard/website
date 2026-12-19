import type { OrderPayStatusName, OrderStatusName } from '#shared/types';

export interface OrdersFiltersState {
  id: string;
  email: string;
  org: string;
  total: string;
  status: OrderStatusName | null;
  payStatus: OrderPayStatusName | null;
}

const queryStr = (route: ReturnType<typeof useRoute>, key: string): string | null => {
  const v = route.query[key];
  return typeof v === 'string' && v !== '' ? v : null;
};
const queryNum = (route: ReturnType<typeof useRoute>, key: string): number | null => {
  const v = queryStr(route, key);
  const n = v !== null ? Number(v) : NaN;
  return Number.isNaN(n) ? null : n;
};

const toIsoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIsoDay = (s: string | null): Date | null => {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};

export const useOrdersFilters = () => {
  const route = useRoute();
  const router = useRouter();

  const filters = reactive<OrdersFiltersState>({
    id: queryStr(route, 'id') ?? '',
    email: queryStr(route, 'email') ?? '',
    org: queryStr(route, 'org') ?? '',
    total: queryStr(route, 'total') ?? '',
    status: queryStr(route, 'status') as OrderStatusName | null,
    payStatus: queryStr(route, 'pay_status') as OrderPayStatusName | null,
  });
  const appliedFilters = reactive({ ...filters });

  const initialFrom = fromIsoDay(queryStr(route, 'created_from'));
  const initialTo = fromIsoDay(queryStr(route, 'created_to'));
  const dateRange = ref<(Date | null)[] | null>(initialFrom && initialTo ? [initialFrom, initialTo] : null);
  const appliedDateRange = ref<(Date | null)[] | null>(dateRange.value ? [...dateRange.value] : null);

  const page = ref(queryNum(route, 'page') ?? 1);
  const pageSize = ref(queryNum(route, 'per_page') ?? 20);
  const sort = ref(queryStr(route, 'sort') ?? '-id');
  const sortAttr = computed(() => sort.value.replace(/^-/, ''));
  const sortDesc = computed(() => sort.value.startsWith('-'));

  const toggleSort = (attr: string) => {
    sort.value = sortAttr.value === attr && !sortDesc.value ? `-${attr}` : attr;
    page.value = 1;
  };

  watch(pageSize, () => {
    page.value = 1;
  });

  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  const scheduleApply = () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      page.value = 1;
      Object.assign(appliedFilters, filters);
      appliedDateRange.value = dateRange.value ? [...dateRange.value] : null;
    }, 400);
  };
  watch(filters, scheduleApply, { deep: true });
  watch(dateRange, scheduleApply);

  const queryParams = computed(() => {
    const f = appliedFilters;
    const params: Record<string, string | number> = { page: page.value, per_page: pageSize.value, sort: sort.value };
    if (/^\d+$/.test(f.id.trim())) params.id = f.id.trim();
    if (f.email) params.email = f.email;
    if (f.org) params.org = f.org;
    if (f.total) params.total = f.total;
    if (f.status) params.status = f.status;
    if (f.payStatus) params.pay_status = f.payStatus;
    const [from, to] = appliedDateRange.value ?? [];
    if (from && to) {
      params.created_from = toIsoDay(from);
      params.created_to = toIsoDay(to);
    }
    return params;
  });

  watch(queryParams, (params) => {
    router.replace({ query: params });
  });

  return { filters, dateRange, page, pageSize, sort, sortAttr, sortDesc, toggleSort, queryParams };
};
