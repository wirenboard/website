import type { MaybeRef } from 'vue';
import type { ApiOptions } from '~/composables/useApi';
import type { UserOrderInfo, UserOrdersResponse } from '#shared/types';

export const useUserOrders = (query: MaybeRef<Record<string, unknown>>, opts?: ApiOptions<UserOrdersResponse>) =>
  useApi<UserOrdersResponse>('/user/orders/', query, opts);

export const useUserOrder = (idOrHash: string, opts?: ApiOptions<UserOrderInfo>) =>
  useApi<UserOrderInfo>(`/user/orders/${idOrHash}`, null, opts);

export const repeatUserOrder = (locale: string, id: number) =>
  $fetch<{ success: boolean; unavailableProducts: string[] }>(
    `/${locale}/ng/api/v1/user/orders/${id}/repeat/`,
    { method: 'POST' },
  );

export const cancelUserOrder = (locale: string, id: number) =>
  $fetch<{ success: boolean; message: string; status: number }>(
    `/${locale}/ng/api/v1/user/orders/${id}/cancel/`,
    { method: 'POST' },
  );

export const userOrderUpdUrl = (locale: string, id: number) => `/${locale}/ng/api/v1/user/orders/${id}/upd/`;

export const checkSignedIn = (locale: string) => $fetch(`/${locale}/ng/api/v1/user/orders/`);
