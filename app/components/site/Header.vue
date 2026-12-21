<script setup lang="ts">
import BasketIcon from '~/assets/icons/basket.svg';
import HamburgerIcon from '~/assets/icons/hamburger.svg';
import LogoIcon from '~/assets/icons/logo.svg';

const { t, locale } = useI18n();
const localePath = useLocalePath();
const { resolve } = useSiteLink();
const homePath = computed(() => resolve('/'));
const route = useRoute();
const user = useUser();
const { basket, load: loadBasket, open: openBasket } = useBasket();
const basketCount = computed(() => basket.value?.count ?? 0);
watch(() => (user.value === undefined ? undefined : user.value?.id ?? null), (now, before) => {
  if (now !== before && before !== undefined) loadBasket().catch(() => {});
});

const loginLink = computed(() => (
  route.path === localePath('/login') ? localePath('/login') : loginPath(locale.value, route.fullPath)
));

const items = computed(() => siteNavigation(locale.value, 'header'));
const mobileNavOpen = ref(false);


watch(() => route.fullPath, () => {
  mobileNavOpen.value = false;
});

// As on the current site: once the page is scrolled, the header on a wide screen shrinks from
// 120px to 64px and gets a shadow. On a phone it is 64px from the start.
const compact = ref(false);
const updateCompact = () => {
  compact.value = window.scrollY > 0 && window.innerWidth > 767;
};

onMounted(() => {
  if (!basket.value) loadBasket().catch(() => {});
  updateCompact();
  window.addEventListener('scroll', updateCompact, { passive: true });
  window.addEventListener('resize', updateCompact, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateCompact);
  window.removeEventListener('resize', updateCompact);
});
</script>

<template>
  <!-- The header itself is fixed; this element keeps its place in the page at the full height. -->
  <header class="siteHeader" :class="{ 'siteHeader--compact': compact }">
    <div class="siteHeader-bar">
      <div class="siteHeader-inner">
        <button
          type="button"
          class="siteHeader-burger"
          :aria-label="t('openMenu')"
          :aria-expanded="mobileNavOpen"
          @click="mobileNavOpen = true"
        >
          <HamburgerIcon aria-hidden="true" />
        </button>

        <NuxtLink :to="homePath" class="siteHeader-logo" aria-label="Wiren Board">
          <LogoIcon aria-hidden="true" />
        </NuxtLink>

        <SiteNav :items="items" class="siteHeader-nav" />

        <div class="siteHeader-actions">
          <button
            type="button"
            class="siteHeader-cart"
            :aria-label="basketCount ? t('cartCount', { n: basketCount }) : t('cart')"
            aria-haspopup="dialog"
            @click="openBasket"
          >
            <BasketIcon filled aria-hidden="true" />
            <span v-if="basketCount" class="siteHeader-cartCount" aria-hidden="true">{{ basketCount }}</span>
          </button>
          <Transition name="siteHeader-account" mode="out-in">
            <SiteAccountMenu v-if="user" />
            <NuxtLink v-else :to="loginLink" class="siteHeader-login">{{ t('login') }}</NuxtLink>
          </Transition>
          <SiteLanguageSwitch class="siteHeader-language" />
        </div>
      </div>
    </div>

    <SiteMobileNav v-model:open="mobileNavOpen" :items="items" />
  </header>
</template>

<style scoped>
.siteHeader {
  position: relative;
  height: 120px;
}

.siteHeader-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 150;
  height: 120px;
  padding-right: var(--scroll-lock-gap, 0);
  background: #fff;
  transition: height 0.1s linear, box-shadow 0.1s linear;
}

.siteHeader--compact .siteHeader-bar {
  height: 64px;
  box-shadow: 0 0 8px #ccc;
}

.siteHeader-inner {
  display: flex;
  align-items: center;
  max-width: 1208px;
  height: 100px;
  margin: 0 auto;
  padding: 0 20px;
  transition: height 0.1s linear;
}

.siteHeader--compact .siteHeader-inner {
  height: 64px;
}

.siteHeader-logo {
  display: flex;
  flex-shrink: 0;
  margin-right: 40px;
  color: var(--primary-color);
}

.siteHeader-logo svg {
  width: 160px;
  height: 40px;
}

.siteHeader-nav {
  flex: 1;
  min-width: 0;
  margin-right: 32px;
}

.siteHeader-actions {
  display: flex;
  align-items: center;
  margin-left: auto;
}

.siteHeader-cart {
  position: relative;
  display: flex;
  margin-right: 30px;
  padding: 0;
  border: none;
  background: none;
  color: var(--site-text-color);
  cursor: pointer;
  transition: color 0.2s linear;
}

.siteHeader-cartCount {
  position: absolute;
  top: -6px;
  right: -10px;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  box-sizing: border-box;
  border-radius: 10px;
  background: var(--primary-color);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  line-height: 20px;
  text-align: center;
}

.siteHeader-cart svg {
  width: 32px;
  height: 32px;
}

.siteHeader-login {
  font-size: 15px;
  font-weight: 700;
  line-height: 24px;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: var(--site-text-color);
  text-decoration: none;
  transition: color 0.2s linear;
}

.siteHeader-language {
  margin-left: 20px;
}

.siteHeader-cart:hover,
.siteHeader-login:hover {
  color: var(--primary-color);
}

.siteHeader-account-enter-active,
.siteHeader-account-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.siteHeader-account-leave-to,
.siteHeader-account-enter-from {
  opacity: 0;
  transform: scale(0.6);
}

.siteHeader-login.siteHeader-account-enter-from {
  transform: translateY(6px);
}

@media (prefers-reduced-motion: reduce) {
  .siteHeader-account-enter-active,
  .siteHeader-account-leave-active {
    transition: opacity 0.15s linear;
  }

  .siteHeader-account-leave-to,
  .siteHeader-account-enter-from,
  .siteHeader-login.siteHeader-account-enter-from {
    transform: none;
  }
}

.siteHeader-burger {
  display: none;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin: 0 12px 0 -12px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--site-text-color);
  cursor: pointer;
}

.siteHeader-burger svg {
  width: 32px;
  height: 32px;
}

@media (max-width: 1280px) {
  .siteHeader-logo {
    margin-right: 32px;
  }

  .siteHeader-nav {
    margin-right: 24px;
  }

  .siteHeader-cart {
    margin-right: 20px;
  }

  .siteHeader-language {
    margin-left: 14px;
  }
}

@media (max-width: 1170px) {
  .siteHeader-burger {
    display: flex;
  }

  .siteHeader-nav,
  .siteHeader-language {
    display: none;
  }
}

@media (max-width: 767px) {
  .siteHeader,
  .siteHeader-bar {
    height: 64px;
  }

  .siteHeader-bar {
    border-bottom: 1px solid var(--site-border-color);
  }

  .siteHeader-inner {
    height: 100%;
  }

  .siteHeader-burger {
    margin: 0 8px 0 -15px;
  }

  .siteHeader-burger svg {
    width: 24px;
    height: 24px;
  }

  .siteHeader-cart svg {
    width: 24px;
    height: 24px;
  }

  .siteHeader-logo svg {
    width: 128px;
    height: 32px;
  }
}
</style>

<i18n>
{
  "ru": {
    "openMenu": "Открыть меню",
    "cart": "Корзина",
    "cartCount": "Корзина, товаров: {n}",
    "login": "Войти"
  },
  "en": {
    "openMenu": "Open menu",
    "cart": "Cart",
    "cartCount": "Cart, {n} items",
    "login": "Log in"
  }
}
</i18n>
