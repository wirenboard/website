<script setup lang="ts">
const { t } = useI18n();
const localePath = useLocalePath();
const user = useUser();
const { logOut, pending } = useLogOut();

const initial = computed(() => userInitial(user.value));

const closed = ref(false);
const logOutAndClose = async () => {
  closed.value = true;
  await logOut();
};

const root = ref<HTMLElement | null>(null);
const avatar = ref<{ $el: HTMLElement } | null>(null);
const focusable = () =>
  [...(root.value?.querySelectorAll<HTMLElement>('a, button:not(:disabled)') ?? [])].filter((el) => el.offsetParent);
const moveFocus = async (step: number) => {
  closed.value = false;
  await nextTick();
  const items = focusable();
  const index = items.indexOf(document.activeElement as HTMLElement);
  items[Math.min(Math.max(index + step, 0), items.length - 1)]?.focus();
};
const closeDrop = () => {
  avatar.value?.$el.focus();
  closed.value = true;
};
</script>

<template>
  <div
    v-if="user"
    ref="root"
    class="accountMenu"
    :class="{ 'accountMenu--closed': closed }"
    @mouseleave="closed = false"
    @focusin="closed = false"
    @keydown.down.prevent="moveFocus(1)"
    @keydown.up.prevent="moveFocus(-1)"
    @keydown.esc="closeDrop"
  >
    <NuxtLink
      ref="avatar"
      :to="localePath('/user/orders')"
      class="accountMenu-avatar"
      :aria-label="t('account')"
      @click="closed = true"
    >
      <span aria-hidden="true">{{ initial }}</span>
    </NuxtLink>
    <div class="accountMenu-drop">
      <NuxtLink :to="localePath('/user/orders')" class="accountMenu-link" @click="closed = true">{{ t('orders') }}</NuxtLink>
      <NuxtLink :to="localePath('/user/settings')" class="accountMenu-link" @click="closed = true">{{ t('settings') }}</NuxtLink>
      <button type="button" class="accountMenu-link" :disabled="pending" @click="logOutAndClose">{{ t('logout') }}</button>
    </div>
  </div>
</template>

<style scoped>
.accountMenu {
  position: relative;
}

.accountMenu-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 32px;
  height: 32px;
  border: 2px solid var(--primary-color);
  border-radius: 50%;
  font-size: 15px;
  font-weight: 700;
  line-height: 1;
  color: var(--site-text-color);
  text-decoration: none;
  transition: opacity 0.2s linear;
}

.accountMenu-avatar:hover,
.accountMenu:focus-within .accountMenu-avatar {
  opacity: 0.8;
}

.accountMenu-drop {
  position: absolute;
  top: 100%;
  right: -16px;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 18px;
  margin-top: 12px;
  padding: 24px;
  white-space: nowrap;
  background: #fff;
  border: 1px solid var(--site-border-color);
  border-radius: 4px;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.2s linear, visibility 0s 0.2s;
}

.accountMenu:hover > .accountMenu-drop,
.accountMenu:focus-within > .accountMenu-drop {
  opacity: 1;
  visibility: visible;
  transition: opacity 0.2s linear;
}

.accountMenu--closed > .accountMenu-drop,
.accountMenu--closed:hover > .accountMenu-drop,
.accountMenu--closed:focus-within > .accountMenu-drop {
  opacity: 0;
  visibility: hidden;
  transition: none;
}

.accountMenu-drop::before {
  content: '';
  position: absolute;
  top: -9px;
  right: 24px;
  width: 16px;
  height: 16px;
  border-width: 0 1px 1px 0;
  border-style: solid;
  border-color: var(--site-border-color);
  background: #fff;
  transform: rotate(-135deg);
}

.accountMenu-drop::after {
  content: '';
  position: absolute;
  top: -15px;
  left: 0;
  right: 0;
  height: 15px;
}

.accountMenu-link {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  line-height: 24px;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: var(--site-text-color);
  text-decoration: none;
  cursor: pointer;
  transition: color 0.2s linear;
}

.accountMenu-link:hover,
.accountMenu-link:focus-visible {
  color: var(--primary-color);
}

@media (max-width: 1170px) {
  .accountMenu-drop {
    display: none;
  }
}
</style>

<i18n>
{
  "ru": {
    "account": "Личный кабинет",
    "orders": "Мои заказы",
    "settings": "Настройки",
    "logout": "Выйти"
  },
  "en": {
    "account": "Personal account",
    "orders": "My orders",
    "settings": "Settings",
    "logout": "Log out"
  }
}
</i18n>
