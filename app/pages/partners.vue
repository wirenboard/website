<script lang="ts" setup>
const { t, locale } = useI18n();

usePageSeo({
  title: t('title'),
  description: t('description'),
});

const { data: list } = await useAsyncData(`partners:${locale.value}`, async () =>
  sortLikeContent2(await queryLocalizedSection('partners', locale.value, { partials: true }), ['title', 'priority']));
</script>

<template>
  <PageHeading :title="t('title')" />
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
    "title": "Партнёры",
    "description": "Партнёры Wiren Board: разработчики программного обеспечения и устройств, которые работают с контроллерами Wiren Board."
  },
  "en": {
    "title": "Partners",
    "description": "Wiren Board partners: developers of software and devices that work with Wiren Board controllers."
  }
}
</i18n>
