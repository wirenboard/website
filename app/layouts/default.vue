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
  left: 50%;
  z-index: 300;
  padding: 8px 16px;
  border-radius: 4px;
  /* a darker shade of --primary-color: white text on the brand green is not readable enough */
  background: #448500;
  box-shadow: 0 2px 8px rgb(0 0 0 / 25%);
  font-size: 16px;
  font-weight: 700;
  line-height: 24px;
  color: #fff;
  text-decoration: none;
  white-space: nowrap;
  transform: translate(-50%, -200%);
}

.siteLayout-skip:focus {
  outline: 2px solid #fff;
  outline-offset: -4px;
  transform: translateX(-50%);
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
