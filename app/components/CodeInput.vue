<script setup lang="ts">
import InputOtp from 'primevue/inputotp';

const props = withDefaults(defineProps<{
  id: string;
  label: string;
  length?: number;
  disabled?: boolean;
  errorMessage?: string;
}>(), { length: 6, errorMessage: undefined });

const model = defineModel<string>({ default: '' });

const { t } = useI18n();
const labelId = computed(() => `${props.id}-label`);
</script>

<template>
  <div class="codeInput">
    <span :id="labelId" class="codeInput-label">{{ label }}</span>
    <InputOtp
      v-model="model"
      :length="length"
      integerOnly
      class="codeInput-cells"
      role="group"
      :aria-labelledby="labelId"
    >
      <template #default="{ events, index }">
        <input
          :id="index === 1 ? id : undefined"
          class="codeInput-cell"
          :class="{ 'codeInput-cell--error': !!errorMessage }"
          type="text"
          inputmode="numeric"
          :autocomplete="index === 1 ? 'one-time-code' : 'off'"
          :aria-label="t('digit', { n: index, total: length })"
          :aria-invalid="!!errorMessage"
          :value="model[index - 1] ?? ''"
          :disabled="disabled"
          v-on="events"
        >
      </template>
    </InputOtp>
    <span v-if="errorMessage" class="input-errorMessage">{{ errorMessage }}</span>
  </div>
</template>

<style scoped>
.codeInput {
  display: flex;
  flex-direction: column;
  align-self: stretch;
  gap: 8px;
}

.codeInput-label {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-secondary-color);
}

.codeInput-cells {
  display: flex;
  gap: 8px;
}

.codeInput-cell {
  flex: 1;
  min-width: 0;
  max-width: 56px;
  height: 56px;
  padding: 0;
  border: 1px solid var(--border-color);
  border-radius: 2px;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 24px;
  line-height: 24px;
  text-align: center;
  color: #000;
  background: #fff;
  outline-offset: 0;
  transition: border 0.2s, outline-offset 0.2s;
}

.codeInput-cell:focus {
  outline: 2px solid var(--link-color);
  outline-offset: 3px;
}

.codeInput-cell--error {
  border-color: var(--danger-color);
}

.codeInput-cell:disabled {
  background: #f5f5f5;
  color: #666;
}

@media (max-width: 374px) {
  .codeInput-cells {
    gap: 6px;
  }

  .codeInput-cell {
    height: 50px;
  }
}
</style>

<i18n>
{
  "ru": { "digit": "Цифра {n} из {total}" },
  "en": { "digit": "Digit {n} of {total}" }
}
</i18n>
