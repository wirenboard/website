<script setup lang="ts">
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import type { PhotoLink } from '#shared/types';

const props = defineProps<{ data: PhotoLink[]; }>();
const { locale } = useI18n();
const maxColumns = Math.min(props.data.length, 4);
</script>

<template>
  <div class="linkGallery-container" :class="`linkGallery--max${maxColumns}`">
    <a v-for="([link, src, caption, date], i) in data" :href="link" class="linkGallery-link" :key="i">
      <NuxtImg
        :src="getImageUrl(src)"
        class="linkGallery-photo"
        loading="lazy"
        :alt="caption"
      />
      <div>
        <div class="linkGallery-title">{{ caption }}</div>
        <time v-if="date" :datetime="date" class="linkGallery-date">
          {{ locale === 'ru' ? dayjs(date).locale('ru').format('D MMMM YYYY') : dayjs(date).format('MMM D, YYYY') }}
        </time>
      </div>
    </a>
  </div>
</template>

<style scoped>
.linkGallery-container {
  gap: 12px;
  max-width: 100%;
  clear: both;
  display: grid;
  grid-template-columns: repeat(var(--link-gallery-columns), 1fr);
  width: 100%;
  --link-gallery-columns: 4;
}

@media (max-width: 799px) { .linkGallery-container { --link-gallery-columns: 3; } }
@media (max-width: 599px) { .linkGallery-container { --link-gallery-columns: 2; } }
@media (max-width: 459px) { .linkGallery-container { --link-gallery-columns: 1; } }

@media (min-width: 460px) { .linkGallery--max1 { --link-gallery-columns: 1; } }
@media (min-width: 600px) { .linkGallery--max2 { --link-gallery-columns: 2; } }
@media (min-width: 800px) { .linkGallery--max3 { --link-gallery-columns: 3; } }

.linkGallery-link {
  text-decoration: none;
  display: flex;
  flex-direction: column;
}

.linkGallery-link:focus {
  outline: none;
}

.linkGallery-link:focus .linkGallery-title,
.linkGallery-link:hover .linkGallery-title {
  color: var(--link-color);
}

.linkGallery-photo {
  width: 100%;
  height: 160px;
  border-radius: 12px;
  text-decoration: none;
  object-fit: cover;
  border: 1px solid var(--image-border-color);
  min-height: 125px;
  flex-shrink: 0;

  @media (min-width: 400px) and (max-width: 940px) {
    width: 100%;
    max-width: 220px;
    height: 100%;
    max-height: 126px;
  }

  @media (max-width: 460px) {
    width: 100%;
    height: 160px;
  }
}

.linkGallery-title {
  margin: 6px 0 12px;
  color: var(--text-color);
}

.linkGallery-date {
  font-size: 16px;
  color: var(--text-color);
}
</style>
