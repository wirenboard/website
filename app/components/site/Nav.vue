<script setup lang="ts">
import type { SiteNavItem } from '~/utils/siteNavigation';

defineProps<{ items: SiteNavItem[] }>();

const { t } = useI18n();
const { resolve } = useSiteLink();

const openItem = ref<string | null>(null);

const closedItem = ref<string | null>(null);

const toggle = (label: string) => {
  closedItem.value = null;
  openItem.value = openItem.value === label ? null : label;
};

const close = (label: string, event: MouseEvent) => {
  closedItem.value = label;
  openItem.value = null;
  (event.currentTarget as HTMLElement | null)?.blur();
};

const reopen = (label: string) => {
  if (closedItem.value === label) closedItem.value = null;
};

const onFocusOut = (label: string, event: FocusEvent) => {
  const item = event.currentTarget as HTMLElement;
  if (openItem.value === label && !item.contains(event.relatedTarget as Node | null)) openItem.value = null;
};

const onEscape = (label: string, event: KeyboardEvent) => {
  if (openItem.value !== label) return;
  openItem.value = null;
  (event.currentTarget as HTMLElement).querySelector<HTMLElement>('.siteNav-toggle')?.focus();
};
</script>

<template>
  <nav class="siteNav" :aria-label="t('menu')">
    <ul class="siteNav-list">
      <li
        v-for="(item, index) in items"
        :key="item.label"
        class="siteNav-item"
        :class="{
          'siteNav-item--drop': item.children?.length,
          'siteNav-item--open': openItem === item.label,
          'siteNav-item--closed': closedItem === item.label,
        }"
        @mouseleave="reopen(item.label)"
        @focusout="onFocusOut(item.label, $event)"
        @keydown.esc="onEscape(item.label, $event)"
      >
        <NuxtLink :to="resolve(item.to)" class="siteNav-link" @click="close(item.label, $event)">{{ item.label }}</NuxtLink>
        <button
          v-if="item.children?.length"
          type="button"
          class="siteNav-toggle"
          :aria-expanded="openItem === item.label"
          :aria-controls="`siteNav-drop-${index}`"
          :aria-label="t('submenu', { label: item.label })"
          @click="toggle(item.label)"
        />
        <ul v-if="item.children?.length" :id="`siteNav-drop-${index}`" class="siteNav-drop">
          <li v-for="child in item.children" :key="child.label">
            <NuxtLink :to="resolve(child.to)" class="siteNav-dropLink" @click="close(item.label, $event)">
              {{ child.label }}
            </NuxtLink>
          </li>
        </ul>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.siteNav-list {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.siteNav-item {
  position: relative;
}

.siteNav-link {
  position: relative;
  display: block;
  font-size: 15px;
  font-weight: 700;
  line-height: 24px;
  letter-spacing: 1px;
  text-transform: uppercase;
  white-space: nowrap;
  color: var(--site-text-color);
  text-decoration: none;
  transition: color 0.2s linear;
}

.siteNav-item--drop > .siteNav-link {
  padding-right: 14px;
}

.siteNav-toggle {
  position: absolute;
  top: 0;
  right: 0;
  width: 14px;
  height: 24px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
}

.siteNav-toggle::after {
  content: '';
  position: absolute;
  right: 0;
  top: 50%;
  margin-top: -2px;
  border-style: solid;
  border-width: 4px 3px 0;
  border-color: #000 transparent transparent;
  transition: transform 0.2s linear;
}

.siteNav-item--open .siteNav-toggle::after {
  transform: rotate(180deg);
}

.siteNav-item:hover > .siteNav-link,
.siteNav-item:focus-within > .siteNav-link {
  color: var(--primary-color);
}

.siteNav-item:hover > .siteNav-toggle::after,
.siteNav-item:focus-within > .siteNav-toggle::after {
  border-top-color: var(--primary-color);
}

.siteNav-drop {
  position: absolute;
  top: 100%;
  left: 50%;
  z-index: 10;
  margin: 12px 0 0;
  padding: 26px 24px;
  list-style: none;
  white-space: nowrap;
  background: #fff;
  border: 1px solid var(--site-border-color);
  border-radius: 4px;
  opacity: 0;
  visibility: hidden;
  transform: translateX(-50%);
  transition: opacity 0.2s linear, visibility 0s 0.2s;
}

.siteNav-item:hover > .siteNav-drop,
.siteNav-item--open > .siteNav-drop {
  opacity: 1;
  visibility: visible;
  transition: opacity 0.2s linear;
}

.siteNav-item--closed > .siteNav-drop,
.siteNav-item--closed:hover > .siteNav-drop,
.siteNav-item--closed:focus-within > .siteNav-drop {
  opacity: 0;
  visibility: hidden;
  transition: none;
}

.siteNav-drop::before {
  content: '';
  position: absolute;
  top: -9px;
  left: 50%;
  width: 16px;
  height: 16px;
  margin-left: -8px;
  border-width: 0 1px 1px 0;
  border-style: solid;
  border-color: var(--site-border-color);
  background: #fff;
  transform: rotate(-135deg);
}

.siteNav-drop::after {
  content: '';
  position: absolute;
  top: -15px;
  left: 0;
  right: 0;
  height: 15px;
}

.siteNav-drop li + li {
  margin-top: 18px;
}

.siteNav-dropLink {
  display: block;
  font-size: 15px;
  font-weight: 700;
  line-height: 24px;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: var(--site-text-color);
  text-decoration: none;
  transition: color 0.2s linear;
}

.siteNav-dropLink:hover,
.siteNav-dropLink:focus-visible {
  color: var(--primary-color);
}
</style>

<i18n>
{
  "ru": {
    "menu": "Основное меню",
    "submenu": "Раздел «{label}»"
  },
  "en": {
    "menu": "Main menu",
    "submenu": "{label} section"
  }
}
</i18n>
