<script lang="ts" setup>
import type { FetchError } from 'ofetch';
import Alert from '~/components/Alert.vue';
import Badge from '~/components/Badge.vue';
import Button from '~/components/Button.vue';
import Loader from '~/components/Loader.vue';
import { fetchOrderPayment, orderQrUrl, payOrder } from '~/api/order';
import type { ApiErrorResponse, CatalogMoney } from '#shared/types';

const POLL_INTERVAL = 3000;
const POLL_TRIES = 20;

const PAYEE = {
  name: 'ООО "ОБОРУДОВАНИЕ ДЛЯ АВТОМАТИЗАЦИИ"',
  legalAddress: '141701, Московская область, г Долгопрудный, Лихачевский проезд, д. 4 стр. 1, помещ. 1-4',
  postalAddress: '141701, Московская область, г. Долгопрудный, а/я 482',
  inn: '5047269609',
  kpp: '504701001',
  ogrn: '1225000127351',
  account: '40702810438000001254',
  bank: 'ПАО СБЕРБАНК',
  corrAccount: '30101810400000000225',
  bik: '044525225',
};

const { t, locale } = useI18n();
const route = useRoute();
const localePath = useLocalePath();

const queryValue = (name: string) => {
  const value = route.query[name];
  return typeof value === 'string' ? value : '';
};
const hash = queryValue('hash');
const paymentId = queryValue('payment_id');
const returnedPaid = queryValue('result') === 'success';
const returnedFailed = queryValue('result') === 'fail';
const gatewayFailed = queryValue('gateway') === 'failed';
const backFromGateway = Boolean(paymentId || queryValue('result') || gatewayFailed);

usePageSeo({ title: t('pageTitle'), noindex: true });

if (!hash) throw createError({ statusCode: 404, statusMessage: 'Not Found', fatal: true });

const { data: payment, error } = await useAsyncData(
  `${locale.value}:order-payment:${hash}:${paymentId}`,
  () => fetchOrderPayment(locale.value, hash, paymentId),
);

const notFound = computed(() => (error.value as FetchError | undefined)?.statusCode === 404);
const isPaid = computed(() => payment.value?.pay_status === 'paid');
const isCancelled = computed(() => payment.value?.status === 'cancelled');
const isOpen = computed(() => !!payment.value && !isPaid.value && !isCancelled.value);
const method = computed(() => payment.value?.payment_type);

const money = (value: CatalogMoney) => {
  const { value: amount, currency } = localPrice(value, locale.value);
  return formatPrice(amount, currency);
};

const orderPage = computed(() => localePath(`/user/orders/${hash}`));

const payPending = ref(false);
const payError = ref<string | null>(gatewayFailed ? t('gatewayError') : null);
const payByCard = async () => {
  if (payPending.value) return;
  payPending.value = true;
  payError.value = null;
  try {
    const { url } = await payOrder(locale.value, hash);
    window.location.assign(url);
  } catch (e) {
    payError.value = (e as FetchError<ApiErrorResponse>).data?.message ?? t('gatewayError');
    payPending.value = false;
  }
};

const redirecting = computed(() =>
  method.value === 'card' && isOpen.value && !!payment.value?.can_pay_by_card && !backFromGateway && !payError.value);

// the gateway sends the buyer back before it tells the shop about the payment
const waiting = ref(false);
let pollTimer: ReturnType<typeof setTimeout> | null = null;
const poll = (triesLeft: number) => {
  if (!triesLeft) {
    waiting.value = false;
    return;
  }
  pollTimer = setTimeout(async () => {
    try {
      payment.value = await fetchOrderPayment(locale.value, hash);
    } catch { /* the next try may get through */ }
    if (isPaid.value) waiting.value = false;
    else poll(triesLeft - 1);
  }, POLL_INTERVAL);
};

onMounted(() => {
  if (redirecting.value) {
    payByCard();
  } else if (returnedPaid && isOpen.value) {
    waiting.value = true;
    poll(POLL_TRIES);
  }
});
onBeforeUnmount(() => {
  if (pollTimer) clearTimeout(pollTimer);
});

const failureMessage = computed(() => {
  if (!isOpen.value || waiting.value) return null;
  if (payment.value?.failure) return payment.value.failure.message || t('paymentFailed');
  return returnedFailed ? t('paymentFailed') : null;
});
const paidNotYet = computed(() => returnedPaid && isOpen.value && !waiting.value);


const statusBadge = computed(() => {
  if (isCancelled.value) return { variant: 'neutral' as const, label: t('badge.cancelled') };
  if (isPaid.value) return { variant: 'success' as const, label: t('badge.paid') };
  if (payment.value?.pay_status === 'partial') return { variant: 'warning' as const, label: t('badge.partial') };
  return { variant: 'warning' as const, label: t('badge.waiting') };
});

const qrPayee = computed(() => payment.value?.qr?.payload.match(/\|PayeeINN=(\d+)/)?.[1]);
const payeeFields = computed(() => {
  if (!payment.value || locale.value !== 'ru') return [];
  if (qrPayee.value && qrPayee.value !== PAYEE.inn) return [];
  return [
    { key: 'name', value: PAYEE.name, wide: true },
    { key: 'inn', value: PAYEE.inn },
    { key: 'kpp', value: PAYEE.kpp },
    { key: 'account', value: PAYEE.account, wide: true },
    { key: 'bank', value: PAYEE.bank },
    { key: 'bik', value: PAYEE.bik },
    { key: 'corrAccount', value: PAYEE.corrAccount, wide: true },
    { key: 'ogrn', value: PAYEE.ogrn },
    { key: 'postalAddress', value: PAYEE.postalAddress },
    { key: 'legalAddress', value: PAYEE.legalAddress, wide: true },
  ];
});
const purpose = computed(() =>
  payment.value ? t('payee.purposeText', { id: payment.value.id, sum: money(payment.value.remain) }) : '');

const copied = ref<string | null>(null);
let copiedTimer: ReturnType<typeof setTimeout> | undefined;
const copy = async (key: string, value: string) => {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    return;
  }
  copied.value = key;
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => (copied.value = null), 1500);
};
onScopeDispose(() => clearTimeout(copiedTimer));
</script>

<template>
  <PageHeading :title="payment ? t('title', { id: payment.id }) : t('pageTitle')" />
  <Alert v-if="error" variant="error">{{ notFound ? t('notFound') : t('loadError') }}</Alert>

  <div v-else-if="payment" class="orderPay">
    <div class="orderPay-main">
      <section
        class="orderPay-card orderPay-hero"
        :class="{ 'orderPay-hero--done': isPaid, 'orderPay-hero--muted': isCancelled }"
      >
        <span class="orderPay-heroIcon" aria-hidden="true">
          <svg v-if="isCancelled" viewBox="0 0 24 24" fill="none">
            <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none">
            <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
        <div class="orderPay-heroText">
          <h2 class="orderPay-heroTitle">
            {{ isCancelled ? t('cancelledTitle') : isPaid ? t('paidTitle') : t('thanks') }}
          </h2>
          <p class="orderPay-heroLead">
            {{ isCancelled ? t('cancelled') : isPaid ? t('paid') : t(`lead.${method}`) }}
          </p>
        </div>
      </section>

      <template v-if="isOpen">
        <Alert v-if="waiting" variant="info">{{ t('waiting') }}</Alert>
        <Alert v-else-if="paidNotYet" variant="warning">{{ t('paidNotYet') }}</Alert>
        <Alert v-if="failureMessage" variant="error">{{ t('failure', { reason: failureMessage }) }}</Alert>

        <section v-if="method === 'card'" class="orderPay-card">
          <header class="orderPay-cardHead">
            <span class="orderPay-cardIcon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <rect x="3" y="5.5" width="18" height="13" rx="2.5" stroke="currentColor" stroke-width="1.6" />
                <path d="M3 10h18M7 14.5h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
              </svg>
            </span>
            <h3 class="orderPay-cardTitle">{{ t('cardTitle') }}</h3>
          </header>

          <div v-if="redirecting" class="orderPay-redirect">
            <Loader />
            <p class="orderPay-text">{{ t('redirecting') }}</p>
          </div>
          <div v-else-if="payment.can_pay_by_card" class="orderPay-cardBody">
            <Alert v-if="payError" variant="error">{{ payError }}</Alert>
            <template v-if="!waiting">
              <p class="orderPay-text">{{ t('cardText') }}</p>
              <Button
                size="large"
                variant="primary"
                :outlined="false"
                :label="failureMessage || payError ? t('payAgain') : t('payByCard', { sum: money(payment.remain) })"
                :isLoading="payPending"
                :disabled="payPending"
                class="orderPay-button"
                @click="payByCard"
              />
            </template>
          </div>
          <Alert v-else variant="warning">{{ t('cardUnavailable') }}</Alert>
        </section>

        <section v-else-if="method === 'qr' && payment.qr" class="orderPay-card">
          <header class="orderPay-cardHead">
            <span class="orderPay-cardIcon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                />
                <rect x="8" y="8" width="8" height="8" rx="1" stroke="currentColor" stroke-width="1.6" />
              </svg>
            </span>
            <h3 class="orderPay-cardTitle">{{ t('qrTitle') }}</h3>
          </header>

          <div class="orderPay-qrLayout">
            <div class="orderPay-qrFrame">
              <img class="orderPay-qr" :src="orderQrUrl(hash, 600)" :alt="t('qrAlt')">
            </div>
            <div class="orderPay-qrInfo">
              <ol class="orderPay-steps">
                <li>{{ t('qrStep1') }}</li>
                <li>{{ t('qrStep2') }}</li>
                <li>{{ t('qrStep3', { sum: money(payment.remain) }) }}</li>
              </ol>
              <p class="orderPay-hint">{{ t('qrTiming') }}</p>
              <p class="orderPay-hint orderPay-hint--warning">{{ t('qrCommission') }}</p>
            </div>
          </div>

          <p v-if="payment.can_pay_by_card" class="orderPay-switch">
            {{ t('qrChangedMind') }}
            <button type="button" class="orderPay-link" :disabled="payPending" @click="payByCard">
              {{ t('qrChangedMindLink') }}
            </button>
          </p>
          <Alert v-if="payError" variant="error" class="orderPay-switchError">{{ payError }}</Alert>
        </section>

        <section v-else-if="method === 'requisites' && payeeFields.length" class="orderPay-card">
          <header class="orderPay-cardHead">
            <span class="orderPay-cardIcon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M4 9.5L12 5l8 4.5M5.5 10v7M10 10v7M14 10v7M18.5 10v7M4 19.5h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
            <h3 class="orderPay-cardTitle">{{ t('requisitesTitle') }}</h3>
          </header>

          <div class="orderPay-purpose">
            <div class="orderPay-purposeText">
              <span class="orderPay-fieldLabel">{{ t('payee.purpose') }}</span>
              <span class="orderPay-purposeValue">{{ purpose }}</span>
            </div>
            <button type="button" class="orderPay-copy" :title="t('copy')" @click="copy('purpose', purpose)">
              <span v-if="copied === 'purpose'">{{ t('copied') }}</span>
              <svg v-else viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" stroke="currentColor" />
                <path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" stroke="currentColor" />
              </svg>
            </button>
          </div>

          <div class="orderPay-requisites">
            <dl class="orderPay-fields">
              <div
                v-for="field in payeeFields"
                :key="field.key"
                class="orderPay-field"
                :class="{ 'orderPay-field--wide': field.wide }"
              >
                <dt class="orderPay-fieldLabel">{{ t(`payee.${field.key}`) }}</dt>
                <dd class="orderPay-fieldValue">
                  <span>{{ field.value }}</span>
                  <button
                    type="button"
                    class="orderPay-copy"
                    :title="t('copy')"
                    :aria-label="t('copyField', { name: t(`payee.${field.key}`) })"
                    @click="copy(field.key, field.value)"
                  >
                    <span v-if="copied === field.key">{{ t('copied') }}</span>
                    <svg v-else viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" stroke="currentColor" />
                      <path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" stroke="currentColor" />
                    </svg>
                  </button>
                </dd>
              </div>
            </dl>

            <figure v-if="payment.qr" class="orderPay-sideQr">
              <div class="orderPay-qrFrame orderPay-qrFrame--small">
                <img class="orderPay-qr" :src="orderQrUrl(hash, 400)" :alt="t('qrAlt')">
              </div>
              <figcaption class="orderPay-hint">{{ t('requisitesQr') }}</figcaption>
            </figure>
          </div>
        </section>
      </template>
    </div>

    <aside class="orderPay-side">
      <div class="orderPay-card orderPay-summary">
        <div class="orderPay-summaryHead">
          <span class="orderPay-summaryTitle">{{ t('summaryTitle') }}</span>
          <Badge :variant="statusBadge.variant">{{ statusBadge.label }}</Badge>
        </div>
        <div class="orderPay-summaryRow">
          <span>{{ t('total') }}</span>
          <span>{{ money(payment.total) }}</span>
        </div>
        <div v-if="payment.paid.rub > 0" class="orderPay-summaryRow">
          <span>{{ t('paidSum') }}</span>
          <span>{{ money(payment.paid) }}</span>
        </div>
        <div v-if="isOpen" class="orderPay-summaryRow orderPay-summaryRow--remain">
          <span>{{ t('remain') }}</span>
          <span>{{ money(payment.remain) }}</span>
        </div>
        <NuxtLink :to="orderPage" class="orderPay-more">
          {{ t('orderPage') }}
          <span aria-hidden="true">→</span>
        </NuxtLink>
      </div>
    </aside>
  </div>
</template>

<style>
.orderPay {
  display: flex;
  align-items: flex-start;
  gap: 32px;
  color: var(--heading-color);
}

.orderPay-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.orderPay-card {
  box-sizing: border-box;
  padding: 28px 32px;
  border: 1px solid var(--card-border-color);
  border-radius: 12px;
  background: #fff;
  box-shadow: var(--card-shadow);
}

.orderPay-hero {
  display: flex;
  align-items: center;
  gap: 20px;
  background: linear-gradient(135deg, #f4fbec 0%, #fff 70%);
  border-color: #d7eec0;
}

.orderPay-hero--muted {
  background: var(--gray-color);
  border-color: var(--card-border-color);
}

.orderPay-heroIcon {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--primary-color);
  color: #fff;
  box-shadow: 0 6px 16px rgba(92, 179, 0, 0.28);
}

.orderPay-hero--muted .orderPay-heroIcon {
  background: #9ca3af;
  box-shadow: none;
}

.orderPay-heroIcon svg {
  width: 30px;
  height: 30px;
}

.orderPay-heroTitle {
  margin: 0 0 6px;
  font-size: 26px;
  font-weight: 500;
  line-height: 1.2;
}

.orderPay-heroLead {
  margin: 0;
  font-size: 17px;
  line-height: 1.5;
  color: var(--text-color);
}

.orderPay-cardHead {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
}

.orderPay-cardIcon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: #eff8e6;
  color: var(--primary-color-hover);
}

.orderPay-cardIcon svg {
  width: 22px;
  height: 22px;
}

.orderPay-cardTitle {
  margin: 0;
  font-size: 20px;
  font-weight: 500;
}

.orderPay-text {
  margin: 0;
  font-size: 16px;
  line-height: 1.6;
  color: var(--text-color);
}

.orderPay-cardBody {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
}

.orderPay-redirect {
  display: flex;
  align-items: center;
  gap: 16px;
}

.orderPay-qrLayout {
  display: flex;
  align-items: center;
  gap: 40px;
}

.orderPay-qrFrame {
  flex-shrink: 0;
  padding: 14px;
  border: 1px solid var(--card-border-color);
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
}

.orderPay-qr {
  display: block;
  width: 232px;
  height: 232px;
}

.orderPay-qrFrame--small {
  padding: 10px;
}

.orderPay-qrFrame--small .orderPay-qr {
  width: 148px;
  height: 148px;
}

.orderPay-qrInfo {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.orderPay-steps {
  counter-reset: step;
  margin: 0 0 6px;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.orderPay-steps li {
  counter-increment: step;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 16px;
  line-height: 1.4;
}

.orderPay-steps li::before {
  content: counter(step);
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #eff8e6;
  color: var(--primary-color-hover);
  font-size: 14px;
  font-weight: 500;
}

.orderPay-hint {
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
  color: var(--text-secondary-color);
}

.orderPay-hint--warning {
  align-self: flex-start;
  padding: 6px 10px;
  border-radius: 6px;
  background: #fff7e6;
  color: #92400e;
}

.orderPay-switch {
  margin: 24px 0 0;
  padding-top: 20px;
  border-top: 1px solid var(--card-border-color);
  font-size: 15px;
  line-height: 1.5;
  color: var(--text-color);
}

.orderPay-switchError {
  margin-top: 12px;
}

.orderPay-link {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: var(--link-color);
  cursor: pointer;
}

.orderPay-link:hover {
  text-decoration: underline;
}

.orderPay-purpose {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 24px;
  padding: 16px 20px;
  border-radius: 10px;
  background: var(--gray-color);
}

.orderPay-purposeText {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.orderPay-purposeValue {
  font-size: 16px;
  font-weight: 500;
  line-height: 1.4;
}

.orderPay-requisites {
  display: flex;
  align-items: flex-start;
  gap: 32px;
}

.orderPay-fields {
  flex: 1;
  min-width: 0;
  margin: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px 24px;
}

.orderPay-field--wide {
  grid-column: 1 / -1;
}

.orderPay-fieldLabel {
  display: block;
  margin-bottom: 4px;
  font-size: 13px;
  color: var(--text-secondary-color);
}

.orderPay-fieldValue {
  margin: 0;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 15px;
  line-height: 1.45;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.orderPay-copy {
  flex-shrink: 0;
  display: inline-grid;
  place-items: center;
  min-width: 24px;
  height: 24px;
  padding: 0 4px;
  border: 0;
  border-radius: 6px;
  background: none;
  font: inherit;
  font-size: 12px;
  color: var(--text-secondary-color);
  cursor: pointer;
  opacity: 0.55;
  transition: opacity 0.15s, background 0.15s, color 0.15s;
}

.orderPay-copy svg {
  width: 16px;
  height: 16px;
}

.orderPay-field:hover .orderPay-copy,
.orderPay-purpose .orderPay-copy,
.orderPay-copy:focus-visible {
  opacity: 1;
}

.orderPay-copy:hover {
  background: #eff8e6;
  color: var(--primary-color-hover);
}

.orderPay-sideQr {
  margin: 0;
  width: 170px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
}

.orderPay-side {
  width: 340px;
  flex-shrink: 0;
  align-self: stretch;
}

.orderPay-summary {
  position: sticky;
  top: calc(var(--app-bar-height) + 16px);
  padding: 24px;
}

.orderPay-summaryHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.orderPay-summaryTitle {
  font-size: 18px;
  font-weight: 500;
}

.orderPay-summaryRow {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 5px 0;
  font-size: 16px;
  color: var(--text-color);
}

.orderPay-summaryRow > span:last-child {
  white-space: nowrap;
  color: var(--heading-color);
}

.orderPay-summaryRow--remain {
  margin-top: 10px;
  padding-top: 16px;
  border-top: 1px solid var(--card-border-color);
  align-items: baseline;
  font-size: 17px;
  font-weight: 500;
  color: var(--heading-color);
}

.orderPay-summaryRow--remain > span:last-child {
  font-size: 26px;
  color: var(--primary-color);
}

.orderPay-more {
  display: inline-flex;
  gap: 6px;
  margin-top: 20px;
  color: var(--link-color);
  text-decoration: none;
}

.orderPay-more:hover {
  text-decoration: underline;
}

@media (max-width: 1024px) {
  .orderPay {
    flex-direction: column;
    align-items: stretch;
  }

  .orderPay-side {
    width: 100%;
  }

  .orderPay-summary {
    position: static;
  }
}

@media (max-width: 700px) {
  .orderPay-card {
    padding: 20px;
  }

  .orderPay-hero {
    align-items: flex-start;
  }

  .orderPay-heroIcon {
    width: 44px;
    height: 44px;
  }

  .orderPay-heroTitle {
    font-size: 22px;
  }

  .orderPay-qrLayout,
  .orderPay-requisites {
    flex-direction: column;
    align-items: stretch;
    gap: 24px;
  }

  .orderPay-qrFrame {
    align-self: center;
  }

  .orderPay-sideQr {
    width: auto;
  }

  .orderPay-fields {
    grid-template-columns: 1fr;
  }

  .orderPay-copy {
    opacity: 1;
  }

  .orderPay-button {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .orderPay-card,
  .orderPay-summary {
    padding: 16px;
    border-radius: 10px;
  }

  .orderPay-hero {
    gap: 14px;
  }

  .orderPay-heroIcon {
    width: 36px;
    height: 36px;
  }

  .orderPay-heroIcon svg {
    width: 22px;
    height: 22px;
  }

  .orderPay-heroTitle {
    font-size: 20px;
  }

  .orderPay-heroLead {
    font-size: 15px;
  }

  .orderPay-cardHead {
    margin-bottom: 16px;
  }

  .orderPay-cardIcon {
    width: 34px;
    height: 34px;
  }

  .orderPay-cardTitle {
    font-size: 18px;
  }

  .orderPay-purpose {
    padding: 12px 14px;
  }

  .orderPay-qr {
    width: 200px;
    height: 200px;
  }
}
</style>

<i18n>
{
  "ru": {
    "pageTitle": "Оплата заказа",
    "title": "Заказ №{id}",
    "notFound": "Заказ не найден. Проверьте ссылку из письма.",
    "loadError": "Не удалось загрузить заказ. Обновите страницу немного позже.",
    "thanks": "Спасибо за заказ!",
    "cancelledTitle": "Заказ отменён",
    "cancelled": "Если это ошибка, свяжитесь с нами: поможем оформить заказ заново.",
    "paidTitle": "Заказ оплачен",
    "paid": "Спасибо! Мы сообщим по почте, когда заказ будет готов к отгрузке.",
    "waiting": "Проверяем оплату. Банк сообщает о платеже с небольшой задержкой…",
    "paidNotYet": "Платёж пока не поступил. Если деньги списаны, он появится в течение нескольких минут: обновите страницу позже.",
    "failure": "Оплата не прошла: {reason}",
    "paymentFailed": "банк отклонил платёж",
    "gatewayError": "Не удалось перейти к оплате. Попробуйте ещё раз или свяжитесь с нами.",
    "lead": {
      "requisites": "Заказ оформлен и будет отправлен после оплаты. Счёт на оплату отправлен по электронной почте.",
      "card": "Заказ оформлен и будет отправлен после оплаты.",
      "qr": "Заказ оформлен и будет отправлен после оплаты."
    },
    "badge": {
      "waiting": "Ожидает оплаты",
      "partial": "Оплачен частично",
      "paid": "Оплачен",
      "cancelled": "Отменён"
    },
    "summaryTitle": "Оплата",
    "total": "Сумма заказа",
    "paidSum": "Оплачено",
    "remain": "К оплате",
    "cardTitle": "Оплата картой",
    "redirecting": "Переходим на страницу банка для оплаты…",
    "cardText": "Оплата на защищённой странице банка: картой Visa, Mastercard, МИР или через СБП.",
    "payByCard": "Оплатить {sum}",
    "payAgain": "Попробовать ещё раз",
    "cardUnavailable": "Оплатить этот заказ картой сейчас нельзя. Свяжитесь с нами, и мы поможем с оплатой.",
    "qrTitle": "Оплата по QR-коду",
    "qrAlt": "QR-код для оплаты заказа",
    "qrStep1": "Откройте приложение своего банка",
    "qrStep2": "Отсканируйте QR-код",
    "qrStep3": "Проверьте сумму {sum} и подтвердите платёж",
    "qrTiming": "Мы получим деньги в течение двух часов.",
    "qrCommission": "Проверьте комиссию банка перед оплатой",
    "qrChangedMind": "Передумали оплачивать по QR-коду?",
    "qrChangedMindLink": "Оплатите картой или через СБП",
    "requisitesTitle": "Реквизиты для оплаты",
    "requisitesQr": "Или отсканируйте код в приложении банка",
    "copy": "Скопировать",
    "copyField": "Скопировать: {name}",
    "copied": "Скопировано",
    "payee": {
      "name": "Получатель",
      "inn": "ИНН",
      "kpp": "КПП",
      "ogrn": "ОГРН",
      "legalAddress": "Юридический адрес",
      "postalAddress": "Почтовый адрес",
      "account": "Расчётный счёт",
      "bank": "Банк",
      "corrAccount": "Корреспондентский счёт",
      "bik": "БИК",
      "purpose": "Назначение платежа",
      "purposeText": "Оплата по счёту №{id} за товар. Сумма {sum} без НДС."
    },
    "orderPage": "Подробнее о заказе"
  },
  "en": {
    "pageTitle": "Order payment",
    "title": "Order #{id}",
    "notFound": "The order is not found. Check the link in the email.",
    "loadError": "The order could not be loaded. Reload the page a little later.",
    "thanks": "Thank you for your order!",
    "cancelledTitle": "The order is cancelled",
    "cancelled": "If this is a mistake, contact us and we will help you place the order again.",
    "paidTitle": "The order is paid",
    "paid": "Thank you! We will email you when the order is ready to ship.",
    "waiting": "Checking the payment. The bank reports it with a short delay…",
    "paidNotYet": "The payment has not arrived yet. If the money was charged, it will appear within a few minutes: reload the page later.",
    "failure": "The payment failed: {reason}",
    "paymentFailed": "the bank declined it",
    "gatewayError": "The payment could not be started. Try again or contact us.",
    "lead": {
      "requisites": "Your order has been accepted. The invoice has been sent by email.",
      "card": "Your order has been accepted and will be shipped once it is paid.",
      "qr": "Your order has been accepted and will be shipped once it is paid."
    },
    "badge": {
      "waiting": "Awaiting payment",
      "partial": "Partly paid",
      "paid": "Paid",
      "cancelled": "Cancelled"
    },
    "summaryTitle": "Payment",
    "total": "Order total",
    "paidSum": "Paid",
    "remain": "To pay",
    "cardTitle": "Card payment",
    "redirecting": "Taking you to the bank's payment page…",
    "cardText": "Pay on the bank's secure page by Visa, Mastercard or MIR card.",
    "payByCard": "Pay {sum}",
    "payAgain": "Try again",
    "cardUnavailable": "This order cannot be paid by card now. Contact us and we will help with the payment.",
    "qrTitle": "Payment by QR code",
    "qrAlt": "QR code to pay the order",
    "qrStep1": "Open your bank's app",
    "qrStep2": "Scan the QR code",
    "qrStep3": "Check the sum {sum} and confirm the payment",
    "qrTiming": "We will receive the money within two hours.",
    "qrCommission": "Check your bank's fee before paying",
    "qrChangedMind": "Changed your mind about the QR code?",
    "qrChangedMindLink": "Pay by card",
    "requisitesTitle": "Payment details",
    "requisitesQr": "Or scan the code in your bank's app",
    "copy": "Copy",
    "copyField": "Copy: {name}",
    "copied": "Copied",
    "payee": {
      "name": "Payee",
      "inn": "INN",
      "kpp": "KPP",
      "ogrn": "OGRN",
      "legalAddress": "Legal address",
      "postalAddress": "Postal address",
      "account": "Account",
      "bank": "Bank",
      "corrAccount": "Correspondent account",
      "bik": "BIK",
      "purpose": "Payment purpose",
      "purposeText": "Payment for invoice #{id}. Sum {sum}, VAT exempt."
    },
    "orderPage": "Order details"
  }
}
</i18n>
