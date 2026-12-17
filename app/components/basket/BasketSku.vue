<script setup lang="ts">
const props = defineProps<{
  sku: string;
}>();

const { t } = useI18n();
const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

const copy = async () => {
  try {
    await navigator.clipboard.writeText(props.sku);
  } catch {
    return;
  }
  copied.value = true;
  clearTimeout(timer);
  timer = setTimeout(() => (copied.value = false), 1500);
};

onScopeDispose(() => clearTimeout(timer));
</script>

<template>
  <span class="basket-sku">
    <button
      type="button"
      class="basket-sku-btn"
      :title="t('copy')"
      :aria-label="t('copyLabel', { sku })"
      @click="copy"
    >
      {{ t('sku', { sku }) }}
      <svg class="basket-sku-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" stroke="currentColor" />
        <path d="M10.5 3.5v-.5A1.5 1.5 0 0 0 9 1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5" stroke="currentColor" />
      </svg>
    </button>
    <span class="basket-sku-copied" aria-live="polite">{{ copied ? t('copied') : '' }}</span>
  </span>
</template>

<i18n>
{
  "ru": {
    "sku": "Артикул: {sku}",
    "copy": "Скопировать артикул",
    "copyLabel": "Артикул {sku}, скопировать",
    "copied": "Скопировано"
  },
  "en": {
    "sku": "SKU: {sku}",
    "copy": "Copy the SKU",
    "copyLabel": "SKU {sku}, copy",
    "copied": "Copied"
  }
}
</i18n>

<style>
.basket-sku {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  align-self: flex-start;
}

.basket-sku-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: none;
  background: none;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.4;
  color: var(--text-body-color, #4a4a4a);
  text-align: left;
  cursor: copy;
}

.basket-sku-icon {
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  opacity: 0;
  transition: opacity 0.15s ease;
}

.basket-sku-btn:hover,
.basket-sku-btn:focus-visible {
  color: var(--text-strong-color, #000);
}

.basket-sku-btn:hover .basket-sku-icon,
.basket-sku-btn:focus-visible .basket-sku-icon {
  opacity: 1;
}

.basket-sku-btn:focus-visible {
  outline: 2px solid var(--focus-color, #448500);
  outline-offset: 2px;
}

.basket-sku-copied {
  font-size: 13px;
  font-weight: 700;
  color: var(--primary-color-hover, #4d9900);
}

.basket-sku-copied:not(:empty) {
  margin-left: 8px;
}
</style>
