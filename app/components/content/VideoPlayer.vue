<script setup lang="ts">
const props = defineProps<{
  url: string;
  className?: string;
  width?: number | string;
  height?: number;
  float?: 'right' | 'left';
  cover?: string;
  /** The video title: the alt of the cover. */
  title?: string;
}>();

const src = computed(() => {
  const url = new URL(props.url);
  const isYoutube = props.url.includes('youtube');
  const id = isYoutube
    ? url.searchParams.get('v')
    : url.pathname.split('/').at(-1);
  const start = url.searchParams.get('start');
  const source = reactive(new URL(isYoutube ? 'https://youtube.com' : 'https://peertube.wirenboard.com'));

  if (isYoutube) {
    source.pathname = 'embed/'
    const list = url.searchParams.get('list');
    if (list) {
      source.searchParams.append('list', list);
    }
  } else {
    if (url.pathname.includes('video-playlists')) {
      source.pathname = 'video-playlists/embed/'
    } else {
      source.pathname = 'videos/embed/'
    }
    source.searchParams.append('warningTitle', '0');
    source.searchParams.append('amp;p2p', '0');
  }
  source.pathname += id
  if (start) {
    source.searchParams.append('start', `${parseInt(start)}s`);
  }
  return source.href
});

const { t } = useI18n();

const width = Number.isInteger(props.width) ? `${(props.width || 500)}px` : props.width;
</script>

<template>
  <a
    v-if="cover"
    :href="url"
    target="_blank"
    class="videoPlayer-cover"
    :class="{ [className as string]: !!className, 'videoPlayer-floatRight': float === 'right', 'videoPlayer-floatLeft': float === 'left' }"
    :style="`${width ? `max-width: ${width}` : ''}`"
  >
    <svg class="videoPlayer-coverPlay" width="80" height="80" viewBox="0 0 512 512" fill="#222f3d">
      <path fill="currentColor" d="M448 256c0-106-86-192-192-192S64 150 64 256s86 192 192 192 192-86 192-192z" />
      <path d="M216.32 334.44l114.45-69.14a10.89 10.89 0 000-18.6l-114.45-69.14a10.78 10.78 0 00-16.32 9.31v138.26a10.78 10.78 0 0016.32 9.31z" />
    </svg>
    <NuxtImg
      :src="cover"
      class="videoPlayer videoPlayer-coverImage"
      :width="width || 500"
      :height="height || 280"
      :style="`${width ? `max-width: ${width || 500}px;` : ''}`"
      loading="lazy"
      :alt="title ?? ''"
    />
    <span v-if="!title" class="sr-only">{{ t('watch') }}</span>
    <span class="sr-only">{{ t('newTab') }}</span>
  </a>

  <iframe
    v-if="!cover"
    class="videoPlayer"
    :class="{ 'videoPlayer-floatRight': float === 'right', 'videoPlayer-floatLeft': float === 'left' }"
    :width="width || 500"
    :height="height || 280"
    :style="`${width ? `max-width: ${width}` : ''}`"
    :src="src"
    :title="title || t('video')"
    loading="lazy"
    frameborder="0"
    allowfullscreen
    referrerpolicy="strict-origin-when-cross-origin"
    sandbox="allow-same-origin allow-scripts allow-presentation allow-popups allow-forms"
  />
</template>

<style>
.videoPlayer {
  aspect-ratio: 16 / 9;
  border-radius: 12px;
}

.videoPlayer-floatLeft {
  float: left;
  margin-right: 12px;
  @media (max-width: 768px) {
    float: none;
    margin-right: 0;
  }
}

.videoPlayer-floatRight {
  float: right;
  margin-left: 12px;
  @media (max-width: 768px) {
    float: none;
    margin-left: 0;
  }
}

.videoPlayer-cover {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.videoPlayer-coverImage {
  width: 100%;
  object-fit: cover;
  object-position: center;
}

.videoPlayer-coverPlay {
  position: absolute;
  color: #fff;
  opacity: 0.8;
}

.videoPlayer-cover:hover .videoPlayer-coverPlay {
  color: var(--primary-color);
  fill: #fff;
  opacity: 0.9;
}
</style>

<i18n>
{
  "ru": {
    "watch": "Смотреть видео",
    "video": "Видео",
    "newTab": "(откроется в новой вкладке)"
  },
  "en": {
    "watch": "Watch the video",
    "video": "Video",
    "newTab": "(opens in a new tab)"
  }
}
</i18n>
