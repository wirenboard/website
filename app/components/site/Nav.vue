<script setup lang="ts">
import type { SiteNavItem } from '~/utils/siteNavigation';

defineProps<{ items: SiteNavItem[] }>();

const { resolve } = useSiteLink();

// A drop opens on hover and on focus, and both stay after a click on one of its links: the
// pointer is still over the item and the link keeps the focus. So a click closes the drop of that
// item until the pointer leaves it or the focus comes back to it. (Not when the focus leaves it:
// hiding the drop takes the focus off the clicked link, and the drop would open again at once.)
const closedItem = ref<string | null>(null);

const close = (label: string, event: MouseEvent) => {
  closedItem.value = label;
  (event.currentTarget as HTMLElement | null)?.blur();
};

const reopen = (label: string) => {
  if (closedItem.value === label) closedItem.value = null;
};
</script>

<template>
  <nav class="siteNav">
    <ul class="siteNav-list">
      <li
        v-for="item in items"
        :key="item.label"
        class="siteNav-item"
        :class="{ 'siteNav-item--drop': item.children?.length, 'siteNav-item--closed': closedItem === item.label }"
        @mouseleave="reopen(item.label)"
        @focusin="reopen(item.label)"
      >
        <NuxtLink :to="resolve(item.to)" class="siteNav-link" @click="close(item.label, $event)">{{ item.label }}</NuxtLink>
        <ul v-if="item.children?.length" class="siteNav-drop">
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
  margin: 0;
  padding: 0;
  list-style: none;
}

.siteNav-item {
  position: relative;
  margin-right: 30px;
}

.siteNav-item:last-child {
  margin-right: 0;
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

.siteNav-item--drop > .siteNav-link::after {
  content: '';
  position: absolute;
  right: 0;
  top: 50%;
  margin-top: -2px;
  border-style: solid;
  border-width: 4px 3px 0;
  border-color: #000 transparent transparent;
}

.siteNav-item:hover > .siteNav-link,
.siteNav-item:focus-within > .siteNav-link {
  color: var(--primary-color);
}

.siteNav-item:hover > .siteNav-link::after,
.siteNav-item:focus-within > .siteNav-link::after {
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
.siteNav-item:focus-within > .siteNav-drop {
  opacity: 1;
  visibility: visible;
  transition: opacity 0.2s linear;
}

/* after a click on one of its links, see closedItem */
.siteNav-item--closed > .siteNav-drop,
.siteNav-item--closed:hover > .siteNav-drop,
.siteNav-item--closed:focus-within > .siteNav-drop {
  opacity: 0;
  visibility: hidden;
  transition: none;
}

/* the arrow pointing at the menu item */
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

/* keeps the hover while the pointer crosses the gap above the list */
.siteNav-drop::after {
  content: '';
  position: absolute;
  top: -15px;
  left: 0;
  right: 0;
  height: 15px;
}

.siteNav-drop li + li {
  margin-top: 24px;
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
