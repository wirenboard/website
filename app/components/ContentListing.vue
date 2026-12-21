<script setup lang="ts">
import SelectButton from '~/components/SelectButton.vue';
import { ArticleType } from '#shared/constants';
import { absoluteUrl } from '#shared/seo';
import type { Categories, Category } from '#shared/types';

export interface ListingCard {
  path?: string;
  title: string;
  cover: string;
  url?: string;
  date: string;
  category?: string;
}

interface Section {
  id: string;
  label: string;
  level: 2 | 3;
  items: ListingCard[];
  count: number;
}

const props = defineProps<{ items: ListingCard[]; categories: Categories; video?: boolean }>();

const { t, locale } = useI18n();
const { siteUrl } = useRuntimeConfig().public;
const route = useRoute();
const router = useRouter();

const view = computed({
  get: () => (route.query.view === 'date' ? 'date' : 'category'),
  set: (value) => router.replace({ query: { ...route.query, view: value === 'date' ? 'date' : undefined } }),
});
const order = computed({
  get: () => (route.query.order === 'old' ? 'old' : 'new'),
  set: (value) => router.replace({ query: { ...route.query, order: value === 'old' ? 'old' : undefined } }),
});
const views = computed(() => [
  { value: 'category', label: t('byCategory') },
  { value: 'date', label: t('byDate') },
]);

const query = ref('');
const normalize = (text: string) => text.toLowerCase().replace(/ё/g, 'е');
const words = computed(() => normalize(query.value).split(/\s+/).filter(Boolean));
const found = computed(() => (words.value.length
  ? props.items.filter((item) => words.value.every((word) => normalize(item.title).includes(word)))
  : props.items));

const keyOf = (item: ListingCard) => item.path ?? item.url ?? item.title;
const time = (item: ListingCard) => new Date(item.date).getTime();
const newestFirst = (items: ListingCard[]) => [...items].sort((a, b) => time(b) - time(a));

const labels = computed(() => new Map(
  (props.categories[locale.value as keyof Categories] ?? [])
    .flatMap((category: Category) => [category, ...(category.sub_category ?? [])])
    .map((category) => [category.name, category.label]),
));

const categorySections = computed<Section[]>(() => {
  const byCategory = new Map<string, ListingCard[]>();
  for (const item of found.value) {
    const key = item.category && labels.value.has(item.category) ? item.category : '';
    byCategory.set(key, [...(byCategory.get(key) ?? []), item]);
  }
  const sections: Section[] = [];
  for (const entry of flattenCategories(props.categories, locale.value as keyof Categories)) {
    if (entry.type === ArticleType.WithSubCategories) {
      const category = props.categories[locale.value as keyof Categories]
        .find((item: Category) => item.name === entry.name);
      const count = (category?.sub_category ?? [])
        .reduce((sum: number, sub: Category) => sum + (byCategory.get(sub.name)?.length ?? 0), 0);
      if (count) sections.push({ id: entry.name, label: entry.label, level: 2, items: [], count });
      continue;
    }
    const items = byCategory.get(entry.name) ?? [];
    if (!items.length) continue;
    const level = entry.type === ArticleType.SubCategory ? 3 : 2;
    sections.push({ id: entry.name, label: entry.label, level, items: newestFirst(items), count: items.length });
  }
  const other = byCategory.get('') ?? [];
  if (other.length) sections.push({ id: 'other', label: t('other'), level: 2, items: newestFirst(other), count: other.length });
  return sections;
});

const dateSections = computed<Section[]>(() => {
  const sorted = newestFirst(found.value);
  if (order.value === 'old') sorted.reverse();
  const years = new Map<string, ListingCard[]>();
  for (const item of sorted) {
    const year = String(new Date(item.date).getUTCFullYear());
    years.set(year, [...(years.get(year) ?? []), item]);
  }
  return [...years].map(([year, items]) => ({ id: `year-${year}`, label: year, level: 2, items, count: items.length }));
});

const sections = computed(() => (view.value === 'date' ? dateSections.value : categorySections.value));
const firstWithItems = computed(() => sections.value.find((section) => section.items.length)?.id);
const navigation = computed(() => {
  const tree: (Section & { children: Section[] })[] = [];
  for (const section of sections.value) {
    if (section.level === 3 && tree.length) tree.at(-1)!.children.push(section);
    else tree.push({ ...section, children: [] });
  }
  return tree;
});

useSchemaOrg([
  defineItemList({
    itemListElement: props.items
      .filter((item) => !item.url && item.path)
      .map((item, index) => ({ position: index + 1, url: absoluteUrl(siteUrl, item.path!), name: item.title })),
  }),
]);

const tocOpen = ref(false);
const active = ref<string>();

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const goTo = (event: MouseEvent, id: string) => {
  const heading = document.getElementById(id);
  if (!heading) return;
  event.preventDefault();
  heading.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
  heading.focus({ preventScroll: true });
  history.replaceState(history.state, '', `#${id}`);
  tocOpen.value = false;
};

let frame = 0;
const findActive = () => {
  frame = 0;
  const line = (document.querySelector('.siteHeader-bar')?.getBoundingClientRect().bottom ?? 0) + 40;
  let current = sections.value[0]?.id;
  for (const section of sections.value) {
    const heading = document.getElementById(section.id);
    if (!heading || heading.getBoundingClientRect().top > line) break;
    current = section.id;
  }
  active.value = current;
};
const onScroll = () => {
  frame ||= requestAnimationFrame(findActive);
};
onMounted(() => {
  findActive();
  window.addEventListener('scroll', onScroll, { passive: true });
});
watch(sections, () => nextTick(findActive));
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
  cancelAnimationFrame(frame);
});

watch(view, () => {
  const listing = document.getElementById('listing');
  if (listing && listing.getBoundingClientRect().top < 0) {
    listing.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' });
  }
});
</script>

<template>
  <div id="listing" class="listing">
    <div class="listing-content">
      <p v-if="!sections.length" class="listing-empty">
        {{ t('nothing') }}.
        <button type="button" class="listing-reset" @click="query = ''">{{ t('reset') }}</button>
      </p>
      <section
        v-for="section in sections"
        :key="section.id"
        class="listing-section"
        :class="{ 'listing-section--parent': !section.items.length }"
        :aria-labelledby="section.id"
      >
        <component :is="`h${section.level}`" :id="section.id" class="listing-title" tabindex="-1">
          {{ section.label }}
          <span class="listing-count">{{ section.count }}</span>
        </component>
        <div v-if="section.items.length" class="listing-grid">
          <LazyArticle
            v-for="(item, index) in section.items"
            :key="keyOf(item)"
            hydrate-on-visible
            v-bind="item"
            :play="video"
            :level="section.level === 2 ? 3 : 4"
            :label="view === 'date' && item.category ? labels.get(item.category) : undefined"
            :eager="section.id === firstWithItems && index < 3"
            :priority="section.id === firstWithItems && index === 0"
          />
        </div>
      </section>
    </div>

    <aside class="listing-aside" :aria-label="t('filters')">
      <SelectButton
        v-model="view"
        :options="views as any"
        option-label="label"
        option-value="value"
        :aria-label="t('view')"
      />

      <div class="listing-search">
        <label for="listing-query" class="visually-hidden">{{ t('search') }}</label>
        <input
          id="listing-query"
          v-model.trim="query"
          type="search"
          class="listing-searchInput"
          :placeholder="t('search')"
          autocomplete="off"
          enterkeyhint="search"
        />
      </div>
      <p class="listing-found" :class="{ 'visually-hidden': !words.length }" role="status">
        <template v-if="words.length">{{ found.length ? t('found', { n: found.length }) : t('nothing') }}</template>
      </p>

      <fieldset v-if="view === 'date'" class="listing-order">
        <legend class="visually-hidden">{{ t('order') }}</legend>
        <label><input v-model="order" type="radio" value="new" /> {{ t('newFirst') }}</label>
        <label><input v-model="order" type="radio" value="old" /> {{ t('oldFirst') }}</label>
      </fieldset>

      <button
        type="button"
        class="listing-tocToggle"
        :aria-expanded="tocOpen"
        aria-controls="listing-toc"
        @click="tocOpen = !tocOpen"
      >
        {{ view === 'date' ? t('years') : t('sections') }}
        <span aria-hidden="true">{{ tocOpen ? '▴' : '▾' }}</span>
      </button>
      <nav id="listing-toc" class="listing-toc" :class="{ 'listing-toc--open': tocOpen }" :aria-label="view === 'date' ? t('years') : t('sections')">
        <ul>
          <li v-for="item in navigation" :key="item.id">
            <a
              :href="`#${item.id}`"
              class="listing-tocLink"
              :aria-current="active === item.id ? 'location' : undefined"
              @click="goTo($event, item.id)"
            >
              <span>{{ item.label }}</span>
              <span class="listing-tocCount">{{ item.count }}</span>
            </a>
            <ul v-if="item.children.length">
              <li v-for="child in item.children" :key="child.id">
                <a
                  :href="`#${child.id}`"
                  class="listing-tocLink"
                  :aria-current="active === child.id ? 'location' : undefined"
                  @click="goTo($event, child.id)"
                >
                  <span>{{ child.label }}</span>
                  <span class="listing-tocCount">{{ child.count }}</span>
                </a>
              </li>
            </ul>
          </li>
        </ul>
      </nav>
    </aside>
  </div>
</template>

<style scoped>
.listing {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 48px;
  align-items: start;
}

.listing-section {
  padding-bottom: 40px;
}

.listing-section--parent {
  padding-bottom: 0;
}

.listing-empty {
  margin: 0;
  font-size: 17px;
}

.listing-reset {
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: var(--link-color);
  text-decoration: underline;
  cursor: pointer;
}

.listing-title {
  margin: 0 0 20px;
  font-weight: bold;
  line-height: 1.25;
  color: var(--heading-color);
  scroll-margin-top: calc(var(--app-bar-height) + 16px);
}

.listing-title:focus {
  outline: none;
}

h2.listing-title {
  font-size: 28px;
}

h3.listing-title {
  font-size: 21px;
}

.listing-count {
  margin-left: 6px;
  font-size: 15px;
  white-space: nowrap;
  font-weight: 500;
  color: var(--text-secondary-color);
}

.listing-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
}

.listing-aside {
  position: sticky;
  top: calc(var(--app-bar-height) + 16px);
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: calc(100vh - var(--app-bar-height) - 32px);
  padding: 16px;
  border: 1px solid var(--border-color);
  border-radius: 14px;
}

.listing-aside > * {
  flex-shrink: 0;
}

.listing-aside > .listing-toc {
  flex-shrink: 1;
  min-height: 0;
  margin: 0 -8px;
  overflow-y: auto;
  scrollbar-width: thin;
}

.listing-searchInput {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  font: inherit;
  font-size: 15px;
  color: var(--text-color);
  background: #fff;
}

.listing-searchInput:focus-visible {
  outline: 2px solid var(--heading-color);
  outline-offset: 1px;
}

.listing-found {
  margin: -8px 0 0;
  font-size: 14px;
  color: var(--text-secondary-color);
}

.listing-order {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  margin: 0;
  padding: 0;
  border: 0;
}

.listing-order label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.listing-order input {
  accent-color: var(--heading-color);
}

.listing-tocToggle {
  display: none;
}

.listing-toc ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.listing-toc ul ul {
  margin: 2px 0 6px 12px;
  padding-left: 10px;
  border-left: 1px solid var(--border-color);
}

.listing-tocLink {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 5px 8px;
  border-radius: 6px;
  color: var(--text-color);
  font-size: 15px;
  line-height: 1.3;
  text-decoration: none;
}

.listing-tocLink:hover {
  background: var(--gray-color);
}

.listing-tocLink:focus-visible {
  outline: 2px solid var(--heading-color);
  outline-offset: -2px;
}

.listing-tocLink[aria-current] {
  background: var(--gray-color);
  color: var(--heading-color);
  font-weight: bold;
}

.listing-tocCount {
  flex-shrink: 0;
  color: var(--text-secondary-color);
  font-weight: normal;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 1100px) {
  .listing-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 940px) {
  .listing-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
}

@media (max-width: 768px) {
  .listing {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }

  .listing-aside {
    order: -1;
    position: static;
    max-height: none;
    padding: 16px;
  }

  .listing-tocToggle {
    display: flex;
    justify-content: space-between;
    width: 100%;
    padding: 10px 12px;
    border: 1px solid var(--border-color);
    border-radius: 8px;
    background: #fff;
    font: inherit;
    font-weight: bold;
    color: var(--heading-color);
    cursor: pointer;
  }

  .listing-toc:not(.listing-toc--open) {
    display: none;
  }

  h2.listing-title {
    font-size: 23px;
  }

  h3.listing-title {
    font-size: 19px;
  }
}
</style>

<i18n>
{
  "ru": {
    "filters": "Навигация по списку",
    "view": "Группировка",
    "byCategory": "По разделам",
    "byDate": "По дате",
    "order": "Порядок",
    "newFirst": "Сначала новые",
    "oldFirst": "Сначала старые",
    "sections": "Разделы",
    "years": "Годы",
    "other": "Другое",
    "search": "Поиск по заголовкам",
    "found": "Найдено: {n}",
    "nothing": "Ничего не найдено",
    "reset": "Сбросить поиск"
  },
  "en": {
    "filters": "List navigation",
    "view": "Grouping",
    "byCategory": "By section",
    "byDate": "By date",
    "order": "Order",
    "newFirst": "Newest first",
    "oldFirst": "Oldest first",
    "sections": "Sections",
    "years": "Years",
    "other": "Other",
    "search": "Search the titles",
    "found": "Found: {n}",
    "nothing": "Nothing found",
    "reset": "Clear the search"
  }
}
</i18n>
