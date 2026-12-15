import type { MaybeRef } from 'vue';
import type { ApiOptions } from '~/composables/useApi';
import type {
  AvailableDeliveriesInfo,
  BasketPricingResponse,
  OrderInfo,
  PaymentsInfo,
  PromocodeNotice,
} from '#shared/types';

export const useOrderPrefillInfo = (opts?: ApiOptions<OrderInfo>) =>
  useApi<OrderInfo>('/order/prefill-info/', null, opts);

export const useOrderDeliveries = (
  query: MaybeRef<Record<string, unknown>>,
  opts?: ApiOptions<AvailableDeliveriesInfo>,
) => useApi<AvailableDeliveriesInfo>('/order/delivery/', query, opts);

export const useOrderPayments = (
  params: MaybeRef<{ payerType: string; country: number }>,
  opts?: ApiOptions<PaymentsInfo>,
) => useApi<PaymentsInfo>('/order/payments/', params, opts);

export const useOrderCreate = (body: MaybeRef<unknown>) =>
  useApi<{ redirect_url: string }>('/order/create/', null, { method: 'POST', body, immediate: false });

export interface PromocodeResult {
  active: boolean;
  notices: PromocodeNotice[];
  basketData: BasketPricingResponse;
  deliveryOptions?: AvailableDeliveriesInfo;
}

export const usePromocodeCheck = (
  body: MaybeRef<{ code: string; payerType: string; deliveryQuery?: Record<string, unknown> }>,
) => useApi<PromocodeResult>('/basket/promocode/', null, { method: 'POST', body, immediate: false });
