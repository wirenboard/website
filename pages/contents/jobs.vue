<script lang="ts" setup>
const { data } = await useLocalizedData('jobs');

useContentHead(data);
</script>

<template>
  <ContentRenderer>
    <ContentRendererMarkdown :value="data" />
  </ContentRenderer>
</template>
