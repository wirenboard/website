<script setup lang="ts">
import ArrowDownIcon from '~/assets/icons/arrow-down-b.svg';
import ArrowRightIcon from '~/assets/icons/arrow-right-b.svg';

const isVisible = ref(false);

const showHiddenContent = () => {
  isVisible.value = !isVisible.value;
};
</script>

<template>
  <div class="spoiler">
    <div class="spoiler-summary" @click="showHiddenContent">
      <ArrowDownIcon v-if="isVisible" class="spoiler-icon" />
      <ArrowRightIcon v-else class="spoiler-icon" />
      <slot name="summary" />
    </div>
    <div v-show="isVisible">
      <slot name="content" />
    </div>
  </div>
</template>

<style>
.spoiler-summary {
  color: var(--link-color);
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  cursor: pointer;
  user-select: none;
  margin-bottom: 6px;
}

.spoiler-summary p {
  margin: 0;
}

.spoiler-icon {
  font-size: 15px;
}
</style>
