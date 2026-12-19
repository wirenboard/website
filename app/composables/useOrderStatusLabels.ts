import type { CatalogMoney, OrderPayStatusName, OrderStatusName } from '#shared/types';

const STATUS_LABELS: Record<string, Record<OrderStatusName, string>> = {
  ru: {
    new: 'Новый',
    agreed: 'Передан в сборку',
    ready_to_ship: 'Готов к отгрузке',
    sent: 'Отгружен',
    partial_sent: 'Частично отгружен',
    ready_for_pickup: 'Готов к выдаче',
    partial_ready_for_pickup: 'Частично готов к выдаче',
    cancelled: 'Отменён',
  },
  en: {
    new: 'New',
    agreed: 'Agreed',
    ready_to_ship: 'Ready to ship',
    sent: 'Shipped',
    partial_sent: 'Partially shipped',
    ready_for_pickup: 'Ready for pickup',
    partial_ready_for_pickup: 'Partially ready for pickup',
    cancelled: 'Cancelled',
  },
};
const PAY_STATUS_LABELS: Record<string, Record<OrderPayStatusName, string>> = {
  ru: { not_paid: 'Не оплачен', paid: 'Оплачен', partial: 'Частично оплачен' },
  en: { not_paid: 'Not paid', paid: 'Paid', partial: 'Partially paid' },
};

export type BadgeVariant = 'neutral' | 'info' | 'success' | 'warning' | 'error';

const STATUS_VARIANTS: Record<OrderStatusName, BadgeVariant> = {
  new: 'neutral',
  agreed: 'info',
  ready_to_ship: 'info',
  sent: 'success',
  partial_sent: 'warning',
  ready_for_pickup: 'success',
  partial_ready_for_pickup: 'warning',
  cancelled: 'error',
};
const PAY_STATUS_VARIANTS: Record<OrderPayStatusName, BadgeVariant> = {
  not_paid: 'error',
  paid: 'success',
  partial: 'warning',
};

const toOptions = <T extends string>(list: Record<T, string>) =>
  (Object.entries(list) as [T, string][]).map(([value, label]) => ({ value, label }));

export const orderMoney = (money: CatalogMoney, orderLanguage: string | null | undefined) => {
  const { value, currency } = localPrice(money, orderLanguage === 'en' ? 'en' : 'ru');
  return formatPrice(value, currency);
};

export const useOrderStatusLabels = () => {
  const { locale } = useI18n();

  const statusList = computed(() => STATUS_LABELS[locale.value] ?? STATUS_LABELS.ru!);
  const payStatusList = computed(() => PAY_STATUS_LABELS[locale.value] ?? PAY_STATUS_LABELS.ru!);
  const statusOptions = computed(() => toOptions(statusList.value));
  const payStatusOptions = computed(() => toOptions(payStatusList.value));
  const statusVariant = (status: OrderStatusName): BadgeVariant => STATUS_VARIANTS[status] ?? 'neutral';
  const payStatusVariant = (payStatus: OrderPayStatusName): BadgeVariant => PAY_STATUS_VARIANTS[payStatus] ?? 'neutral';

  return { statusList, payStatusList, statusOptions, payStatusOptions, statusVariant, payStatusVariant };
};
