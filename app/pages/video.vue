<script lang="ts" setup>
import { videoCategories } from '#shared/video_categories';

const { t, locale } = useI18n();
const route = useRoute();

usePageSeo({
  title: t('title'),
  description: t('description'),
});

const { data } = await useAsyncData(
  `video:${locale.value}`,
  () => queryLocalizedSection('video', locale.value, { withoutBody: true }).then(toArticleCards),
);

if (!data.value?.length) {
  throw createError({
    statusCode: 404,
    statusMessage: `Page not found: ${route.path}`,
  });
}
</script>

<template>
  <PageHeading :title="t('title')" />
  <div class="page-content">
    <ContentListing :items="data!" :categories="videoCategories" video />
  </div>
</template>

<i18n>
{
  "ru": {
    "title": "Видео",
    "description": "Видео о контроллерах и устройствах Wiren Board: обзоры, инструкции и примеры использования."
  },
  "en": {
    "title": "Video",
    "description": "Videos about Wiren Board controllers and devices: reviews, how-tos and use cases."
  }
}
</i18n>
