<script lang="ts" setup>
import Alert from '~/components/Alert.vue';
import Button from '~/components/Button.vue';
import SectionCard from '~/components/SectionCard.vue';
import { DeliveryType, OrderErrorKind, type Basket, type CatalogMoney, type PromocodeNotice } from '#shared/types';
import { useCheckoutPrefill } from '~/api/order';

const { t, locale } = useI18n();
const { resolve } = useSiteLink();
const termsAccepted = ref(false);

usePageSeo({ title: t('title'), noindex: true });

const { data: prefill, error: prefillError } = await useCheckoutPrefill();
if (prefillError.value || !prefill.value) {
  throw createError({ statusCode: prefillError.value?.statusCode ?? 502, statusMessage: 'Checkout unavailable', fatal: true });
}
const start = prefill.value;

const payerType = ref(start.payer_type);
const { fio, phone, additional, email } = start.payer;
const individual = ref({ fio, phone, additional, email, comment: '' });
const entity = ref({
  fio, phone, additional, email, comment: '',
  inn: start.payer.inn, kpp: start.payer.kpp, orgName: start.payer.org_name, address: start.payer.address,
});
const country = ref(Number(start.delivery.country));

const { paymentsInfo, paymentType } = await useOrderPayment(payerType, country, start.payments);

const {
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
} = await useOrderDelivery({ type: start.delivery_type, data: start.delivery }, country);

const { basket: sharedBasket } = useBasket();
const basket = ref<Basket>(start.basket);
sharedBasket.value = start.basket;

const initialNotices: PromocodeNotice[] = start.promocode_rejected
  ? [{ type: 'promocode_payer_type', severity: 'error', message: start.promocode_rejected }]
  : start.basket.promocode?.notices ?? [];

const amount = (money: CatalogMoney) => (basket.value.currency === 'EUR' ? money.usd : money.rub);

const onPromocodeApplied = (fresh: Basket) => {
  basket.value = fresh;
  sharedBasket.value = fresh;
  refreshDelivery();
};

const totalSum = computed(() => selectedDeliveryItem.value?.total ?? amount(basket.value.total) + deliveryPrice.value);

const promocodeRef = ref<{ applying: boolean } | null>(null);
const promocodeApplying = computed(() => promocodeRef.value?.applying ?? false);

const formRef = ref<HTMLFormElement | null>(null);
const submitBlocked = computed(() => fulfillmentDeliveryError.value || promocodeApplying.value);

const { submitPending, orderError, orderErrorKind, orderErrorMessage, fieldErrors, makeOrder } = useOrderSubmit({
  formRef,
  payerType,
  individual,
  entity,
  paymentType,
  deliveryType,
  deliveryData,
  country,
  blocked: submitBlocked,
});
</script>

<template>
  <PageHeading :title="t('title')" />
  <p v-if="!basket.items.length" class="order-empty">{{ t('emptyCart') }}</p>
  <form v-else ref="formRef" class="order" @submit.prevent="makeOrder">
    <div class="order-layout">
      <div class="order-mainColumn">
        <SectionCard>
          <OrderCustomer
            v-model:payerType="payerType"
            v-model:individual="individual"
            v-model:entity="entity"
            v-model:country="country"
            :countries="start.countries"
            :cdekCountries="start.cdek_countries"
            :recentOrgs="start.recent_orgs"
            :fieldErrors="fieldErrors"
          />
        </SectionCard>

        <SectionCard>
          <OrderFulfillment
            v-model:deliveryType="deliveryType"
            v-model:deliveryData="deliveryData"
            v-model:country="country"
            :deliveryInfo="deliveryInfo"
            :deliveryErrorKind="deliveryErrorKind"
            :weight="basket.weight"
            :recentAddresses="start.recent_addresses"
            :fieldErrors="fieldErrors"
          />
        </SectionCard>

        <SectionCard>
          <OrderPayment
            v-model:paymentType="paymentType"
            :paymentsInfo="paymentsInfo"
            :country="country"
          />
        </SectionCard>
      </div>

      <div class="order-checkoutColumn">
        <div class="order-checkoutCard">
          <Alert v-if="orderError && orderErrorMessage" variant="error" class="order-error">{{ orderErrorMessage }}</Alert>
          <Alert v-else-if="orderError && !Object.keys(fieldErrors).length" variant="error" class="order-error">
            <i18n-t :keypath="orderErrorKind === OrderErrorKind.Payment ? 'paymentError' : 'error'">
              <template #office>
                <a :href="`https://wirenboard.com/${locale}/pages/contacts/`" target="_blank">{{ t('office') }}</a>
              </template>
            </i18n-t>
          </Alert>

          <OrderSummary
            :currency="basket.currency"
            :itemsSum="amount(basket.items_sum)"
            :promocodeDiscount="amount(basket.promocode_discount)"
            :bulkDiscount="amount(basket.bulk_discount)"
            :partnerDiscount="amount(basket.partner_discount)"
            :showDelivery="selectedDeliveryItem?.type !== DeliveryType.Pickup"
            :deliveryPending="deliveryInfoPending"
            :deliveryPricePending="deliveryPricePending"
            :deliveryPrice="deliveryPrice"
            :totalSum="totalSum"
          />

          <OrderPromocode
            ref="promocodeRef"
            :payerType="payerType"
            :initialCode="start.basket.promocode?.code"
            :initialNotices="initialNotices"
            :fieldErrors="fieldErrors"
            :deliveryPromocodeIneffective="deliveryPromocodeIneffective"
            @applied="onPromocodeApplied"
          />

          <label class="order-terms">
            <input v-model="termsAccepted" type="checkbox" required>
            <span>
              <i18n-t keypath="accept">
                <template #terms>
                  <a :href="resolve('/legal-purchase-terms')" target="_blank" rel="noopener">{{ t('terms') }}</a>
                </template>
              </i18n-t>
            </span>
          </label>

          <div class="order-finalize">
            <Button
              type="submit"
              size="large"
              class="order-finalizeBtn"
              :disabled="deliveryInfoPending || submitPending || fulfillmentDeliveryError || promocodeApplying"
              :isLoading="submitPending"
              :label="t('checkout')"
              :variant="'primary'"
              :outlined="false"
            />
          </div>
        </div>
      </div>
    </div>
  </form>
</template>

<style>
.order {
  color: #000;
}

.order-layout {
  display: flex;
  align-items: flex-start;
  gap: 32px;
}

.order-mainColumn {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

#wrapper {
  overflow: visible;
}

.order-checkoutColumn {
  position: relative;
  width: 360px;
  flex-shrink: 0;
  align-self: stretch;
}

.order-checkoutCard {
  box-sizing: border-box;
  padding: 24px;
  border: 1px solid var(--card-border-color);
  border-radius: 8px;
  background: #fff;
  box-shadow: var(--card-shadow);
  width: 100%;
  z-index: 10;
  margin-top: 14px;
  position: sticky;
  top: calc(var(--app-bar-height) + 16px);
}

.order-checkoutCard .order-error {
  margin-bottom: 24px;
}

.order-terms {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  font-size: 15px;
  cursor: pointer;
}

.order-terms input {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--primary-color);
  cursor: pointer;
}

.order-terms a {
  color: var(--link-color);
  text-decoration: none;
}

.order-terms a:hover {
  text-decoration: underline;
}

.order-finalize {
  display: flex;
  align-items: center;
}

.order-finalizeBtn {
  width: 100%;
}

.order-empty {
  font-size: 23px;
  font-weight: 500;
}

@media (max-width: 768px) {
  .order-checkoutCard {
    padding: 16px 20px;
  }
}

@media (max-width: 1024px) {
  .order-layout {
    flex-direction: column;
  }

  .order-checkoutColumn {
    width: 100%;
    align-self: auto;
  }

  .order-checkoutCard {
    position: static;
  }
}
</style>

<i18n>
{
  "ru": {
    "title": "Оформление заказа",
    "emptyCart": "Ваша корзина пуста",
    "checkout": "Оформить заказ",
    "error": "При создании заказа возникла ошибка. Попробуйте позднее или свяжитесь с {office}.",
    "paymentError": "Выбранный способ оплаты сейчас недоступен. Выберите другой способ оплаты, повторите попытку позже или свяжитесь с нашим {office}.",
    "office": "офисом",
    "accept": "Я принимаю {terms}",
    "terms": "условия покупки"
  },
  "en": {
    "title": "Order",
    "emptyCart": "Your cart is empty",
    "checkout": "Checkout",
    "error": "An error occurred while creating the order. Please try again later or contact our {office}.",
    "paymentError": "The selected payment method is currently unavailable. Please choose another payment method, try again later, or contact our {office}.",
    "office": "office",
    "accept": "I accept the {terms}",
    "terms": "purchase terms"
  }
}
</i18n>
