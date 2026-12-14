<script lang="ts" setup>
// content/index.md: the content navigator for local development.
const { data } = await useAsyncData('content:home', () => queryCollection('home').path('/').first());

useContentHead(data);
</script>

<template>
  <ContentRenderer v-if="data" :value="data" />
</template>
