<script setup lang="ts">
defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<{
  path?: string;
  title: string;
  cover: string;
  url?: string;
  date: string;
  level?: 2 | 3 | 4;
  eager?: boolean;
  priority?: boolean;
  label?: string;
  sizes?: string;
  play?: boolean;
}>(), {
  level: 3,
  sizes: '460:100vw 941:220px 1101:340px 1280:270px',
});

const { t, locale } = useI18n();

const external = computed(() => {
  if (!props.url || !/^https?:\/\//.test(props.url)) return null;
  try {
    const host = new URL(props.url).hostname.replace(/^www\./, '');
    return host === 'wirenboard.com' ? null : host;
  } catch {
    return null;
  }
});
const to = computed(() => props.url || props.path || '');
</script>

<template>
  <NuxtLink
    :to="to"
    class="article"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener' : undefined"
  >
    <span v-if="play" class="article-play" aria-hidden="true" />
    <NuxtImg
      :src="cover"
      class="article-cover"
      width="400"
      height="250"
      :sizes="sizes"
      format="webp"
      quality="80"
      :loading="eager ? 'eager' : 'lazy'"
      :fetchpriority="priority ? 'high' : undefined"
      alt=""
    />
    <div class="article-body">
      <span v-if="label" class="article-label">{{ label }}</span>
      <component :is="`h${level}`" class="article-title">{{ title }}</component>
      <div class="article-meta">
        <time :datetime="date" class="article-date">{{ longDate(date, locale, { month: 'short' }) }}</time>
        <span v-if="external" class="article-source">
          {{ external }}<span class="visually-hidden">{{ t('newTab') }}</span>
        </span>
      </div>
    </div>
  </NuxtLink>
</template>

<style scoped>
.article {
  position: relative;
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

.article:focus-visible {
  /* the blue of links has too little contrast with white for a focus ring */
  outline: 3px solid var(--heading-color);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .article,
  .article-title {
    transition: none;
  }

  .article:hover {
    transform: none;
  }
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
  background: var(--gray-color);

  @media (min-width: 460px) and (max-width: 940px) {
    width: 220px;
    max-width: 220px;
    aspect-ratio: auto;
    min-height: 100%;
  }
}

.article-play {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  aspect-ratio: 16 / 10;
  pointer-events: none;

  @media (min-width: 460px) and (max-width: 940px) {
    width: 220px;
    height: 100%;
    aspect-ratio: auto;
  }
}

.article-play::before {
  content: '';
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: rgba(17, 24, 39, 0.75) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M9 7v10l8-5z'/%3E%3C/svg%3E") center / 28px no-repeat;
  transition: background-color 0.15s ease;
}

.article:hover .article-play::before {
  background-color: var(--primary-color);
}

.article-body {
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  gap: 8px;
  padding: 16px;
}

.article-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary-color);
  text-transform: uppercase;
  letter-spacing: 0.02em;
}

.article-title {
  margin: 0;
  font-size: 17px;
  font-weight: bold;
  color: var(--heading-color);
  line-height: 1.35;
  transition: color 0.15s ease;
}

.article-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 12px;
  margin-top: auto;
  font-size: 14px;
  color: var(--text-secondary-color);
}

.article-source {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.article-source::after {
  content: '';
  width: 12px;
  height: 12px;
  background: currentColor;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='none' stroke='%23000' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M12 6H7a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-5m-6 0l7.5-7.5M15 3h6v6'/%3E%3C/svg%3E") center / contain no-repeat;
}
</style>

<i18n>
{
  "ru": {
    "newTab": "(откроется в новой вкладке)"
  },
  "en": {
    "newTab": "(opens in a new tab)"
  }
}
</i18n>
