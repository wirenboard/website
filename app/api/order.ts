import type { Ref } from 'vue';
import { fetchApi, sendApi } from '~/api/gateway';
import type {
  AvailableDeliveriesInfo,
  CheckoutPrefill,
  OrderCreated,
  OrderPayment,
  PayerType,
  PaymentsInfo,
  PaymentType,
} from '#shared/types';

export interface OrderPayload {
  payer_type: PayerType;
  payer: {
    fio: string;
    phone: string;
    additional: string;
    email: string;
    comment: string;
    inn: string;
    kpp: string;
    org_name: string;
    address: string;
  };
  payment_type: PaymentType;
  delivery_type: string;
  delivery: Record<string, string | number>;
}

export const useCheckoutPrefill = () => {
  const { locale } = useI18n();
  return useAsyncData(
    `${locale.value}:checkout-prefill`,
    () => fetchApi<CheckoutPrefill>('/checkout/prefill', { locale: locale.value }),
  );
};

export const useCheckoutDeliveries = (query: Ref<Record<string, unknown>>, watch: Ref<unknown>[]) => {
  const { locale } = useI18n();
  return useAsyncData(
    `${locale.value}:checkout-delivery`,
    () => fetchApi<AvailableDeliveriesInfo>('/checkout/delivery', { ...query.value, locale: locale.value }),
    { watch },
  );
};

export const useCheckoutPayments = (query: Ref<{ payer_type: PayerType; country: number }>) => {
  const { locale } = useI18n();
  return useAsyncData(
    `${locale.value}:checkout-payments`,
    () => fetchApi<PaymentsInfo>('/checkout/payments', { ...query.value, locale: locale.value }),
    { watch: [query] },
  );
};

export const CDEK_SERVICE_PATH = '/api/checkout/cdek';

export const createOrder = (locale: string, body: OrderPayload) =>
  sendApi<OrderCreated>('/orders', 'POST', body, locale);

const orderPath = (hash: string) => `/orders/${encodeURIComponent(hash)}`;

export const fetchOrderPayment = (locale: string, hash: string, paymentId?: string) =>
  fetchApi<OrderPayment>(`${orderPath(hash)}/payment`, { locale, payment_id: paymentId || undefined });

export const orderQrUrl = (hash: string, size: number) => `/api${orderPath(hash)}/payment/qr.png?size=${size}`;

export const payOrder = (locale: string, hash: string) =>
  sendApi<{ url: string }>(`${orderPath(hash)}/pay`, 'POST', undefined, locale);
