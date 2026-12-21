<script setup lang="ts">
const props = withDefaults(defineProps<{
  modelValue: number;
  decreaseLabel: string;
  increaseLabel: string;
  inputLabel: string;
  min?: number;
  max?: number;
  describedBy?: string;
}>(), { min: 0, max: undefined, describedBy: undefined });

const emit = defineEmits<{
  increment: [delta: number];
  'update:modelValue': [value: number];
}>();

const atMin = computed(() => props.modelValue <= props.min);
const atMax = computed(() => props.max !== undefined && props.modelValue >= props.max);

// aria-disabled, not disabled: a button disabled under the focus drops it to <body>
const step = (delta: number) => {
  if (!(delta < 0 ? atMin.value : atMax.value)) emit('increment', delta);
};
</script>

<template>
  <span class="number-input">
    <button
      type="button"
      class="number-input-btn"
      :aria-label="decreaseLabel"
      :aria-disabled="atMin || undefined"
      :aria-describedby="describedBy"
      @click="step(-1)"
    >−</button>
    <input
      type="number"
      class="number-input-field"
      :min="props.min"
      :max="props.max"
      :aria-describedby="describedBy"
      :aria-label="inputLabel"
      :value="modelValue"
      @change="$emit('update:modelValue', Number(($event.target as HTMLInputElement).value))"
    >
    <button
      type="button"
      class="number-input-btn"
      :aria-label="increaseLabel"
      :aria-disabled="atMax || undefined"
      :aria-describedby="describedBy"
      @click="step(1)"
    >+</button>
  </span>
</template>

<style>
.number-input {
  display: flex;
  align-items: center;
  gap: 4px;
}

.number-input-btn {
  width: 28px;
  height: 28px;
  border: 1px solid var(--border-color, #dcdcdc);
  border-radius: 50%;
  background: #fff;
  color: var(--text-strong-color, #000);
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.number-input-btn:hover:not([aria-disabled="true"]) {
  border-color: var(--primary-color, #5cb300);
  background: var(--primary-color, #5cb300);
  color: #fff;
}

.number-input-btn[aria-disabled="true"] {
  opacity: 0.4;
  cursor: default;
}

.number-input-field {
  width: 40px;
  height: 28px;
  border: 1px solid var(--border-color, #dcdcdc);
  border-radius: 4px;
  text-align: center;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 15px;
}

.number-input-field::-webkit-outer-spin-button,
.number-input-field::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.number-input-btn:focus-visible,
.number-input-field:focus-visible {
  outline: 2px solid var(--focus-color, var(--primary-color, #5cb300));
  outline-offset: 2px;
}
</style>
