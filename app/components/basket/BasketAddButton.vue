<script setup lang="ts">
defineProps<{
  busy: boolean;
}>();
</script>

<template>
  <button
    type="button"
    class="basketAdd"
    :class="{ basketAdd_adding: busy }"
    :aria-disabled="busy || undefined"
    :aria-busy="busy || undefined"
  >
    <span v-if="busy" class="basketAdd-spinner" aria-hidden="true"></span>
    <span class="basketAdd-label"><slot /></span>
  </button>
</template>

<style scoped>
.basketAdd {
  position: relative;
}

.basketAdd_adding {
  cursor: progress;
}

.basketAdd_adding .basketAdd-label {
  opacity: 0;
}

.basketAdd-spinner {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 20px;
  height: 20px;
  margin: -10px 0 0 -10px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: basketAdd-spin 0.7s linear infinite;
}

@keyframes basketAdd-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .basketAdd-spinner {
    animation-duration: 2s;
  }
}
</style>
