<!--
  The layout of every page: the site header with the menu, the page itself in <main> (which may
  start with <PageHeading>), the "any questions?" banner, the footer and the scroll-to-top button.
-->
<script setup lang="ts">
const { t } = useI18n();
</script>

<template>
  <div class="siteLayout">
    <!-- The first stop of the Tab key: past the menu of some 50 links straight to the page. -->
    <a href="#content" class="siteLayout-skip">{{ t('skipToContent') }}</a>
    <SiteHeader />
    <main id="content" class="siteLayout-main" tabindex="-1">
      <slot />
    </main>
    <SiteContactBanner />
    <SiteFooter />
    <ScrollTopButton />
  </div>
</template>

<style scoped>
.siteLayout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  /* bands as wide as the window (100vw counts the scrollbar too) do not scroll the page sideways;
     clip, unlike hidden, keeps sticky positioning working */
  overflow-x: clip;
}

.siteLayout-main {
  flex: 1;
  width: 100%;
  padding-bottom: 48px;
  /* below the fixed header when the skip link scrolls to it */
  scroll-margin-top: var(--app-bar-height);
}

.siteLayout-main:focus {
  outline: none;
}

/* Hidden until focused with the keyboard, then shown above the header. */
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
