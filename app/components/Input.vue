<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  id: string;
  label?: string;
  autofocus?: boolean;
  type?: 'text' | 'number' | 'email';
  inputmode?: 'search' | 'text' | 'none' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal';
  autocomplete?: string;
  required?: boolean;
  disabled?: boolean;
  validator?: (value: string) => string;
  pattern?: string;
  title?: string;
  errorMessage?: string;
  size?: 'small' | 'default' | 'large';
}>();

const model = defineModel<string>();

const touched = ref(false);
const error = ref(false);
const inputRef = ref<HTMLInputElement | null>(null);

const validate = () => {
  touched.value = true;
  if (props.validator) {
    const msg = model.value ? props.validator(model.value) : '';
    if (inputRef.value) inputRef.value.setCustomValidity(msg);
    if (msg) {
      error.value = true;
      return;
    }
  }
  error.value = !!props.required && !model.value;
};

const hasError = computed(() => error.value || !!props.errorMessage);
</script>

<template>
  <div class="input-wrapper">
    <div class="input-box">
      <input
        v-if="!disabled"
        ref="inputRef"
        v-model="model"
        :type="type"
        placeholder=" "
        class="input"
        :class="{
          'input-filled': !!model,
          'input-error': hasError,
          'input-hasAction': !!$slots.action,
          'input-large': size === 'large',
          'input-small': size === 'small'
        }"
        :id="id"
        :autofocus="autofocus"
        :aria-invalid="hasError"
        :inputmode="inputmode"
        :required="required"
        :autocomplete="autocomplete"
        :pattern="pattern"
        :title="title"
        @blur="validate"
        @input="validate"
      />
      <div v-else class="input input-static" :class="{ 'input-large': size === 'large' }" :id="id">{{ model }}</div>

      <label v-if="label" class="input-label" :class="{ 'input-label--static': disabled }" :for="id">
        {{ label }}
        <span v-if="required" class="input-required">*</span>
      </label>
      <div v-if="$slots.action" class="input-action">
        <slot name="action" />
      </div>
    </div>
    <span v-if="errorMessage" class="input-errorMessage">{{ errorMessage }}</span>
  </div>
</template>

<style>
.input-wrapper {
  position: relative;
}

.input-box {
  position: relative;
}

.input {
  width: 100%;
  color: #000;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  border: 1px solid var(--border-color);
  padding: 26px 12px 8px;
  transition: background 0.2s, border 0.2s, outline-offset 0.2s;
  font-size: 24px;
  line-height: 24px;
  border-radius: 2px;
  outline-offset: 0;
}

.input:focus {
  outline: 2px solid var(--link-color);
  outline-offset: 3px;
}

.input-required {
  color: var(--danger-color);
}

.input-error {
  border-color: var(--danger-color);
}

.input-label {
  position: absolute;
  z-index: 1;
  top: 50%;
  transform: translateY(-50%);
  left: 12px;
  color: #ccc;
  font-size: 16px;
  font-weight: 500;
  transition: top 0.2s, font-weight 0.2s, font-size 0.2s, transform 0.2s;
}

.input:not(:placeholder-shown) + .input-label,
.input:focus + .input-label {
  top: 8px;
  transform: translateY(0);
  font-size: 14px;
}

.input-error + .input-label {
  color: var(--danger-color);
}

.input:disabled {
  background: var(--bg-secondary, #f5f5f5);
  color: #666;
  cursor: not-allowed;
}

.input:disabled + .input-label {
  color: #aaa;
}

.input-small {
  padding: 22px 12px 6px;
  font-size: 16px;
  line-height: 20px;
}

.input-small + .input-label {
  font-size: 15px;
}

.input-small:not(:placeholder-shown) + .input-label,
.input-small:focus + .input-label {
  top: 6px;
  font-size: 12px;
}

.input-large {
  padding-bottom: 18px;
}

.input-static.input-large {
  min-height: 74px;
}

.input-static {
  min-height: 64px;
  height: auto;
  white-space: normal;
  overflow-wrap: anywhere;
  background: var(--bg-secondary, #f5f5f5);
  color: #666;
  cursor: not-allowed;
}

.input-hasAction {
  padding-right: 112px;
}

.input-action {
  position: absolute;
  z-index: 1;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
}

.input-errorMessage {
  color: var(--danger-color);
  font-size: 13px;
  margin-top: 4px;
  display: block;
}

.input-label--static {
  top: 8px;
  font-size: 14px;
  color: #aaa;
}
</style>
