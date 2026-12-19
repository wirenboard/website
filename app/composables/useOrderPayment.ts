import type { Ref } from 'vue';
import { useCheckoutPayments } from '~/api/order';
import type { PayerType, PaymentsInfo, PaymentType } from '#shared/types';

export const useOrderPayment = async (payerType: Ref<PayerType>, country: Ref<number>, initial: PaymentsInfo) => {
  const query = computed(() => ({ payer_type: payerType.value, country: country.value }));
  const { data: paymentsInfo } = await useCheckoutPayments(query);

  const paymentType = ref<PaymentType>(paymentsInfo.value?.default ?? initial.default);

  const payerTypeChanged = ref(false);
  watch(payerType, () => {
    payerTypeChanged.value = true;
  });

  watch(paymentsInfo, (info) => {
    if (!info) return;
    if (payerTypeChanged.value || !info.methods.includes(paymentType.value)) {
      payerTypeChanged.value = false;
      paymentType.value = info.default;
    }
  });

  return { paymentsInfo, paymentType };
};
