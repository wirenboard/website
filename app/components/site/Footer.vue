<script setup lang="ts">
import GithubIcon from '~/assets/icons/github.svg';
import LinkedinIcon from '~/assets/icons/linkedin.svg';
import LogoIcon from '~/assets/icons/logo.svg';
import MastercardIcon from '~/assets/icons/mastercard.svg';
import PeertubeIcon from '~/assets/icons/peertube.svg';
import TelegramIcon from '~/assets/icons/telegram.svg';
import VisaIcon from '~/assets/icons/visa.svg';

const { t, locale } = useI18n();
const { resolve } = useSiteLink();

const columns = computed(() => siteNavigation(locale.value, 'footer'));
const contacts = computed(() => siteContacts(locale.value));

const socialIcons = {
  telegram: TelegramIcon,
  github: GithubIcon,
  peertube: PeertubeIcon,
  linkedin: LinkedinIcon,
};

const year = new Date().getFullYear();
</script>

<template>
  <footer class="siteFooter">
    <div class="siteFooter-inner">
      <div class="siteFooter-row">
        <div class="siteFooter-company">
          <div class="siteFooter-copyright">&copy;&nbsp;2013&ndash;{{ year }} Wiren Board</div>
          <div class="siteFooter-contacts">
            <a :href="`mailto:${contacts.email}`">{{ contacts.email }}</a>
            <a v-for="phone in contacts.phones" :key="phone.href" :href="phone.href">{{ phone.label }}</a>
          </div>
          <ul class="siteFooter-socials">
            <li v-for="social in contacts.socials" :key="social.name">
              <a :href="social.href" target="_blank" rel="noopener" :aria-label="`Wiren Board ${social.label}`">
                <component :is="socialIcons[social.name]" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </div>

        <nav class="siteFooter-nav" :aria-label="t('footerMenu')">
          <div v-for="column in columns" :key="column.label" class="siteFooter-column">
            <NuxtLink :to="resolve(column.to)" class="siteFooter-title">{{ column.label }}</NuxtLink>
            <ul v-if="column.children?.length" class="siteFooter-links">
              <li v-for="child in column.children" :key="child.label">
                <NuxtLink :to="resolve(child.to)">{{ child.label }}</NuxtLink>
              </li>
            </ul>
          </div>
        </nav>
      </div>

      <div class="siteFooter-bottom">
        <div class="siteFooter-cards">
          <VisaIcon aria-hidden="true" />
          <MastercardIcon aria-hidden="true" />
        </div>
        <LogoIcon class="siteFooter-logo" aria-hidden="true" />
      </div>
    </div>
  </footer>
</template>

<style scoped>
.siteFooter {
  padding-top: 48px;
  background: #4a4a4a;
  font-size: 16px;
  line-height: 24px;
  color: #f7f7f7;
}

.siteFooter-inner {
  max-width: 1208px;
  margin: 0 auto;
  padding: 0 20px;
}

.siteFooter a {
  color: #f7f7f7;
  text-decoration: none;
  transition: color 0.2s linear;
}

.siteFooter a:hover {
  color: var(--primary-color);
}

.siteFooter-row {
  display: flex;
  gap: 32px;
  margin-bottom: 40px;
}

.siteFooter-company {
  flex: 0 0 180px;
}

.siteFooter-copyright {
  margin-bottom: 16px;
}

.siteFooter-contacts {
  display: flex;
  flex-direction: column;
}

.siteFooter-socials {
  display: flex;
  gap: 16px;
  margin: 20px 0 0;
  padding: 0;
  list-style: none;
}

.siteFooter-socials a {
  display: flex;
  color: #a0a0a0;
}

.siteFooter-socials svg {
  width: 32px;
  height: 32px;
}

/* One row of columns, as many as the menu has sections. */
.siteFooter-nav {
  display: grid;
  flex: 1;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 24px;
  font-size: 15px;
  line-height: 22px;
}

.siteFooter-title {
  display: block;
  margin-bottom: 16px;
  font-size: 15px;
  font-weight: 700;
  line-height: 20px;
  letter-spacing: 0.9px;
  text-transform: uppercase;
}

.siteFooter-links {
  margin: 0;
  padding: 0;
  list-style: none;
}

.siteFooter-links li + li {
  margin-top: 4px;
}

.siteFooter-bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 0;
  border-top: 4px solid #a0a0a0;
  color: #a0a0a0;
}

.siteFooter-cards {
  display: flex;
  gap: 24px;
}

.siteFooter-cards svg {
  width: 48px;
  height: 32px;
}

.siteFooter-logo {
  width: 128px;
  height: 32px;
}

@media (max-width: 1023px) {
  .siteFooter-row {
    flex-direction: column;
    gap: 40px;
  }

  .siteFooter-company {
    flex-basis: auto;
  }

  .siteFooter-nav {
    grid-auto-flow: row;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 32px 24px;
  }
}

/* As on the current site: on a phone the footer keeps only the contacts. */
@media (max-width: 767px) {
  .siteFooter {
    padding-top: 32px;
    text-align: center;
  }

  .siteFooter-nav {
    display: none;
  }

  .siteFooter-socials {
    justify-content: center;
  }

  .siteFooter-row {
    margin-bottom: 32px;
  }
}
</style>

<i18n>
{
  "ru": { "footerMenu": "Меню в подвале" },
  "en": { "footerMenu": "Footer menu" }
}
</i18n>
