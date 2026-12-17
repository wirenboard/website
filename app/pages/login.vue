<script lang="ts" setup>
import LogoIcon from '~/assets/icons/logo.svg';
import EmailCodeForm from '~/components/user/EmailCodeForm.vue';
import { requestLoginCode, verifyLoginCode } from '~/api/user';

const { t, locale } = useI18n();
const localePath = useLocalePath();
const route = useRoute();
const user = useUser();
const { resolve } = useSiteLink();

definePageMeta({ layout: false });

usePageSeo({ title: t('title'), noindex: true });

const queryString = (value: unknown) => (typeof value === 'string' ? value : '');
const linkEmail = queryString(route.query.email);
const linkCode = queryString(route.query.code);

// the code of a letter's link must not stay in the address: history, a shared link, the counters
onMounted(() => {
  if (linkCode) navigateTo({ query: { ...route.query, email: undefined, code: undefined } }, { replace: true });
});

const returnTo = computed(() => {
  const target = queryString(route.query.return);
  return /^\/(?![/\\])/.test(target) ? target : localePath('/user/orders');
});

if (user.value) await navigateTo(returnTo.value, { replace: true });

const send = (email: string, captcha: string) => requestLoginCode(locale.value, { email, captcha });

const verify = async (email: string, code: string) => {
  const { id, email: userEmail } = await verifyLoginCode(locale.value, { email, code });
  user.value = { id, email: userEmail };
  await navigateTo(returnTo.value, { replace: true });
};
</script>

<template>
  <div class="login">
    <header class="login-top">
      <NuxtLink :to="resolve('/')" class="login-logo" aria-label="Wiren Board">
        <LogoIcon aria-hidden="true" />
      </NuxtLink>
      <SiteLanguageSwitch />
    </header>

    <main class="login-main">
      <section class="login-card" aria-labelledby="login-title">
        <h1 id="login-title" class="login-title">{{ t('title') }}</h1>
        <EmailCodeForm
          :send="send"
          :verify="verify"
          :hint="t('emailHint')"
          :sendLabel="t('sendCode')"
          :verifyLabel="t('logIn')"
          :initialEmail="linkEmail"
          :initialCode="linkCode"
          inputSize="small"
        />
      </section>
      <p class="login-note">{{ t('newAccount') }}</p>
      <NuxtLink :to="resolve('/')" class="login-home">{{ t('home') }}</NuxtLink>
    </main>
  </div>
</template>

<style scoped>
.login {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background:
    radial-gradient(900px 420px at 50% -160px, rgba(92, 179, 0, 0.12), transparent 70%),
    var(--gray-color);
}

.login-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 1208px;
  margin: 0 auto;
  padding: 28px 20px;
}

.login-logo {
  display: flex;
  color: var(--primary-color);
}

.login-logo svg {
  width: 144px;
  height: 36px;
}

.login-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px 64px;
}

.login-card {
  width: 100%;
  max-width: 460px;
  padding: 36px 40px 32px;
  border: 1px solid var(--card-border-color);
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04), 0 12px 32px rgba(17, 24, 39, 0.06);
}

.login-title {
  margin: 0 0 8px;
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--heading-color);
}

.login-card :deep(.emailCode-fields) {
  gap: 24px;
}

.login-card :deep(.emailCode-fields .input-wrapper) {
  max-width: none;
}

.login-card :deep(.emailCode-actions) {
  align-self: stretch;
  margin-top: 4px;
}

.login-card :deep(.emailCode-actions .wb-button) {
  flex: 1;
  justify-content: center;
  min-height: 48px;
  font-size: 16px;
}

.login-note {
  max-width: 460px;
  margin: 20px 0 0;
  padding: 0 8px;
  font-size: 14px;
  line-height: 1.5;
  text-align: center;
  color: var(--text-secondary-color);
}

.login-home {
  margin-top: 16px;
  font-size: 15px;
  color: var(--link-color);
  text-decoration: none;
}

.login-home::before {
  content: '← ';
}

.login-home:hover {
  text-decoration: underline;
}

@media (max-width: 480px) {
  .login-top {
    padding: 16px;
  }

  .login-logo svg {
    width: 128px;
    height: 32px;
  }

  .login-main {
    padding-top: 8px;
  }

  .login-card {
    padding: 28px 20px 24px;
  }

  .login-title {
    font-size: 24px;
  }
}
</style>

<i18n>
{
  "ru": {
    "title": "Вход в личный кабинет",
    "emailHint": "Пришлём на почту одноразовый код — пароль не нужен.",
    "newAccount": "Впервые у нас? Учётная запись появится сама, и в ней будут заказы, оформленные на этот email.",
    "sendCode": "Получить код",
    "logIn": "Войти",
    "home": "Вернуться на главную"
  },
  "en": {
    "title": "Log in to your account",
    "emailHint": "We will email you a one-time code, no password needed.",
    "newAccount": "New here? An account is created for you, with the orders placed for this email.",
    "sendCode": "Get a code",
    "logIn": "Log in",
    "home": "Back to the home page"
  }
}
</i18n>
