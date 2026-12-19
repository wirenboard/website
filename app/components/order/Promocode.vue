<script setup lang="ts">
import type { FetchError } from 'ofetch';
import Button from '~/components/Button.vue';
import Alert from '~/components/Alert.vue';
import { fetchBasket, removePromocode, setPromocode } from '~/api/basket';
import type { ApiErrorResponse, Basket, PayerType, PromocodeNotice } from '#shared/types';

const { t, locale } = useI18n();
const applying = ref(false);
defineExpose({ applying });

const props = defineProps<{
  payerType: PayerType;
  initialCode?: string;
  initialNotices?: PromocodeNotice[];
  fieldErrors?: Record<string, string>;
  deliveryPromocodeIneffective?: boolean;
}>();

const emit = defineEmits<{
  applied: [basket: Basket];
}>();

const code = ref(props.initialCode ?? '');
const active = ref(!!props.initialCode);
const notices = ref<PromocodeNotice[]>(props.initialNotices ?? []);
const hasBlockingNotice = computed(() => notices.value.some(n => n.type === 'sum_from'));

const failed = (error: unknown): PromocodeNotice => {
  const data = (error as FetchError<ApiErrorResponse>).data;
  return { type: data?.code ?? 'error', severity: 'error', message: data?.message ?? t('failed') };
};

let payerTypeChangedWhileApplying = false;

const apply = async () => {
  if (applying.value) {
    payerTypeChangedWhileApplying = true;
    return;
  }
  applying.value = true;
  try {
    const basket = await setPromocode(locale.value, { code: code.value.trim(), payer_type: props.payerType });
    active.value = !!basket.promocode;
    notices.value = basket.promocode?.notices ?? [];
    emit('applied', basket);
  } catch (error) {
    active.value = false;
    notices.value = [failed(error)];
    if ((error as FetchError).statusCode === 422) {
      fetchBasket(locale.value).then((basket) => emit('applied', basket), () => {});
    }
  } finally {
    applying.value = false;
    if (payerTypeChangedWhileApplying) {
      payerTypeChangedWhileApplying = false;
      if (code.value.trim()) apply();
    }
  }
};

const clear = async () => {
  if (applying.value) return;
  applying.value = true;
  try {
    const basket = await removePromocode(locale.value);
    code.value = '';
    active.value = false;
    notices.value = [];
    emit('applied', basket);
  } catch (error) {
    notices.value = [failed(error)];
  } finally {
    applying.value = false;
  }
};

watch(() => props.payerType, () => {
  if (code.value.trim()) apply();
});
</script>

<template>
  <div class="promocode">
    <Input v-model="code" id="promocode" :label="t('label')" autocomplete="off" :disabled="active" :errorMessage="fieldErrors?.promocode" @keydown.enter.prevent="apply">
      <template #action>
        <Button
          v-if="active"
          type="button"
          :label="t('clear')"
          variant="secondary"
          :outlined="false"
          :isLoading="applying"
          :disabled="applying"
          @click="clear"
        />
        <Button
          v-else
          type="button"
          :label="t('apply')"
          variant="secondary"
          :outlined="false"
          :isLoading="applying"
          :disabled="applying || !code.trim()"
          @click="apply"
        />
      </template>
    </Input>
    <div v-if="active || notices.length" class="promocode-alerts">
      <Alert v-if="active && !hasBlockingNotice && !deliveryPromocodeIneffective" variant="success">{{ t('applied') }}</Alert>
      <Alert v-if="active && deliveryPromocodeIneffective" variant="warning">{{ t('deliveryNotApplicable') }}</Alert>
      <Alert v-for="notice in notices" :key="notice.type" :variant="notice.severity">{{ notice.message }}</Alert>
    </div>
  </div>
</template>

<style scoped>
.promocode {
  margin-bottom: 24px;
}

.promocode-alerts {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>

<i18n>
{
  "ru": {
    "label": "Промокод",
    "apply": "Применить",
    "clear": "Очистить",
    "applied": "Промокод применён",
    "deliveryNotApplicable": "Промокод недоступен для выбранного способа доставки",
    "failed": "Не удалось применить промокод. Попробуйте позже"
  },
  "en": {
    "label": "Promo code",
    "apply": "Apply",
    "clear": "Clear",
    "applied": "Promo code applied",
    "deliveryNotApplicable": "The promo code isn't available for the selected delivery method",
    "failed": "The promo code could not be applied. Try again later"
  }
}
</i18n>
