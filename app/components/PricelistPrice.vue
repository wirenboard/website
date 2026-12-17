<script lang="ts" setup>
import type { CatalogMoney } from '#shared/types';

const props = defineProps<{ money: CatalogMoney }>();

const { locale } = useI18n();
const price = computed(() => localPrice(props.money, locale.value));
</script>

<template>
  <span class="price">
    <template v-if="price.currency === 'EUR'">
      <span class="ruble">€</span><strong>{{ formatAmount(Math.abs(price.value), 'EUR') }}</strong>
    </template>
    <template v-else>
      <strong>{{ formatAmount(Math.abs(price.value), 'RUB') }}</strong>&nbsp;<span class="ruble">₽</span>
    </template>
  </span>
</template>
