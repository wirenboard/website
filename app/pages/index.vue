<script lang="ts" setup>
// content/index.md: the content navigator for local development.
const { data } = await useAsyncData('content:home', () => queryCollection('home').path('/').first());

const { t } = useI18n();

// Until the real home page is here, this one is a list of links for local development: kept out of
// search results. The description is that of the current site's home, for link previews.
usePageSeo({ description: t('description'), noindex: true });
</script>

<template>
  <ContentRenderer v-if="data" :value="data" />
</template>

<i18n>
{
  "ru": {
    "description": "Wiren Board — оборудование и программное обеспечение для автоматизации, диспетчеризации и мониторинга. Программируемые контроллеры, модули ввода-вывода и датчики."
  },
  "en": {
    "description": "Wiren Board — hardware and software for automation, dispatching and monitoring. Programmable controllers, I/O modules and sensors."
  }
}
</i18n>
