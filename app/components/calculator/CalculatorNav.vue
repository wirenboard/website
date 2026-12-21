<script setup lang="ts">
import type { Category } from '~/composables/useCalculatorCategories';

defineProps<{
  categories: Category[];
  activeCategoryId: string | null;
}>();

const { t } = useI18n();

function showBadge(category: Category): boolean {
  if (category.multi) {
    return category.selectedCount > 0;
  }
  if (category.kind === 'component') {
    return category.selectedItemName !== null;
  }
  return category.isModified;
}

function ariaLabel(category: Category): string {
  if (category.multi) {
    return category.selectedCount > 0
      ? `${category.name}, ${t('selectedCount', { count: category.selectedCount })}`
      : category.name;
  }
  if (category.selectedItemName) {
    return `${category.name}: ${category.selectedItemName}`;
  }
  return category.name;
}

const emit = defineEmits<{
  select: [id: string];
}>();

function handleKeydown(event: KeyboardEvent, categories: Category[], index: number) {
  const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight';
  const backward = event.key === 'ArrowUp' || event.key === 'ArrowLeft';
  if (!forward && !backward) {
    return;
  }
  event.preventDefault();

  const nextIndex = (index + (forward ? 1 : -1) + categories.length) % categories.length;
  const next = categories[nextIndex]!;
  emit('select', next.id);
  nextTick(() => {
    document.getElementById(`calculator-tab-${next.id}`)?.focus();
  });
}
</script>

<template>
  <nav class="calculator-nav" role="tablist" :aria-label="t('tabs')">
    <button
      v-for="(c, index) in categories"
      :key="c.id"
      :id="`calculator-tab-${c.id}`"
      type="button"
      role="tab"
      :aria-selected="c.id === activeCategoryId"
      :aria-controls="`calculator-panel-${c.id}`"
      :aria-label="ariaLabel(c)"
      :tabindex="c.id === activeCategoryId ? 0 : -1"
      class="calculator-nav-item"
      :class="{ 'calculator-nav-item_active': c.id === activeCategoryId }"
      @click="$emit('select', c.id)"
      @keydown="handleKeydown($event, categories, index)"
    >
      <span class="calculator-nav-item-name">{{ c.name }}</span>
      <span
        v-if="showBadge(c)"
        class="calculator-nav-item-badge"
        :class="{ 'calculator-nav-item-badge_check': !c.multi }"
        aria-hidden="true"
      >
        <svg v-if="!c.multi" class="calculator-nav-item-badge-icon" viewBox="0 0 16 16" fill="none">
          <path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <template v-else>{{ c.selectedCount }}</template>
      </span>
    </button>
  </nav>
</template>

<i18n>
{
  "ru": {
    "tabs": "Опции и оборудование",
    "selectedCount": "выбрано: {count}"
  },
  "en": {
    "tabs": "Options and accessories",
    "selectedCount": "selected: {count}"
  }
}
</i18n>

<style>
.calculator-nav {
  flex: 0 0 280px;
  margin-right: 32px;
  overflow-y: auto;
  padding: 12px 0;
  border-right: 1px solid var(--border-color, #dcdcdc);
  display: flex;
  flex-direction: column;
}

.calculator-nav-item {
  position: relative;
  box-sizing: border-box;
  display: block;
  text-align: left;
  border: none;
  border-radius: 10px;
  background: var(--gray-color, #f7f7f7);
  cursor: pointer;
  padding: 12px 16px;
  margin: 0 8px 4px;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
  font-size: 16px;
  line-height: 1.3;
  color: var(--text-strong-color, #000);
  transition: background 0.15s ease, color 0.15s ease;
}

.calculator-nav-item-badge {
  position: absolute;
  top: -9px;
  right: -8px;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 10px;
  border: 2px solid #fff;
  background: var(--primary-color, #5cb300);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
}

.calculator-nav-item-badge_check {
  width: 20px;
  padding: 0;
}

.calculator-nav-item-badge-icon {
  width: 9px;
  height: 9px;
  color: #fff;
}

.calculator-nav-item:hover:not(.calculator-nav-item_active) {
  background: #ececec;
}

.calculator-nav-item_active {
  background: #eaf5de;
  color: var(--primary-color, #5cb300);
  font-weight: 700;
}

.calculator-nav-item:focus-visible {
  outline: 2px solid var(--focus-color, #448500);
  outline-offset: 2px;
}
</style>
