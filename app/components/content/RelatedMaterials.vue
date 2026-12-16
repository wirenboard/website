<script setup lang="ts">
// kind: what the page is, for the links of "More": other pages of its own kind come first
const props = withDefaults(defineProps<{ hideTitle?: boolean; kind?: 'solution' | 'article' }>(), {
  kind: 'solution',
});
const { t, locale } = useI18n();

const moreLinks = computed(() => {
  const articles = { to: `/${locale.value}/articles` };
  const solutions = { to: `/${locale.value}/solutions` };
  return props.kind === 'article'
    ? [{ ...articles, label: t('otherArticles') }, { ...solutions, label: t('caseStudies') }]
    : [{ ...solutions, label: t('otherCaseStudies') }, { ...articles, label: t('articles') }];
});
</script>

<template>
  <div class="related-materials">
    <div class="related-materials-title">{{ t('title') }}</div>
    <div class="related-materials-content">
      <slot name="default" />
    </div>
    <div class="related-materials-more">
      <div v-if="!hideTitle" class="related-materials-subtitle">{{ t('more') }}</div>
      <ul>
        <li v-for="link in moreLinks" :key="link.to"><NuxtLink :to="link.to">{{ link.label }}</NuxtLink></li>
      </ul>
    </div>
  </div>
</template>

<i18n>
{
  "ru": {
    "title": "Дополнительные материалы",
    "more": "Прочее",
    "otherCaseStudies": "Примеры других внедрений",
    "articles": "Статьи о подборе оборудования и рассказы пользователей",
    "otherArticles": "Другие статьи о подборе оборудования",
    "caseStudies": "Примеры внедрений"
  },
  "en": {
    "title": "Additional Materials",
    "more": "More",
    "otherCaseStudies": "More case studies",
    "articles": "Articles about equipment and user stories",
    "otherArticles": "More articles about choosing equipment",
    "caseStudies": "Case studies"
  }
}
</i18n>

<style>
.related-materials {
  margin-top: 36px;
  padding: 16px;
  background: var(--gray-color);
  border: 1px solid var(--border-color);
  border-radius: 8px;
}

.related-materials-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--heading-color);
  margin-bottom: 12px;
}

.related-materials-content ul,
.related-materials-more ul {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.related-materials-content li,
.related-materials-more li {
  padding: 0;
}

.related-materials-content li a,
.related-materials-more li a {
  color: var(--link-color);
  text-decoration: none;
  font-size: 16px;
  transition: opacity 0.15s;
}

.related-materials-content li a:hover,
.related-materials-more li a:hover {
  opacity: 0.8;
  text-decoration: underline;
}

.related-materials-content p {
  display: none;
}

.related-materials-content + .related-materials-more {
  margin-top: 14px;
}

.related-materials-subtitle {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary-color);
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
</style>
