import type { Ref } from 'vue';
import { useCheckoutDeliveries } from '~/api/order';
import { DeliveryError } from '#shared/types';

type DeliveryValue = string | number | null | undefined;

const DELIVERY_DATA_KEYS = [
  'city', 'postcode', 'street', 'house', 'room',
  'cdek_pvz_id', 'cdek_pvz_address', 'cdek_pvz_country_code',
  'cdek_pvz_city_code', 'cdek_pvz_city', 'cdek_pvz_tariff', 'cdek_pvz_postal_code',
];

const normalizeDeliveryData = (value: Record<string, DeliveryValue>) =>
  DELIVERY_DATA_KEYS.map((key) => `${key}=${value[key] ?? ''}`).join('|');

const nonEmpty = (value: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(value).filter(([, item]) => item !== '' && item !== null && item !== undefined));

export const useOrderDelivery = async (
  initial: { type: string; data: Record<string, DeliveryValue> },
  country: Ref<number>,
) => {
  const deliveryData = ref<Record<string, DeliveryValue>>({ ...initial.data });
  const deliveryType = ref(initial.type);

  const settledDeliveryData = ref<Record<string, DeliveryValue>>({ ...deliveryData.value });
  let lastDeliveryDataJson = normalizeDeliveryData(deliveryData.value);
  let deliveryDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  watch(deliveryData, (value, oldValue) => {
    const json = normalizeDeliveryData(value);
    if (json === lastDeliveryDataJson) return;
    lastDeliveryDataJson = json;

    if (deliveryDebounceTimer) clearTimeout(deliveryDebounceTimer);
    if (value.cdek_pvz_id !== oldValue?.cdek_pvz_id) {
      settledDeliveryData.value = { ...value };
      return;
    }
    deliveryDebounceTimer = setTimeout(() => {
      if (['city', 'postcode', 'street', 'house'].some((key) => !String(value[key] ?? '').trim())) return;
      settledDeliveryData.value = { ...value };
    }, 1500);
  }, { deep: true });

  const deliveryQuery = computed(() => nonEmpty({ ...settledDeliveryData.value, country: country.value }));
  const {
    data: deliveryInfo,
    pending: deliveryInfoPending,
    error: deliveryFetchError,
    refresh: refreshDelivery,
  } = await useCheckoutDeliveries(deliveryQuery, [country, settledDeliveryData]);

  const selectedDeliveryItem = computed(() => deliveryInfo.value?.find((item) => item.id === deliveryType.value));
  const deliveryErrorKind = computed<DeliveryError | null>(() => {
    if (deliveryFetchError.value) return DeliveryError.Network;
    const error = selectedDeliveryItem.value?.error;
    if (!error) return null;
    return error === DeliveryError.AddressUnavailable ? DeliveryError.AddressUnavailable : DeliveryError.Network;
  });
  const fulfillmentDeliveryError = computed(() => deliveryErrorKind.value !== null);
  const deliveryPrice = computed(() => selectedDeliveryItem.value?.price ?? 0);
  const deliveryPricePending = computed(() => (selectedDeliveryItem.value?.price ?? null) === null);
  const anyDeliveryFreeFromPromocode = computed(() =>
    deliveryInfo.value?.some((item) => item.free_delivery) ?? false,
  );
  const deliveryPromocodeIneffective = computed(() =>
    anyDeliveryFreeFromPromocode.value
    && !selectedDeliveryItem.value?.free_delivery
    && !deliveryPricePending.value
    && deliveryPrice.value > 0,
  );

  return {
    deliveryData,
    deliveryType,
    deliveryInfo,
    deliveryInfoPending,
    refreshDelivery,
    selectedDeliveryItem,
    deliveryErrorKind,
    fulfillmentDeliveryError,
    deliveryPrice,
    deliveryPricePending,
    deliveryPromocodeIneffective,
  };
};
