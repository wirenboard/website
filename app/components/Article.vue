<script setup lang="ts">

// Pages bind a whole content document (v-bind="doc"); keep its other fields (id, stem, body…)
// out of the DOM.
defineOptions({ inheritAttrs: false });

// Inline rather than the imported Article type: the SFC compiler cannot read imported types in
// Nuxt 4's dev server ("No fs option provided to `compileScript`").
const props = defineProps<{ path: string; title: string; cover: string; url?: string; date: string; }>();
const { locale } = useI18n();
// the path of a document is the address of its page (/ru/solutions/<name>); url — an external page
const to = props.url || props.path;
</script>

<template>
  <NuxtLink :to="to" class="article">
    <NuxtImg
      :src="cover"
      class="article-cover"
      width="400"
      height="250"
      sizes="sm:100vw md:50vw lg:368px"
      format="webp"
      quality="80"
      loading="lazy"
      :alt="title"
    />
    <div>
      <h4 class="article-title">{{ title }}</h4>
      <time :datetime="date" class="article-date">
        {{ longDate(date, locale, { month: 'short' }) }}
      </time>
    </div>
  </NuxtLink>
</template>

<style scoped>
.article {
  text-decoration: none;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid var(--card-border-color);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: var(--card-shadow);
  transition: box-shadow 0.2s ease, transform 0.2s ease;

  @media (min-width: 460px) and (max-width: 940px) {
    flex-direction: row;
  }
}

.article:hover {
  box-shadow: var(--card-shadow-hover);
  transform: translateY(-2px);
}

.article:hover .article-title {
  color: var(--link-color);
}

.article-cover {
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  display: block;
  flex-shrink: 0;

  @media (min-width: 460px) and (max-width: 940px) {
    width: 220px;
    max-width: 220px;
    aspect-ratio: auto;
    min-height: 100%;
  }
}

.article > div {
  padding: 16px;
}

.article-title {
  margin: 0 0 8px;
  font-weight: bold;
  color: var(--heading-color);
  line-height: 1.35;
  transition: color 0.15s ease;
}

.article-date {
  font-size: 14px;
  color: var(--text-secondary-color);
}
</style>
