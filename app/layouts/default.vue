<script setup lang="ts">
const { t } = useI18n();
</script>

<template>
  <div class="siteLayout">
    <a href="#content" class="siteLayout-skip">{{ t('skipToContent') }}</a>
    <SiteHeader />
    <main id="content" class="siteLayout-main" tabindex="-1">
      <slot />
    </main>
    <LazySiteContactBanner hydrate-on-visible />
    <LazySiteFooter hydrate-on-visible />
    <LazyScrollTopButton hydrate-on-idle />
  </div>
</template>

<style scoped>
.siteLayout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow-x: clip;
}

.siteLayout-main {
  flex: 1;
  width: 100%;
  padding-bottom: 48px;
  scroll-margin-top: var(--app-bar-height);
}

.siteLayout-main:focus {
  outline: none;
}

.siteLayout-skip {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 300;
  padding: 8px 16px;
  border-radius: 4px;
  background: #fff;
  box-shadow: 0 0 8px #ccc;
  font-size: 16px;
  font-weight: 700;
  line-height: 24px;
  color: var(--site-text-color);
  text-decoration: none;
  transform: translateY(-200%);
}

.siteLayout-skip:focus {
  transform: none;
}
</style>

<i18n>
{
  "ru": {
    "skipToContent": "Перейти к содержимому"
  },
  "en": {
    "skipToContent": "Skip to content"
  }
}
</i18n>
