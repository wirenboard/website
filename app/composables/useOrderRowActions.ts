import type { FetchError } from 'ofetch';
import { cancelUserOrder, fetchUserOrderUpd, repeatUserOrder } from '~/api/orders';
import type { ApiErrorResponse, UserOrder } from '#shared/types';

type OrderActionTarget = Pick<UserOrder, 'id' | 'status' | 'can_cancel'>;

const errorMessage = (error: unknown) => {
  const data = (error as FetchError<ApiErrorResponse | string>).data;
  if (typeof data !== 'string') return data?.message || null;
  try {
    return (JSON.parse(data) as ApiErrorResponse).message || null;
  } catch {
    return null;
  }
};

export const useOrderRowActions = () => {
  const { locale } = useI18n();
  const { basket, open: openBasket } = useBasket();

  const repeatingId = ref<number | null>(null);
  const cancelingId = ref<number | null>(null);
  const updId = ref<number | null>(null);

  const repeatOrder = async (id: number) => {
    if (repeatingId.value) return null;
    repeatingId.value = id;
    try {
      const res = await repeatUserOrder(locale.value, id);
      basket.value = res.basket;
      openBasket();
      return { unavailable: res.unavailable };
    } catch (error) {
      return { error: errorMessage(error) };
    } finally {
      repeatingId.value = null;
    }
  };

  const cancelOrder = async (order: OrderActionTarget) => {
    if (cancelingId.value) return null;
    cancelingId.value = order.id;
    try {
      const res = await cancelUserOrder(locale.value, order.id);
      order.status = res.status;
      order.can_cancel = false;
      return { cancelled: true as const };
    } catch (error) {
      return { error: errorMessage(error) };
    } finally {
      cancelingId.value = null;
    }
  };

  const openUpd = async (order: Pick<UserOrder, 'id'>) => {
    if (updId.value) return null;
    const tab = window.open('', '_blank');
    updId.value = order.id;
    try {
      const html = await fetchUserOrderUpd(order.id);
      const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      if (tab) tab.location.href = url;
      else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      return { opened: true as const };
    } catch (error) {
      tab?.close();
      return { error: errorMessage(error) };
    } finally {
      updId.value = null;
    }
  };

  return { repeatingId, cancelingId, updId, repeatOrder, cancelOrder, openUpd };
};
