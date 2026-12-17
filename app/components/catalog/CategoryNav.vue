<script setup lang="ts">
import Spinner from '~/assets/icons/spinner.svg';

const searchQuery = defineModel<string>('searchQuery', { default: '' });

defineProps<{
  categories: { slug: string; name: string }[];
  currentSlug?: string;
  viewMode?: 'groups' | 'list';
  searching?: boolean;
}>();

const { t } = useI18n();
const { resolve } = useSiteLink();

const searchInput = useTemplateRef('searchInput');
// not on touch screens: the keyboard would open over the page
onMounted(() => {
  if (matchMedia('(pointer: fine)').matches) searchInput.value?.focus({ preventScroll: true });
});
</script>

<template>
  <div class="catalogBar">
    <div class="catalogBar-top">
      <div class="catalogBar-search" role="search">
        <Spinner v-if="searching" class="catalogBar-searchIcon catalogBar-searchIcon--spinning" aria-hidden="true" />
        <svg v-else class="catalogBar-searchIcon" width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <circle cx="7.5" cy="7.5" r="6" stroke="currentColor" stroke-width="2"/>
          <path d="M12 12l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <input
          ref="searchInput"
          v-model="searchQuery"
          class="catalogBar-searchInput"
          type="text"
          :placeholder="t('searchPlaceholder')"
          :aria-label="t('searchPlaceholder')"
          :aria-busy="searching"
        >
      </div>
      <div class="catalogBar-viewToggle">
        <span class="catalogBar-viewLabel">{{ t('display') }}</span>
        <div class="catalogBar-viewBtns">
          <NuxtLink :to="resolve('/catalog')" class="catalogBar-viewBtn" :class="{ 'catalogBar-viewBtn--active': viewMode !== 'list' }">{{ t('byGroups') }}</NuxtLink>
          <NuxtLink :to="resolve('/catalog/list')" class="catalogBar-viewBtn" :class="{ 'catalogBar-viewBtn--active': viewMode === 'list' }">{{ t('asList') }}</NuxtLink>
        </div>
      </div>
    </div>
    <nav class="catalogNav" :aria-label="t('categories')">
      <ul class="catalogNav-list">
        <li
          v-for="cat in categories"
          :key="cat.slug"
          :class="{ 'catalogNav-item--active': cat.slug === currentSlug }"
          class="catalogNav-item"
        >
          <a v-if="viewMode === 'list'" :href="`#category-${cat.slug}`">{{ cat.name }}</a>
          <NuxtLink v-else :to="resolve(`/catalog/${cat.slug}`)">{{ cat.name }}</NuxtLink>
        </li>
      </ul>
    </nav>
  </div>
</template>

<style scoped>
.catalogBar {
  margin-bottom: 24px;
}

.catalogBar-top {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 11px 0;
  border-image: linear-gradient(to top, #e2e2e2 1px, #f0f0f0 1px) fill 0 // 0 100vmax;
}

.catalogBar-search {
  flex: 1;
  height: 40px;
  position: relative;
  border: 1px solid #e2e2e2;
  background: #fff;
}

.catalogBar-searchIcon {
  position: absolute;
  left: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: #7a7a7a;
  flex-shrink: 0;
}

.catalogBar-searchIcon--spinning {
  width: 18px;
  height: 18px;
  fill: currentColor;
  stroke: none;
  animation: catalogBar-spin 1s linear infinite;
}

@keyframes catalogBar-spin {
  from { transform: translateY(-50%) rotate(0deg); }
  to { transform: translateY(-50%) rotate(360deg); }
}

.catalogBar-searchInput {
  width: 100%;
  height: 100%;
  padding: 0 16px 0 42px;
  font-size: 18px;
  line-height: 24px;
  border: none;
  outline: none;
  background: transparent;
  color: var(--text-color);
}

.catalogBar-searchInput::placeholder {
  color: #aaa;
}

.catalogBar-viewToggle {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  white-space: nowrap;
}

.catalogBar-viewLabel {
  text-transform: uppercase;
  font-size: 13px;
  letter-spacing: 0.87px;
  color: #7a7a7a;
  margin-right: 16px;
}

.catalogBar-viewBtns {
  display: inline-flex;
  overflow: hidden;
  border-radius: 3px;
  border: 1px solid #e2e2e2;
}

.catalogBar-viewBtn {
  display: block;
  padding: 7px 16px;
  font-size: 16px;
  color: #7a7a7a;
  text-decoration: none;
  transition: color 0.2s, background-color 0.2s;
}

.catalogBar-viewBtn:hover {
  color: #000;
}

.catalogBar-viewBtn--active {
  background-color: #fff;
  color: #000;
}

.catalogBar-viewBtn + .catalogBar-viewBtn {
  border-left: 1px solid #e2e2e2;
}

.catalogNav {
  position: relative;
  padding-bottom: 1px;
}

/* full-width line: a shadow does not widen the page */
.catalogNav::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 1px;
  background: var(--border-color);
  box-shadow: 0 0 0 100vmax var(--border-color);
  clip-path: inset(0 -100vmax);
}

.catalogNav-list {
  display: flex;
  gap: 34px;
  overflow-x: auto;
  scrollbar-width: none;
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 16px;
  line-height: 16px;
}

.catalogNav-item {
  display: flex;
  align-items: center;
  height: 63px;
  position: relative;
}

.catalogNav-item::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 2px;
  background-color: transparent;
  transition: background-color 0.2s;
}

.catalogNav-item a {
  color: #7a7a7a;
  text-decoration: none;
  transition: color 0.2s;
}

.catalogNav-item a:hover {
  color: var(--primary-color);
}

.catalogNav-item--active::after {
  background-color: var(--primary-color);
}

.catalogNav-item--active a {
  color: var(--primary-color);
}

@media (max-width: 767px) {
  .catalogBar-top {
    padding: 0;
    border-image: linear-gradient(to top, #e2e2e2 1px, transparent 1px) fill 0 // 0 100vmax;
  }

  .catalogBar-search {
    height: 48px;
    border: none;
    background: transparent;
  }

  .catalogBar-searchIcon {
    left: 0;
  }

  .catalogBar-searchInput {
    padding: 0 0 0 26px;
    font-size: 16px;
  }

  .catalogBar-viewToggle,
  .catalogNav {
    display: none;
  }
}
</style>

<i18n>
{
  "ru": {
    "searchPlaceholder": "Поиск по каталогу",
    "categories": "Категории каталога",
    "display": "Отображать:",
    "byGroups": "По группам",
    "asList": "Одним списком"
  },
  "en": {
    "searchPlaceholder": "Search catalog",
    "categories": "Catalog categories",
    "display": "Display:",
    "byGroups": "By groups",
    "asList": "As list"
  }
}
</i18n>
