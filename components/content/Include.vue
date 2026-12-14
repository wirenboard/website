<script setup lang="ts">
import { isMinimarkTree, walkMinimark, type MinimarkElement } from '~/common/minimark';

const props = defineProps<{ path: string; withSeparator?: string; }>();
const { locale } = useI18n();

const { data } = await useLocalizedData(props.path);

// Directory of the included document inside the locale: /catalog/includes
const docPath = data.value!.path.replace(/^\/[^/]+/, '');
const includePath = docPath.substring(0, docPath.lastIndexOf('/'));

// includes can contain images and it's url is incorrect, because photo component didn't know about include
const updateImagePath = ([tag, attrs]: MinimarkElement) => {
  if (tag === 'photo') {
    const src = attrs.src.replace(/^(?:[^/]+\/)?(?:catalog|articles|integrators|jobs|partners|solutions|video)\//, '');

    // check is it contains included path to prevent reassign url on rehydration
    if (!attrs.src.includes(includePath)) {
      attrs.src = `${locale.value}${includePath}/${src}`;
    }
  }
};

if (isMinimarkTree(data.value?.body)) {
  walkMinimark(data.value.body.value, updateImagePath);
}
</script>

<template>
  <div class="include" :class="{'include-withSeparator': withSeparator === 'true'}">
    <ContentRenderer v-if="data" :value="data" />
  </div>
</template>

<style>
.include-withSeparator {
  border-bottom: 1px solid var(--border-color);
}
</style>
