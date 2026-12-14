<script lang="ts" setup>
const { t, locale } = useI18n();

useHead({
  title: `${t('title')} — Wiren Board`,
});

const { data: list } = await useAsyncData('partners', async () =>
  sortLikeContent2(await queryLocalizedSection('partners', locale.value, { partials: true }), ['title', 'priority']));
</script>

<template>
  <div v-if="list?.length" class="partners">
    <template v-for="(partner, i) in list" :key="partner.path">
      <Partner v-bind="partner as any">
        <ContentRenderer :value="partner" />
      </Partner>

      <hr class="partners-separator" v-if="i !== list.length - 1" />
    </template>
  </div>
</template>

<style>
.partners {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.partners-separator {
  margin: 0;
}
</style>

<i18n>
{
  "ru": {
    "title": "Партнёры"
  },
  "en": {
    "title": "Partners"
  }
}
</i18n>
