import type { FetchError } from 'ofetch';
import type { Ref } from 'vue';
import { createOrder, payOrder, type OrderPayload } from '~/api/order';
import {
  OrderErrorKind,
  type ApiErrorResponse,
  type CustomerData,
  type PayerType,
  type PaymentType,
} from '#shared/types';

const FORM_FIELDS: Record<string, string> = { org_name: 'orgName', code: 'promocode' };

const parseErrors = (data: ApiErrorResponse | undefined): Record<string, string> => {
  const result: Record<string, string> = {};
  for (const [field, messages] of Object.entries(data?.errors ?? {})) {
    const name = field.split('.').pop()!;
    if (messages[0]) result[FORM_FIELDS[name] ?? name] = messages[0];
  }
  return result;
};

const TOLD_ERRORS = new Set([
  'basket_empty', 'basket_unavailable', 'delivery_unavailable', 'delivery_failed',
  'promocode_invalid', 'promocode_payer_type', 'too_many_requests', 'csrf_failed',
]);

const deliveryPayload = (data: Record<string, unknown>, country: number) => {
  const result: Record<string, string | number> = { country };
  for (const [key, value] of Object.entries(data)) {
    if (key === 'country' || value === null || value === undefined || value === '') continue;
    result[key] = key === 'cdek_pvz_tariff' ? Number(value) || 0 : String(value);
  }
  return result;
};

export const useOrderSubmit = (params: {
  formRef: Ref<HTMLFormElement | null>;
  payerType: Ref<PayerType>;
  individual: Ref<CustomerData['individual']>;
  entity: Ref<CustomerData['entity']>;
  paymentType: Ref<PaymentType>;
  deliveryType: Ref<string>;
  deliveryData: Ref<Record<string, unknown>>;
  country: Ref<number>;
  blocked: Ref<boolean>;
}) => {
  const { locale } = useI18n();
  const localePath = useLocalePath();
  const { load: reloadBasket, basket } = useBasket();

  const submitPending = ref(false);
  const orderError = ref(false);
  const orderErrorKind = ref<OrderErrorKind | null>(null);
  const orderErrorMessage = ref<string | null>(null);
  const fieldErrors = ref<Record<string, string>>({});

  const payload = (): OrderPayload => {
    const isEntity = params.payerType.value === 'entity';
    const person = isEntity ? params.entity.value : params.individual.value;
    const { entity } = params;
    return {
      payer_type: params.payerType.value,
      payer: {
        fio: person.fio,
        phone: person.phone,
        additional: person.additional,
        email: person.email,
        comment: person.comment,
        inn: isEntity ? entity.value.inn : '',
        kpp: isEntity ? entity.value.kpp : '',
        org_name: isEntity ? entity.value.orgName : '',
        address: isEntity ? entity.value.address : '',
      },
      payment_type: params.paymentType.value,
      delivery_type: params.deliveryType.value,
      delivery: deliveryPayload(params.deliveryData.value, params.country.value),
    };
  };

  const showError = (error: FetchError<ApiErrorResponse>) => {
    const data = error.data;
    fieldErrors.value = parseErrors(data);
    orderErrorKind.value = data?.code === OrderErrorKind.Payment ? OrderErrorKind.Payment : null;
    orderErrorMessage.value = data?.code && TOLD_ERRORS.has(data.code) ? data.message : null;
    orderError.value = true;
    nextTick(() => {
      if (Object.keys(fieldErrors.value).length) {
        const firstErrorInput = document.querySelector('.input-errorMessage')
          ?.closest('.input-wrapper')?.querySelector('input');
        if (firstErrorInput) {
          firstErrorInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
          firstErrorInput.focus();
          return;
        }
      }
      document.querySelector('.order-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  // the order already exists: a failed start of the payment leads to its payment page
  const goToPayment = async (hash: string, paymentType: PaymentType) => {
    const payPage = localePath(`/order/pay?${new URLSearchParams({ hash })}`);
    if (paymentType === 'card') {
      try {
        const { url } = await payOrder(locale.value, hash);
        window.location.replace(url);
        return;
      } catch {
        await navigateTo(`${payPage}&gateway=failed`, { replace: true });
        return;
      }
    }
    await navigateTo(payPage, { replace: true });
  };

  const makeOrder = async () => {
    if (submitPending.value || params.blocked.value) return;

    const firstInvalid = params.formRef.value?.querySelector(':invalid:not(fieldset)') as HTMLElement | null;
    if (firstInvalid) {
      firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstInvalid.focus();
      return;
    }

    fieldErrors.value = {};
    orderError.value = false;
    orderErrorKind.value = null;
    orderErrorMessage.value = null;
    submitPending.value = true;
    try {
      const created = await createOrder(locale.value, payload());
      if (basket.value) trackPurchase(created.id, basket.value);
      reloadBasket().catch(() => {});
      await goToPayment(created.hash, created.payment_type);
    } catch (error) {
      showError(error as FetchError<ApiErrorResponse>);
      submitPending.value = false;
    }
  };

  return { submitPending, orderError, orderErrorKind, orderErrorMessage, fieldErrors, makeOrder };
};
