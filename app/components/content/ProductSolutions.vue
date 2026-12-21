<script setup lang="ts">
const { t, locale } = useI18n();
const localePath = useLocalePath();
const props = defineProps<{ data: string[]; }>();

const { data } = await useAsyncData(`product-solutions:${locale.value}:${props.data.join(',')}`, () => queryCollection('solutions')
  .where('path', 'IN', props.data.map(item => localizedContentPath(locale.value, `/solutions/${item}`)))
  .all()
  .then((rows) => sortByStem(rows.map(withFrontmatter))));
</script>

<template>
  <section class="productSolutions">
    <div class="productSolutions-list">
      <LazyArticle
        v-for="article in data"
        :key="article.path"
        hydrate-on-visible
        v-bind="article as any"
        sizes="460:100vw 941:220px 1025:480px 1280:370px"
      />
    </div>

    <div class="productSolutions-other">{{ t('additionalInfo') }} <NuxtLink :to="localePath('/solutions')">{{ t('solutionsPage') }}</NuxtLink>.</div>
  </section>
</template>

<style>
.productSolutions-list {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 32px;
  font-size: 18px;

  @media (max-width: 1024px) {
    grid-template-columns: 1fr 1fr;
  }

  @media (max-width: 940px) {
    grid-template-columns: 1fr;
  }
}

.productSolutions-other {
  font-size: 16px;
  margin-top: 36px;
}
</style>

<i18n>
{
  "ru": {
    "additionalInfo": "Рассказы о других проектах смотрите на странице",
    "solutionsPage": "Примеры использования"
  },
  "en": {
    "additionalInfo": "other projects are available on",
    "solutionsPage": "the Solutions page"
  }
}
</i18n>
