<script lang="ts" setup>
const { t, locale } = useI18n();

const { data } = await useLocalizedData('jobs');

useContentHead(data);

// Open vacancies: the partials in content/<locale>/jobs/_includes with `actual: true`.
const { data: vacancies } = await useAsyncData(`jobs:vacancies:${locale.value}`, async () => {
  const docs = await queryLocalizedSection('jobs', locale.value, { partials: true });
  return docs.filter((doc) => isPartialContent(doc) && doc.actual === true);
});
</script>

<template>
  <PageHeading v-if="data" :title="data.title" />
  <ContentRenderer v-if="data" :value="data" />

  <template v-if="vacancies?.length">
    <div v-for="article in vacancies" :key="article.path">
      <ContentRenderer :value="article" />
    </div>
  </template>
  <p v-else>{{ t('noVacancies') }}</p>
</template>

<i18n>
{
  "ru": {
    "noVacancies": "Сейчас у нас нет актуальных вакансий"
  },
  "en": {
    "noVacancies": "We don't have any current vacancies at the moment"
  }
}
</i18n>
