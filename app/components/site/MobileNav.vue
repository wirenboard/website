<script setup lang="ts">
import type { SiteNavItem } from '~/utils/siteNavigation';
import CloseIcon from '~/assets/icons/menu-close.svg';
import LogoIcon from '~/assets/icons/logo.svg';

const props = defineProps<{ items: SiteNavItem[] }>();
const open = defineModel<boolean>('open', { required: true });

const { t } = useI18n();
const { resolve, isActive } = useSiteLink();
const homePath = computed(() => resolve('/'));
const user = useUser();
const localePath = useLocalePath();
const { logOut, pending: loggingOut } = useLogOut();

const logOutAndClose = async () => {
  close();
  await logOut();
};

// The section of the current page starts expanded.
const expanded = ref<string | null>(null);
watch(open, (value) => {
  if (value) expanded.value = props.items.find((item) => item.children?.length && isActive(item))?.label ?? null;
});

const toggle = (label: string) => {
  expanded.value = expanded.value === label ? null : label;
};

const close = () => {
  open.value = false;
};

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') close();
};

watch(open, (value) => {
  if (!import.meta.client) return;
  document.documentElement.style.overflow = value ? 'hidden' : '';
  if (value) window.addEventListener('keydown', onKeydown);
  else window.removeEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  document.documentElement.style.overflow = '';
  window.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <div class="mobileNav" :class="{ 'mobileNav--open': open }" :inert="!open || undefined">
    <div class="mobileNav-backdrop" @click="close" />
    <div class="mobileNav-panel" role="dialog" aria-modal="true" :aria-label="t('menu')">
      <div class="mobileNav-header">
        <NuxtLink :to="homePath" class="mobileNav-logo" aria-label="Wiren Board" @click="close">
          <LogoIcon aria-hidden="true" />
        </NuxtLink>
        <SiteLanguageSwitch />
        <button type="button" class="mobileNav-close" :aria-label="t('close')" @click="close">
          <CloseIcon aria-hidden="true" />
        </button>
      </div>

      <ul class="mobileNav-list">
        <li v-for="item in items" :key="item.label" class="mobileNav-item">
          <template v-if="item.children?.length">
            <button
              type="button"
              class="mobileNav-link mobileNav-toggle"
              :aria-expanded="expanded === item.label"
              @click="toggle(item.label)"
            >
              {{ item.label }}
            </button>
            <ul v-show="expanded === item.label" class="mobileNav-sublist">
              <li v-for="child in item.children" :key="child.label">
                <NuxtLink
                  :to="resolve(child.to)"
                  class="mobileNav-sublink"
                  @click="close"
                >
                  {{ child.label }}
                </NuxtLink>
              </li>
            </ul>
          </template>
          <NuxtLink
            v-else
            :to="resolve(item.to)"
            class="mobileNav-link"
            @click="close"
          >
            {{ item.label }}
          </NuxtLink>
        </li>
      </ul>

      <div v-if="user" class="mobileNav-account">
        <NuxtLink :to="localePath('/user/orders')" class="mobileNav-link" @click="close">{{ t('orders') }}</NuxtLink>
        <NuxtLink :to="localePath('/user/settings')" class="mobileNav-link" @click="close">{{ t('settings') }}</NuxtLink>
        <button type="button" class="mobileNav-link" :disabled="loggingOut" @click="logOutAndClose">{{ t('logout') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mobileNav {
  position: fixed;
  inset: 0;
  z-index: 200;
  visibility: hidden;
  transition: visibility 0s 0.25s;
}

.mobileNav--open {
  visibility: visible;
  transition: none;
}

.mobileNav-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.mobileNav--open .mobileNav-backdrop {
  opacity: 1;
}

.mobileNav-panel {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: min(360px, 100%);
  overflow-y: auto;
  background: #fff;
  transform: translateX(-100%);
  transition: transform 0.25s ease;
}

.mobileNav--open .mobileNav-panel {
  transform: none;
}

.mobileNav-header {
  display: flex;
  align-items: center;
  gap: 16px;
  height: var(--app-bar-height);
  padding: 0 20px;
  border-bottom: 1px solid var(--site-border-color);
}

.mobileNav-logo {
  display: flex;
  color: var(--primary-color);
}

.mobileNav-logo svg {
  width: 112px;
  height: 28px;
}

.mobileNav-close {
  display: flex;
  margin-left: auto;
  padding: 4px;
  border: 0;
  background: none;
  color: var(--site-text-color);
  cursor: pointer;
}

.mobileNav-close svg {
  width: 24px;
  height: 24px;
}

.mobileNav-list,
.mobileNav-sublist {
  margin: 0;
  padding: 0;
  list-style: none;
}

.mobileNav-list {
  padding: 8px 0 24px;
}

.mobileNav-link {
  display: block;
  width: 100%;
  padding: 12px 20px;
  border: 0;
  background: none;
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  line-height: 24px;
  letter-spacing: 0.5px;
  text-align: left;
  text-transform: uppercase;
  color: var(--site-text-color);
  text-decoration: none;
  cursor: pointer;
}

.mobileNav-toggle {
  position: relative;
  padding-right: 44px;
}

.mobileNav-toggle::after {
  content: '';
  position: absolute;
  right: 22px;
  top: 50%;
  margin-top: -2px;
  border-style: solid;
  border-width: 5px 4px 0;
  border-color: currentColor transparent transparent;
  transition: transform 0.2s ease;
}

.mobileNav-toggle[aria-expanded='true']::after {
  transform: rotate(180deg);
}

.mobileNav-sublist {
  padding: 0 0 8px;
}

.mobileNav-account {
  padding: 8px 0 24px;
  border-top: 1px solid var(--site-border-color);
}

.mobileNav-sublink {
  display: block;
  padding: 8px 20px 8px 36px;
  font-size: 16px;
  line-height: 22px;
  color: var(--site-text-color);
  text-decoration: none;
}
</style>

<i18n>
{
  "ru": {
    "menu": "Меню",
    "close": "Закрыть меню",
    "orders": "Мои заказы",
    "settings": "Настройки",
    "logout": "Выйти"
  },
  "en": {
    "menu": "Menu",
    "close": "Close menu",
    "orders": "My orders",
    "settings": "Settings",
    "logout": "Log out"
  }
}
</i18n>
