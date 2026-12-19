import type { Ref } from 'vue';
import { fetchApi, sendApi } from '~/api/gateway';
import type { OrderStatusName, UserOrderInfo, UserOrderRepeated, UserOrders } from '#shared/types';

export const useUserOrders = (query: Ref<Record<string, unknown>>) => {
  const { locale } = useI18n();
  return useAsyncData(
    `${locale.value}:user-orders`,
    () => fetchApi<UserOrders>('/orders', { ...query.value, locale: locale.value }),
    { watch: [query] },
  );
};

export const useUserOrder = (ident: string) => {
  const { locale } = useI18n();
  return useAsyncData(
    `${locale.value}:user-order:${ident}`,
    () => fetchApi<UserOrderInfo>(`/orders/${encodeURIComponent(ident)}`, { locale: locale.value }),
  );
};

export const repeatUserOrder = (locale: string, id: number) =>
  sendApi<UserOrderRepeated>(`/orders/${id}/repeat`, 'POST', undefined, locale);

export const cancelUserOrder = (locale: string, id: number) =>
  sendApi<{ status: OrderStatusName }>(`/orders/${id}/cancel`, 'POST', undefined, locale);

export const fetchUserOrderUpd = (id: number) => $fetch<string>(`/api/orders/${id}/upd`, { responseType: 'text' });
