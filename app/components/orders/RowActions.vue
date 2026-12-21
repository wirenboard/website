<script lang="ts" setup>
import vTooltip from 'primevue/tooltip';
import CartAdd from '~/assets/icons/cart-add.svg';
import Document from '~/assets/icons/document.svg';
import Close from '~/assets/icons/close.svg';
import type { UserOrder } from '#shared/types';

defineProps<{
  order: UserOrder;
  repeatingId: number | null;
  cancelingId: number | null;
  updId: number | null;
}>();

const emit = defineEmits<{
  repeat: [id: number];
  cancel: [order: UserOrder];
  upd: [order: UserOrder];
}>();

const { t } = useI18n();
</script>

<template>
  <div class="orders-actions">
    <button
      v-tooltip.top="t('buttonRepeat')"
      type="button"
      class="orders-action orders-action-icon"
      :disabled="repeatingId === order.id"
      :aria-label="t('buttonRepeat')"
      @click="emit('repeat', order.id)"
    ><CartAdd /></button>
    <button
      v-if="order.can_upd"
      v-tooltip.top="t('buttonUpd')"
      type="button"
      class="orders-action orders-action-icon orders-action-upd"
      :disabled="updId === order.id"
      :aria-label="t('buttonUpd')"
      @click="emit('upd', order)"
    ><Document :filled="true" /></button>
    <button
      v-if="order.can_cancel"
      v-tooltip.top="t('buttonCancel')"
      type="button"
      class="orders-action orders-action-icon orders-action-cancel"
      :disabled="cancelingId === order.id"
      :aria-label="t('buttonCancel')"
      @click="emit('cancel', order)"
    ><Close /></button>
  </div>
</template>

<style>
.orders-actions {
  display: flex;
  flex-wrap: nowrap;
  gap: 12px;
}

.orders-action {
  flex-shrink: 0;
  white-space: nowrap;
  border: 0;
  background: none;
  color: var(--link-color);
  cursor: pointer;
  padding: 0;
  font-size: 14px;
  font-family: 'Plumb', 'Plumb Fallback', sans-serif;
}

.orders-action-icon {
  display: inline-flex;
  align-items: center;
}

.orders-action-icon svg {
  width: 17px;
  height: 17px;
}

.orders-action:hover:not(:disabled) {
  text-decoration: underline;
}

.orders-action-icon:hover:not(:disabled) {
  text-decoration: none;
  opacity: 0.75;
}

.orders-action:disabled {
  opacity: 0.5;
  cursor: default;
}

.orders-action-cancel {
  color: var(--danger-color);
}
</style>

<i18n>
{
  "ru": {
    "buttonRepeat": "Положить товары заказа в корзину",
    "buttonUpd": "УПД",
    "buttonCancel": "Отменить"
  },
  "en": {
    "buttonRepeat": "Add order items to cart",
    "buttonUpd": "Document",
    "buttonCancel": "Cancel"
  }
}
</i18n>
