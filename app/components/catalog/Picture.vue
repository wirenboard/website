<script setup lang="ts">
import type { CatalogPicture } from '#shared/types';

withDefaults(defineProps<{
  image: CatalogPicture;
  alt: string;
  loading?: 'lazy' | 'eager';
}>(), { loading: 'lazy' });
</script>

<template>
  <picture>
    <source v-if="image.srcset_webp" type="image/webp" :srcset="image.srcset_webp">
    <img :src="image.src" :srcset="image.srcset_jpg || undefined" :alt="alt" :loading="loading">
  </picture>
</template>
