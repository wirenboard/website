<script setup lang="ts">
import BasketIcon from '~/assets/icons/basket.svg';
import HamburgerIcon from '~/assets/icons/hamburger.svg';
import LogoIcon from '~/assets/icons/logo.svg';

const { t, locale } = useI18n();
const localePath = useLocalePath();
const { resolve } = useSiteLink();
const homePath = computed(() => resolve('/'));
const route = useRoute();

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
          <NuxtLink :to="localePath('/order')" class="siteHeader-cart" :aria-label="t('cart')">
            <BasketIcon aria-hidden="true" />
          </NuxtLink>
          <NuxtLink :to="localePath('/login')" class="siteHeader-login">{{ t('login') }}</NuxtLink>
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
  z-index: 150;
  width: 100%;
  height: 120px;
  background: #fff;
  transition: all 0.1s linear;
}

.siteHeader--compact .siteHeader-bar {
  height: 64px;
  box-shadow: 0 0 8px #ccc;
}

.siteHeader-inner {
  position: relative;
  max-width: 1208px;
  height: 100%;
  margin: 0 auto;
  padding: 0 20px;
  transition: all 0.1s linear;
}

.siteHeader--compact .siteHeader-inner {
  margin-top: -17px;
}

.siteHeader-logo {
  position: absolute;
  top: 30px;
  left: 20px;
  display: flex;
  color: var(--primary-color);
}

.siteHeader-logo svg {
  width: 160px;
  height: 40px;
}

.siteHeader-nav {
  position: absolute;
  top: 36px;
  left: 200px;
}

.siteHeader-actions {
  position: absolute;
  top: 31px;
  right: 20px;
  display: flex;
  align-items: flex-start;
}

.siteHeader-cart {
  display: flex;
  margin-right: 30px;
  color: var(--site-text-color);
  transition: color 0.2s linear;
}

.siteHeader-cart svg {
  width: 32px;
  height: 32px;
}

.siteHeader-login {
  font-size: 15px;
  font-weight: 700;
  line-height: 33px;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: var(--site-text-color);
  text-decoration: none;
  transition: color 0.2s linear;
}

.siteHeader-language {
  margin: 5px 0 0 20px;
}

.siteHeader-cart:hover,
.siteHeader-login:hover {
  color: var(--primary-color);
}

.siteHeader-burger {
  position: absolute;
  top: 29px;
  left: 1px;
  display: none;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--site-text-color);
  cursor: pointer;
}

.siteHeader-burger svg {
  width: 43px;
  height: 30px;
}

@media (max-width: 1170px) {
  .siteHeader-burger {
    display: flex;
  }

  .siteHeader-logo {
    left: 84px;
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

  .siteHeader-burger {
    top: 2px;
    left: 0;
  }

  .siteHeader-burger svg {
    width: 24px;
    height: 24px;
  }

  .siteHeader-logo {
    top: 16px;
    left: 72px;
  }

  .siteHeader-logo svg {
    width: 128px;
    height: 32px;
  }

  .siteHeader-actions {
    top: 18px;
  }
}

@media (max-width: 339px) {
  .siteHeader-logo {
    left: 64px;
  }
}
</style>

<i18n>
{
  "ru": {
    "openMenu": "Открыть меню",
    "cart": "Корзина",
    "login": "Войти"
  },
  "en": {
    "openMenu": "Open menu",
    "cart": "Cart",
    "login": "Log in"
  }
}
</i18n>
