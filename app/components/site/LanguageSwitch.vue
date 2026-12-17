<script setup lang="ts">
import { localizedPath, otherLocaleFallback, type SiteLocale, splitLocale, withHomeSlash } from '#shared/seo';
const { locale, locales } = useI18n();
const switchLocalePath = useSwitchLocalePath();

const names: Record<string, string> = { en: 'English', ru: 'Русский' };
const codes = computed(() => locales.value.map((item) => (typeof item === 'string' ? item : item.code)));

// No version in the other language: its section there (a news item → the news) or its home, not a 404.
const route = useRoute();
const pageLocales = useState<string[]>('page-locales', () => []);
const linkTo = (code: string) => withHomeSlash(
  !pageLocales.value.length || pageLocales.value.includes(code)
    ? switchLocalePath(code as SiteLocale)
    : localizedPath(code as SiteLocale, otherLocaleFallback(splitLocale(route.path).path)),
);

// Opens on hover; on a touch screen, by a tap on the current language.
const open = ref(false);
const root = ref<HTMLElement>();

const onDocumentClick = (event: MouseEvent) => {
  if (!root.value?.contains(event.target as Node)) open.value = false;
};

watch(open, (value) => {
  if (value) document.addEventListener('click', onDocumentClick);
  else document.removeEventListener('click', onDocumentClick);
});

onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick));
</script>

<template>
  <div
    ref="root"
    class="languageSwitch"
    :class="{ 'languageSwitch--open': open }"
    @mouseenter="open = true"
    @mouseleave="open = false"
  >
    <button type="button" class="languageSwitch-current" :aria-expanded="open" @click="open = !open">
      {{ locale }}
    </button>
    <ul class="languageSwitch-drop">
      <li v-for="code in codes" :key="code">
        <NuxtLink
          :to="linkTo(code)"
          class="languageSwitch-link"
          :class="{ 'languageSwitch-link--current': code === locale }"
          :hreflang="code"
          @click="open = false"
        >
          {{ names[code] ?? code }}
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.languageSwitch {
  position: relative;
}

.languageSwitch-current {
  position: relative;
  padding: 0 14px 0 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  line-height: 24px;
  text-transform: uppercase;
  color: var(--site-text-color);
  cursor: pointer;
  transition: color 0.2s linear;
}

.languageSwitch-current::after {
  content: '';
  position: absolute;
  right: 0;
  top: 50%;
  margin-top: -2px;
  border-style: solid;
  border-width: 4px 3px 0;
  border-color: #000 transparent transparent;
}

.languageSwitch--open .languageSwitch-current {
  color: var(--primary-color);
}

.languageSwitch--open .languageSwitch-current::after {
  border-top-color: var(--primary-color);
}

.languageSwitch-drop {
  position: absolute;
  top: 100%;
  right: -13px;
  z-index: 30;
  margin: 12px 0 0;
  padding: 26px 24px;
  list-style: none;
  white-space: nowrap;
  background: #fff;
  border: 1px solid var(--site-border-color);
  border-radius: 4px;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.2s linear, visibility 0s 0.2s;
}

.languageSwitch--open .languageSwitch-drop {
  opacity: 1;
  visibility: visible;
  transition: opacity 0.2s linear;
}

/* the arrow pointing at the current language */
.languageSwitch-drop::before {
  content: '';
  position: absolute;
  top: -9px;
  right: 14px;
  width: 16px;
  height: 16px;
  border-width: 0 1px 1px 0;
  border-style: solid;
  border-color: var(--site-border-color);
  background: #fff;
  transform: rotate(-135deg);
}

/* keeps the hover while the pointer crosses the gap above the list */
.languageSwitch-drop::after {
  content: '';
  position: absolute;
  top: -15px;
  left: 0;
  right: 0;
  height: 15px;
}

.languageSwitch-drop li + li {
  margin-top: 18px;
}

.languageSwitch-link {
  display: block;
  font-size: 15px;
  font-weight: 700;
  line-height: 24px;
  text-transform: uppercase;
  color: var(--site-text-color);
  text-decoration: none;
  transition: color 0.2s linear;
}

.languageSwitch-link:hover,
.languageSwitch-link--current {
  color: var(--primary-color);
}
</style>
