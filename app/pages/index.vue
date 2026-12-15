<script lang="ts" setup>
import type { NewsListItem } from '#shared/types';
import { fetchNewsPage, useNewsList } from '~/api/news';

// The home page, as on the current wirenboard.com: the carousel of devices, the latest news, the
// company in figures and a few words about it. The "any questions?" banner comes from the layout.
const NEWS_COUNT = 3;
const FOUNDED = 2013;

// "Show more" adds this many pages of NEWS_COUNT: 6 news a click after the first 3, as on the old site.
const MORE_PAGES = 2;

const { t, locale } = useI18n();
const localePath = useLocalePath();

// Without the shop the home goes without news rather than not at all.
const { data: news } = await useNewsList(1, NEWS_COUNT);

// The news "show more" added, in the page itself (the API pages by NEWS_COUNT, it has no offset).
const moreNews = ref<NewsListItem[]>([]);
const loadedPages = ref(1);
const loadingMore = ref(false);
const pageCount = computed(() => news.value?.pagination.pageCount ?? 1);
const newsItems = computed(() => [...(news.value?.items.slice(0, NEWS_COUNT) ?? []), ...moreNews.value]);

const loadMore = async () => {
  if (loadingMore.value) return;
  loadingMore.value = true;
  try {
    const pages = Array.from({ length: MORE_PAGES }, (_, i) => loadedPages.value + i + 1).filter((page) => page <= pageCount.value);
    const responses = await Promise.all(pages.map((page) => fetchNewsPage(locale.value, page, NEWS_COUNT)));
    const known = new Set(newsItems.value.map((item) => item.id));
    // a news item published meanwhile shifts the pages by one: no card twice
    moreNews.value.push(...responses.flatMap((response) => response.items).filter((item) => !known.has(item.id)));
    loadedPages.value += pages.length;
  } catch (error) {
    // the button stays: one more click tries again
    console.error('[home] more news are not available:', error);
  } finally {
    loadingMore.value = false;
  }
};

const years = new Date().getFullYear() - FOUNDED;

// The title is that of the site (app.vue).
usePageSeo({ description: t('description') });
</script>

<template>
  <div class="home">
    <h1 class="home-hidden">{{ t('heading') }}</h1>

    <HomeSlider />

    <section v-if="news?.items.length" class="home-news" aria-labelledby="home-news-title">
      <h2 id="home-news-title" class="home-hidden">{{ t('news') }}</h2>
      <div class="home-newsList">
        <NewsCard v-for="item in newsItems" :key="item.id" :item="item" :level="3" with-snippet />
      </div>
      <p v-if="loadedPages < pageCount" class="home-more">
        <button type="button" :disabled="loadingMore" @click="loadMore">{{ t('moreNews') }}</button>
      </p>
    </section>

    <section class="home-figures" :aria-label="t('figures')">
      <ul class="home-figuresList">
        <li>
          <span>{{ t('years.before') }}</span>
          <strong>{{ locale === 'en' ? FOUNDED : years }}</strong>
          <span>{{ locale === 'en' ? '' : t('years.after', years) }}</span>
        </li>
        <li>
          <span>{{ t('products.before') }}</span>
          <strong>100</strong>
          <span>{{ t('products.after') }}</span>
        </li>
        <li>
          <span>{{ t('installations.before') }}</span>
          <strong>{{ t('installations.value') }}</strong>
          <span>{{ t('installations.after') }}</span>
        </li>
      </ul>
    </section>

    <section class="home-about" aria-labelledby="home-about-title">
      <div class="home-aboutPhoto" />
      <div class="home-aboutCard">
        <h2 id="home-about-title" class="home-aboutTitle">{{ t('about.title') }}</h2>
        <p>{{ t('about.make') }}</p>
        <i18n-t keypath="about.use" tag="p">
          <template #cloud>
            <NuxtLink :to="localePath('/cloud')">Wiren Board Cloud</NuxtLink>
          </template>
        </i18n-t>
        <p>
          <NuxtLink :to="localePath('/about_company')">{{ t('about.more') }}</NuxtLink>
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* News: three cards and "show more" between two lines */
.home-news {
  margin-bottom: 72px;
}

.home-newsList {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 38px 32px;
}

.home-more {
  display: flex;
  align-items: center;
  gap: 24px;
  margin: 40px 0 0;
  font-size: 16px;
}

.home-more::before,
.home-more::after {
  content: '';
  flex: 1;
  border-top: 1px solid #000;
}

.home-more button {
  padding: 0;
  border: 0;
  border-bottom: 1px dashed #000;
  background: none;
  font: inherit;
  color: #000;
  cursor: pointer;
}

.home-more button:hover,
.home-more button:focus-visible {
  color: var(--primary-color);
  border-color: var(--primary-color);
}

.home-more button:disabled {
  opacity: 0.5;
  cursor: progress;
}

/* Figures on a grey band as wide as the window (as PageHeading) */
.home-figures {
  padding: 48px 0;
  background: var(--gray-color);
  box-shadow: 0 0 0 100vmax var(--gray-color);
  clip-path: inset(0 -100vmax);
}

.home-figuresList {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 32px;
  margin: 0;
  padding: 0;
  list-style: none;
  text-align: center;
}

.home-figuresList li {
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: 18px;
  line-height: 22px;
  color: #4a4a4a;
}

.home-figuresList strong {
  font-size: 80px;
  font-weight: 800;
  line-height: 88px;
  color: #000;
  white-space: nowrap;
}

.home-figuresList span:last-child {
  max-width: 180px;
}

/* About: a photo as wide as the window and a white card over its lower part */
.home-about {
  position: relative;
  padding-top: 240px;
}

.home-aboutPhoto {
  position: absolute;
  top: 0;
  left: 50%;
  width: 100vw;
  height: 380px;
  background: #333 url('https://wirenboard.com/images/index.jpg') center / cover no-repeat;
  transform: translateX(-50%);
}

.home-aboutCard {
  position: relative;
  max-width: 968px;
  margin: 0 auto;
  padding: 64px 96px 24px;
  background: #fff;
  font-size: 21px;
  line-height: 32px;
  color: #7a7a7a;
}

.home-aboutTitle {
  margin: 0 0 40px;
  font-size: 56px;
  font-weight: 400;
  line-height: 64px;
  text-transform: uppercase;
  color: #000;
}

.home-aboutCard p {
  margin: 0 0 32px;
}

.home-aboutCard a {
  color: var(--link-color);
  text-decoration: none;
}

.home-aboutCard a:hover {
  text-decoration: underline;
}

@media (max-width: 1023px) {
  .home-newsList {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .home-figuresList strong {
    font-size: 56px;
    line-height: 64px;
  }

  .home-aboutCard {
    padding: 48px 48px 16px;
  }
}

@media (max-width: 767px) {
  .home-news {
    margin-bottom: 48px;
  }

  .home-newsList {
    grid-template-columns: minmax(0, 1fr);
  }

  .home-figuresList {
    grid-template-columns: minmax(0, 1fr);
  }

  .home-about {
    padding-top: 160px;
  }

  .home-aboutPhoto {
    height: 240px;
  }

  .home-aboutCard {
    padding: 32px 20px 8px;
    font-size: 18px;
    line-height: 28px;
  }

  .home-aboutTitle {
    margin-bottom: 24px;
    font-size: 36px;
    line-height: 44px;
  }
}
</style>

<i18n>
{
  "ru": {
    "heading": "Wiren Board — оборудование для автоматизации",
    "description": "Wiren Board — оборудование и программное обеспечение для автоматизации, диспетчеризации и мониторинга. Программируемые контроллеры, модули ввода-вывода и датчики.",
    "news": "Новости",
    "moreNews": "Показать ещё",
    "figures": "Wiren Board в цифрах",
    "years": { "before": "на рынке", "after": "год | года | лет" },
    "products": { "before": "более", "after": "наименований продукции" },
    "installations": { "before": "с 2013 года более", "value": "100 000", "after": "инсталляций" },
    "about": {
      "title": "О компании",
      "make": "Мы разрабатываем и производим электронику для промышленной и домашней автоматизации под маркой Wiren Board.",
      "use": "Надёжные контроллеры Wiren Board применяются в качестве основы для «умного дома»; в задачах автоматизации офисов и производств; мониторинга серверного и климатического оборудования; диспетчеризации и сбора данных с приборов учёта. Контроллеры могут работать в составе облачной платформы {cloud}.",
      "more": "Подробнее о компании"
    }
  },
  "en": {
    "heading": "Wiren Board — automation hardware",
    "description": "Wiren Board — hardware and software for automation, dispatching and monitoring. Programmable controllers, I/O modules and sensors.",
    "news": "News",
    "moreNews": "Show more",
    "figures": "Wiren Board in figures",
    "years": { "before": "Since", "after": "" },
    "products": { "before": "More than", "after": "different products" },
    "installations": { "before": "More than", "value": "100 000", "after": "installations all over the world" },
    "about": {
      "title": "Our company",
      "make": "We develop and produce electronics for industrial and home automation under the brand name Wiren Board.",
      "use": "Reliable Wiren Board controllers are used for monitoring server and climate equipment, dispatching and collecting data from metering devices, and as the main device of a smart home. The controllers can work as part of the {cloud} platform.",
      "more": "More about the company"
    }
  }
}
</i18n>
