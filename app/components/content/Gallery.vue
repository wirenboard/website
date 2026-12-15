<script setup lang="ts">
import Photo from './Photo.vue';

const props = withDefaults(defineProps<{ data: ([string, string?])[]; withBorder?: boolean; maxColumns?: number; }>(), {
  maxColumns: 5,
});
const photos = ref();
const openedPhoto = ref(null);
const maxColumns = Math.min(props.data.length, props.maxColumns);

const susbscribeKeyPress = debounce(function({ keyCode }) {
  if (!openedPhoto.value) {
     return;
  }
  const currentPhoto = photos.value?.find((item: any) => item.photo.$attrSelector === openedPhoto.value);
  const openPhotoByIndex = (index: number) => {
     photos.value[index].photo.$el.querySelector('button').click();
  };

  const LEFT_ARROW = 37;
  const RIGHT_ARROW = 39;
  if (keyCode === LEFT_ARROW) {
     const index = photos.value.indexOf(currentPhoto) === 0 ? photos.value.length - 1 : photos.value.indexOf(currentPhoto) - 1;
     currentPhoto?.photo.hidePreview();
     openPhotoByIndex(index);
  }

  if (keyCode === RIGHT_ARROW) {
     const index = photos.value.indexOf(currentPhoto) === photos.value.length - 1 ? 0 : photos.value.indexOf(currentPhoto) + 1;
     currentPhoto?.photo.hidePreview();
     openPhotoByIndex(index);
  }
}, 500, true);

watch(openedPhoto, () => {
   if (openedPhoto.value) {
      document.addEventListener('keyup', susbscribeKeyPress, false);
   } else {
      document.removeEventListener('keyup', susbscribeKeyPress, false);
   }
});
</script>

<template>
  <!-- columns by media queries, not by window width in JS: the server renders the same grid -->
  <div class="gallery" :class="`gallery--max${maxColumns}`">
    <Photo
       v-for="([src, caption], i) in data"
       ref="photos"
       :src="getImageUrl(src)"
       :caption="caption"
       :height="300"
       :withBorder="withBorder"
       previewPreset="fullWidthGalleryPreview"
       isGallery
       :key="i"
       @open-photo="(openedPhotoAttr) => openedPhoto = openedPhotoAttr"
       @open-other-photo="(keyCode) => susbscribeKeyPress({ keyCode })"
    />
  </div>
</template>

<style scoped>
.gallery {
  gap: 0 12px;
  max-width: 100%;
  clear: both;
  display: grid;
  grid-template-columns: repeat(var(--gallery-columns), 1fr);
  width: 100%;
  --gallery-columns: 5;
}

@media (max-width: 959px) { .gallery { --gallery-columns: 4; } }
@media (max-width: 799px) { .gallery { --gallery-columns: 3; } }
@media (max-width: 599px) { .gallery { --gallery-columns: 2; } }
@media (max-width: 459px) { .gallery { --gallery-columns: 1; } }

/* a gallery of fewer photos or with a smaller maxColumns, from the width where it would get more */
@media (min-width: 460px) { .gallery--max1 { --gallery-columns: 1; } }
@media (min-width: 600px) { .gallery--max2 { --gallery-columns: 2; } }
@media (min-width: 800px) { .gallery--max3 { --gallery-columns: 3; } }
@media (min-width: 960px) { .gallery--max4 { --gallery-columns: 4; } }

body:has(div[role="dialog"][data-pc-section="mask"]) {
  overflow: hidden !important;
  scrollbar-gutter: stable;
}
</style>
