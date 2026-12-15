<script setup lang="ts">
const props = defineProps<{ href?: string; target?: string; rel?: string }>();

const sitePath = computed(() => contentLinkPath(props.href ?? ''));
</script>

<template>
  <NuxtLink v-if="sitePath" :to="sitePath" :target="target" :rel="rel">
    <slot />
  </NuxtLink>
  <!-- not a page of this app: the server resolves it (/pages/… redirects, the shop's catalog) -->
  <a v-else :href="href" :target="target" :rel="rel">
    <slot />
  </a>
</template>
