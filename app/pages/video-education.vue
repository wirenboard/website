<script lang="ts" setup>
import VideoGallery from '~/components/content/VideoGallery.vue';
import type { Video } from '#shared/types';

const { t, locale } = useI18n();
const route = useRoute();

usePageSeo({
  title: t('title'),
  description: t('description'),
});

const { data: description } = await useLocalizedData('pages/video-education');
const { data } = await useAsyncData(`video-education:${locale.value}`, () => queryLocalizedSection('video-education', locale.value, { partials: true }));

defineOptions({
  name: 'VideoEducation',
});

if (!data.value?.length) {
  throw createError({
    statusCode: 404,
    statusMessage: `Page not found: ${route.path}`,
  });
}
</script>

<template>
  <PageHeading :title="t('title')" />
  <div id="video-education" class="videoEducation">
    <ContentRenderer v-if="description" :value="description" />

    <VideoGallery :data="data?.map(video => [video.url, video.title, video.cover, video.chapters]) as Video[]" view="list" />
  </div>
</template>

<style>
.videoEducation h2 a {
  color: var(--text-color);
  text-decoration: none;
  cursor: text;
}
</style>

<i18n>
{
  "ru": {
    "title": "Обучающие видео",
    "description": "Обучающие видео по контроллерам Wiren Board: от устройства контроллера и веб-интерфейса до правил автоматизации и интеграций."
  },
  "en": {
    "title": "Educational videos",
    "description": "Educational videos on Wiren Board controllers: from the hardware and web interface to automation rules and integrations."
  }
}
</i18n>
