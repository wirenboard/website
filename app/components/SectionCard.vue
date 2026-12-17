<script setup lang="ts">
defineProps<{ title?: string }>();
</script>

<template>
  <fieldset class="sectionCard">
    <legend v-if="title">{{ title }}</legend>
    <slot />
  </fieldset>
</template>

<style scoped>
.sectionCard {
  min-width: 0;
  margin: 0;
  padding: 20px 32px 28px;
  border: 1px solid var(--card-border-color);
  border-radius: 8px;
  background: #fff;
  box-shadow: var(--card-shadow);
}

.sectionCard > :deep(legend) {
  margin-left: -8px;
  padding: 0 8px;
  font-size: 22px;
  font-weight: 500;
  line-height: 1em;
  text-align: left;
  text-transform: uppercase;
  color: var(--heading-color);
}

@media (max-width: 767px) {
  .sectionCard {
    padding: 16px 20px 20px;
  }
}
</style>
