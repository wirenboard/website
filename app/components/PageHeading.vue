<script setup lang="ts">
/**
 * The optional heading of a page: breadcrumbs and the h1 on a full-width band under the site
 * header. A page that wants it puts <PageHeading> first in its template; the layout draws nothing
 * in its place otherwise. The home page crumb is added here, so `breadcrumbs` lists only the
 * pages between home and the current one.
 *
 * With `pageName` the band title is not the h1: the page has its own further down (a news item).
 * With `flush` there is no space below: the page goes on with a band of its own (the catalog search).
 */
import type { Breadcrumb } from '~/utils/siteNavigation';

const props = withDefaults(
  defineProps<{ title: string; breadcrumbs?: Breadcrumb[]; pageName?: string; flush?: boolean }>(),
  { breadcrumbs: () => [], pageName: undefined, flush: false },
);

const { t } = useI18n();
const { resolve } = useSiteLink();

// The same trail for search engines (JSON-LD BreadcrumbList): home, the crumbs with a link, the
// page itself (a crumb without `item` is the current page).
useSchemaOrg([
  defineBreadcrumb(computed(() => ({
    itemListElement: [
      { name: t('home'), item: resolve('/') },
      ...props.breadcrumbs.filter((crumb) => crumb.to).map((crumb) => ({ name: crumb.label, item: resolve(crumb.to!) })),
      { name: props.pageName ?? props.title },
    ],
  }))),
]);
</script>

<template>
  <div class="pageHeading" :class="{ 'pageHeading--flush': flush }">
    <nav :aria-label="t('breadcrumbs')">
      <ol class="pageHeading-crumbs">
        <li><NuxtLink :to="resolve('/')">{{ t('home') }}</NuxtLink></li>
        <li v-for="crumb in breadcrumbs" :key="crumb.label">
          <NuxtLink v-if="crumb.to" :to="resolve(crumb.to)">{{ crumb.label }}</NuxtLink>
          <span v-else>{{ crumb.label }}</span>
        </li>
      </ol>
    </nav>
    <component :is="pageName ? 'div' : 'h1'" class="pageHeading-title">{{ title }}</component>
    <slot />
  </div>
</template>

<style scoped>
/* As .main-heading of the current site. A band as wide as the window around the content column
   of <main>, without overflowing it. */
.pageHeading {
  margin-bottom: 80px;
  padding: 27px 0;
  background: var(--gray-color);
  box-shadow: 0 0 0 100vmax var(--gray-color);
  clip-path: inset(0 -100vmax);
}

.pageHeading.pageHeading--flush {
  margin-bottom: 0;
}

.pageHeading-crumbs {
  margin: 0 0 -8px;
  padding: 0;
  list-style: none;
  font-size: 15px;
  font-weight: 700;
  line-height: 24px;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: #7a7a7a;
}

.pageHeading-crumbs li {
  display: inline;
}

.pageHeading-crumbs li + li::before {
  content: '/';
  margin: 0 13px 0 9px;
}

.pageHeading-crumbs a {
  color: #7a7a7a;
}

.pageHeading-crumbs a:hover {
  color: var(--primary-color);
  text-decoration: none;
}

.pageHeading-title {
  margin: 0 0 10px;
  font-size: 70px;
  font-weight: 800;
  line-height: 80px;
  letter-spacing: -2px;
  color: #000;
}

@media (max-width: 767px) {
  .pageHeading {
    margin-bottom: 16px;
    padding: 11px 0;
    background: #fff;
    box-shadow: none;
  }

  .pageHeading-crumbs {
    margin: 0 0 2px;
    font-size: 16px;
    font-weight: 400;
    letter-spacing: -0.44px;
    text-transform: none;
    color: #aeaeae;
  }

  .pageHeading-crumbs a {
    color: #aeaeae;
  }

  .pageHeading-title {
    font-size: 28px;
    font-weight: 400;
    line-height: 32px;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
}
</style>

<i18n>
{
  "ru": {
    "home": "Главная",
    "breadcrumbs": "Навигационная цепочка"
  },
  "en": {
    "home": "Home",
    "breadcrumbs": "Breadcrumbs"
  }
}
</i18n>
