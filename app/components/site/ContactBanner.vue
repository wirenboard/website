<script setup lang="ts">
const { t } = useI18n();
const localePath = useLocalePath();
</script>

<template>
  <section class="contactBanner">
    {{ t('question') }}
    <NuxtLink :to="localePath('/contacts')">{{ t('contactUs') }}</NuxtLink>
  </section>
</template>

<style scoped>
.contactBanner {
  padding: 72px 20px;
  background: var(--gray-color);
  font-size: 40px;
  line-height: 56px;
  text-align: center;
  color: #000;
}

.contactBanner a {
  color: var(--link-color);
  text-decoration: none;
}

.contactBanner a:hover {
  text-decoration: underline;
}

@media (max-width: 767px) {
  .contactBanner {
    padding: 32px 20px;
    font-size: 23px;
    line-height: 40px;
  }
}

@media (max-width: 339px) {
  .contactBanner {
    font-size: 18px;
    line-height: 32px;
  }
}
</style>

<i18n>
{
  "ru": {
    "question": "Остались вопросы?",
    "contactUs": "Свяжитесь с нами."
  },
  "en": {
    "question": "Any questions?",
    "contactUs": "Please contact us."
  }
}
</i18n>
