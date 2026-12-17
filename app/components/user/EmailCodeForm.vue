<script lang="ts" setup>
import type { FetchError } from 'ofetch';
import Alert from '~/components/Alert.vue';
import Button from '~/components/Button.vue';
import CodeInput from '~/components/CodeInput.vue';
import ReCaptcha from '~/components/ReCaptcha.vue';
import type { ApiErrorResponse, CodeSent } from '#shared/types';

const props = defineProps<{
  send: (email: string, captcha: string) => Promise<CodeSent>;
  verify: (email: string, code: string) => Promise<void>;
  hint?: string;
  sendLabel: string;
  verifyLabel: string;
  cancelLabel?: string;
  initialEmail?: string;
  initialCode?: string;
  inputSize?: 'small' | 'default';
}>();

const emit = defineEmits<{ cancel: [] }>();

const { t } = useI18n();
const { recaptchaSiteKey } = useRuntimeConfig().public;

const step = ref<'email' | 'code'>('email');
const email = ref(props.initialEmail ?? '');
const code = ref('');
const reCaptchaToken = ref('');
const reCaptcha = ref<InstanceType<typeof ReCaptcha> | null>(null);
const errors = ref<Partial<Record<'email' | 'code' | 'captcha', string>>>({});
const notice = ref<'codeSent' | 'codeSentBefore' | null>(null);
const failure = ref('');
const sending = ref(false);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const emailValid = computed(() => EMAIL.test(email.value.trim()));
const emailTouched = ref(false);
const emailError = computed(() => errors.value.email
  || (emailTouched.value && email.value.trim() && !emailValid.value ? t('emailInvalid') : undefined));
const codeValid = computed(() => /^\d{6}$/.test(code.value.trim()));

watch(email, () => { errors.value = { ...errors.value, email: undefined }; });
watch(code, () => { errors.value = { ...errors.value, code: undefined }; });

const resendIn = ref(0);
let countdown: ReturnType<typeof setInterval> | undefined;
const startCountdown = (seconds: number) => {
  resendIn.value = seconds;
  clearInterval(countdown);
  countdown = setInterval(() => {
    resendIn.value = Math.max(0, resendIn.value - 1);
    if (!resendIn.value) clearInterval(countdown);
  }, 1000);
};
onBeforeUnmount(() => clearInterval(countdown));

const showCodeStep = (seconds: number, message: 'codeSent' | 'codeSentBefore') => {
  step.value = 'code';
  code.value = '';
  notice.value = message;
  startCountdown(seconds);
};

const RESEND_PAUSE = 60;

const handleError = (error: unknown) => {
  const fetchError = error as FetchError<ApiErrorResponse>;
  const data = fetchError.data;
  const fields = Object.fromEntries(Object.entries(data?.errors ?? {}).map(([field, messages]) => [field, messages[0]]));
  if (Object.keys(fields).length) {
    errors.value = fields;
  } else {
    failure.value = data?.message || t('failed');
    if (!data) console.error('[email code]', fetchError.message);
  }
};

const retryAfter = (error: unknown) => {
  const fetchError = error as FetchError;
  return fetchError.statusCode === 429 ? Number(fetchError.response?.headers.get('retry-after')) || 0 : 0;
};

const sendCode = async () => {
  emailTouched.value = true;
  if (sending.value || !emailValid.value) return;
  errors.value = {};
  failure.value = '';
  sending.value = true;
  try {
    const result = await props.send(email.value.trim(), reCaptchaToken.value);
    email.value = result.email;
    showCodeStep(result.resend_after, 'codeSent');
  } catch (error) {
    const wait = retryAfter(error);
    if (wait && wait <= RESEND_PAUSE) {
      // a code went to this email a moment ago and is still good: ask for it
      showCodeStep(wait, 'codeSentBefore');
    } else {
      handleError(error);
    }
  } finally {
    sending.value = false;
    reCaptcha.value?.reset();
  }
};

const checkCode = async () => {
  if (sending.value || !codeValid.value) return;
  errors.value = {};
  failure.value = '';
  sending.value = true;
  try {
    await props.verify(email.value.trim(), code.value.trim());
  } catch (error) {
    handleError(error);
  } finally {
    sending.value = false;
  }
};

const changeEmail = () => {
  step.value = 'email';
  errors.value = {};
  notice.value = null;
};

const focusStep = async () => {
  await nextTick();
  document.getElementById(step.value === 'email' ? 'emailCode-email' : 'emailCode-code')?.focus();
};
watch(step, focusStep);

onMounted(() => {
  // the link of the letter carries the code: the click on it is the confirmation
  if (email.value && props.initialCode) {
    step.value = 'code';
    code.value = props.initialCode;
    checkCode();
    return;
  }
  focusStep();
});
</script>

<template>
  <form v-if="step === 'email'" class="emailCode" novalidate @submit.prevent="sendCode">
    <div class="emailCode-fields">
      <p v-if="hint" class="emailCode-hint">{{ hint }}</p>
      <Input
        id="emailCode-email"
        v-model="email"
        type="email"
        inputmode="email"
        autocomplete="email"
        :label="t('email')"
        :size="inputSize"
        required
        autofocus
        :errorMessage="emailError"
        @focusout="emailTouched = true"
      />
      <ReCaptcha
        v-if="recaptchaSiteKey"
        ref="reCaptcha"
        v-model="reCaptchaToken"
        :siteKey="recaptchaSiteKey"
        :errorMessage="errors.captcha"
      />
      <Alert v-if="failure" variant="error">{{ failure }}</Alert>
    </div>
    <div class="emailCode-actions">
      <Button v-if="cancelLabel" :label="cancelLabel" variant="secondary" :outlined="true" @click="emit('cancel')" />
      <Button
        type="submit"
        :label="sendLabel"
        variant="primary"
        :outlined="false"
        :isLoading="sending"
        :disabled="sending || !emailValid || (!!recaptchaSiteKey && !reCaptchaToken)"
      />
    </div>
  </form>

  <form v-else class="emailCode" novalidate @submit.prevent="checkCode">
    <div class="emailCode-fields">
      <div class="emailCode-sent">
        <p class="emailCode-hint">{{ t(notice ?? 'codeSent') }}</p>
        <p class="emailCode-target">
          <strong class="emailCode-email" :title="email.trim()">{{ email.trim() }}</strong>
          <button type="button" class="emailCode-change" @click="changeEmail">{{ t('changeEmail') }}</button>
        </p>
      </div>
      <CodeInput
        id="emailCode-code"
        v-model="code"
        :label="t('code')"
        :errorMessage="errors.code || errors.email"
      />
      <Alert v-if="failure" variant="error">{{ failure }}</Alert>
      <p class="emailCode-links">
        <span v-if="resendIn">{{ t('resendIn', { n: resendIn }, resendIn) }}</span>
        <button v-else type="button" class="emailCode-link" @click="changeEmail">{{ t('resend') }}</button>
      </p>
    </div>
    <div class="emailCode-actions">
      <Button v-if="cancelLabel" :label="cancelLabel" variant="secondary" :outlined="true" @click="emit('cancel')" />
      <Button
        type="submit"
        :label="verifyLabel"
        variant="primary"
        :outlined="false"
        :isLoading="sending"
        :disabled="sending || !codeValid"
      />
    </div>
  </form>
</template>

<style scoped>
.emailCode,
.emailCode-fields {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
}

.emailCode-fields {
  align-self: stretch;
}

.emailCode-fields > .wb-alert {
  align-self: stretch;
}

.emailCode-fields > :deep(.input-wrapper) {
  width: 100%;
  max-width: 420px;
}

.emailCode-hint {
  margin: 0;
  color: var(--text-secondary-color);
}

.emailCode-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.emailCode-sent {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-self: stretch;
  min-width: 0;
}

.emailCode-target {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin: 0;
  min-width: 0;
}

.emailCode-email {
  overflow: hidden;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--heading-color);
}

.emailCode-change {
  flex-shrink: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 14px;
  color: var(--link-color);
  cursor: pointer;
}

.emailCode-change:hover {
  text-decoration: underline;
}

.emailCode-links {
  margin: 0;
  font-size: 14px;
  color: var(--text-secondary-color);
}

.emailCode-link {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: var(--link-color);
  cursor: pointer;
}

.emailCode-link:hover {
  text-decoration: underline;
}
</style>

<i18n>
{
  "ru": {
    "email": "Email",
    "emailInvalid": "Проверьте адрес: например, name{'@'}example.com",
    "codeSent": "Код отправлен на",
    "codeSentBefore": "Код уже отправлен на",
    "code": "Код из письма",
    "resendIn": "Повторная отправка через {n} секунду | Повторная отправка через {n} секунды | Повторная отправка через {n} секунд",
    "resend": "Отправить код ещё раз",
    "changeEmail": "Изменить",
    "failed": "Не получилось. Попробуйте ещё раз немного позже."
  },
  "en": {
    "email": "Email",
    "emailInvalid": "Check the address, for example name{'@'}example.com",
    "codeSent": "The code has been sent to",
    "codeSentBefore": "A code has already been sent to",
    "code": "Code from the email",
    "resendIn": "Resend in {n} second | Resend in {n} seconds",
    "resend": "Send the code again",
    "changeEmail": "Change",
    "failed": "Something went wrong. Please try again a little later."
  }
}
</i18n>
