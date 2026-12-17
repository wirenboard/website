<script lang="ts">
interface Grecaptcha {
  render: (element: HTMLElement, params: Record<string, unknown>) => number;
  reset: (widgetId: number) => void;
}

const ONLOAD = '__wbRecaptchaLoaded';
let loading: Promise<Grecaptcha> | undefined;

const loadRecaptcha = (language: string) => {
  loading ??= new Promise<Grecaptcha>((resolve, reject) => {
    const win = window as unknown as Record<string, unknown>;
    win[ONLOAD] = () => resolve(win.grecaptcha as Grecaptcha);
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?onload=${ONLOAD}&render=explicit&hl=${language}`;
    script.async = true;
    script.onerror = () => {
      loading = undefined;
      reject(new Error('reCAPTCHA script not loaded'));
    };
    document.head.append(script);
  });
  return loading;
};
</script>

<script setup lang="ts">
const props = defineProps<{ siteKey: string; errorMessage?: string }>();
const token = defineModel<string>({ default: '' });

const { t, locale } = useI18n();
const element = ref<HTMLElement | null>(null);
const failed = ref(false);
let grecaptcha: Grecaptcha | undefined;
let widgetId: number | undefined;

onMounted(async () => {
  try {
    grecaptcha = await loadRecaptcha(locale.value);
  } catch {
    failed.value = true;
    return;
  }
  if (!element.value) return;
  widgetId = grecaptcha.render(element.value, {
    sitekey: props.siteKey,
    callback: (value: string) => { token.value = value; },
    'expired-callback': () => { token.value = ''; },
    'error-callback': () => { token.value = ''; },
  });
});

const reset = () => {
  token.value = '';
  if (grecaptcha && widgetId !== undefined) grecaptcha.reset(widgetId);
};

defineExpose({ reset });
</script>

<template>
  <div class="reCaptcha">
    <div ref="element" />
    <p v-if="failed" class="reCaptcha-error">{{ t('notLoaded') }}</p>
    <p v-else-if="errorMessage" class="reCaptcha-error">{{ errorMessage }}</p>
  </div>
</template>

<style scoped>
.reCaptcha {
  min-height: 78px;
}

.reCaptcha-error {
  margin: 4px 0 0;
  font-size: 14px;
  color: var(--danger-color);
}
</style>

<i18n>
{
  "ru": {
    "notLoaded": "Не удалось загрузить проверку reCAPTCHA. Обновите страницу или проверьте, не блокирует ли её браузер."
  },
  "en": {
    "notLoaded": "The reCAPTCHA check did not load. Reload the page or check that the browser does not block it."
  }
}
</i18n>
