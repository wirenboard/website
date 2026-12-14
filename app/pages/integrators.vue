<script lang="ts" setup>
import { districts } from '#shared/districts';
import { tags } from '#shared/integrator_tags';
import Select from '~/components/Select.vue';

const { t, locale } = useI18n();
const district = ref();
const tag = ref();
const visibleItems = ref<string[]>([]);

usePageSeo({
  title: t('title'),
  description: t('description'),
});

const mapCenter = computed(() => {
  return district.value
    ? districts[locale.value].find(item => item.value === district.value)?.coordinates as number[]
    : locale.value === 'ru' ? [55, 45] : [50, 52]
});

const { data: allData } = await useAsyncData(
  `all_integrators:${locale.value}`,
  async () => sortLikeContent2(await queryLocalizedSection('integrators', locale.value, { partials: true }), ['title', 'priority']),
  { watch: [locale] },
);

// Filtered here rather than by a new query: a query in the browser downloads the whole collection.
const data = computed(() => allData.value?.filter((item) =>
  (!district.value || item.district?.includes(district.value))
  && (!tag.value || item.tags?.includes(tag.value))) ?? null);

const actualDistricts = computed(() => {
  const districtsInList = [...new Set(data.value?.map((item) => item.district).flat())];
  return districts[locale.value].filter((district) => districtsInList.includes(district.value));
});

const actualTags = computed(() => {
  const tagsInList = [...new Set(allData.value?.map((item) => item.tags).flat())];
  return tags[locale.value].filter((tag) => tagsInList.includes(tag.name));
});

const onChangeMapItems = (items: string[]) => {
  visibleItems.value = items;
};

watch(data, (val) => {
  if (val) {
    visibleItems.value = val.map(i => i.id);
  }
}, { immediate: true });
</script>

<template>
  <PageHeading :title="t('title')" />
  <Map
    :items="data"
    :center="mapCenter"
    :zoom="district ? actualDistricts.find((item) => item.value === district)?.zoom as number : 3"
    @visibleItemsChange="onChangeMapItems"
  />
  <Select
    class="partners-filter"
    v-model="district"
    size="small"
    optionLabel="label"
    optionValue="value"
    :options="actualDistricts"
    :placeholder="t('chooseArea')"
  />

  <Select
    v-if="!!actualTags.length"
    class="partners-filter"
    size="small"
    v-model="tag"
    optionLabel="label"
    optionValue="name"
    :options="actualTags"
    :placeholder="t('tags')"
  />

  <div class="partners">
    <template v-if="data?.length">
      <template v-for="(partner, i) in data.filter(item => visibleItems.includes(item.id))" :key="partner.path">
        <Partner v-bind="partner as any">
          <ContentRenderer :value="partner" />
        </Partner>

        <hr class="partners-separator" v-if="i !== data.length - 1" />
      </template>
      <div v-if="!data.filter(item => visibleItems.includes(item.id)).length">
        {{ t('empty') }}
      </div>
    </template>
    <div v-else>
      {{ t('empty') }}
    </div>
  </div>
</template>

<style>
.partners {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 12px;
}

.partners-separator {
  margin: 0;
}

.partners-filter {
  margin: 16px 12px 0 0;
  min-width: 230px;
}
</style>

<i18n>
{
  "ru": {
    "title": "Компании-интеграторы",
    "description": "Компании-интеграторы, которые проектируют и внедряют системы автоматизации на оборудовании Wiren Board, — на карте по регионам и с контактами.",
    "chooseArea": "Регион",
    "tags": "Профиль организации",
    "empty": "В данной области пока нет компаний-интеграторов"
  },
  "en": {
    "title": "Integrators",
    "description": "Integrators that design and deploy automation systems based on Wiren Board equipment, on a map by region, with contacts.",
    "chooseArea": "Region",
    "tags": "Category",
    "empty": "There are no integrators in this area yet"
  }
}
</i18n>
