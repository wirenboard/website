<script lang="ts" setup>
import type { NewsListItem } from '#shared/types';
import { fetchNewsPage, useNewsList } from '~/api/news';

const NEWS_COUNT = 3;
const FOUNDED = 2013;

const MORE_PAGES = 2;

const { t, locale } = useI18n();
const localePath = useLocalePath();

const [{ data: news }] = await Promise.all([useNewsList(1, NEWS_COUNT), useHomeSlides()]);

const moreNews = ref<NewsListItem[]>([]);
const loadedPages = ref(1);
const loadingMore = ref(false);
const pageCount = computed(() => news.value?.pagination.pages ?? 1);
const newsItems = computed(() => [...(news.value?.news.slice(0, NEWS_COUNT) ?? []), ...moreNews.value]);

const loadMore = async () => {
  if (loadingMore.value) return;
  loadingMore.value = true;
  try {
    const pages = Array.from({ length: MORE_PAGES }, (_, i) => loadedPages.value + i + 1).filter((page) => page <= pageCount.value);
    const responses = await Promise.all(pages.map((page) => fetchNewsPage(locale.value, page, NEWS_COUNT)));
    const known = new Set(newsItems.value.map((item) => item.id));
    moreNews.value.push(...responses.flatMap((response) => response.news).filter((item) => !known.has(item.id)));
    loadedPages.value += pages.length;
  } catch (error) {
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

    <section v-if="news?.news.length" class="home-news" aria-labelledby="home-news-title">
      <div class="home-newsHeading">
        <h2 id="home-news-title" class="home-newsTitle">{{ t('news') }}</h2>
        <NuxtLink :to="localePath('/news')" class="home-newsAll">{{ t('allNews') }} →</NuxtLink>
      </div>
      <div class="home-newsList">
        <LazyNewsCard hydrate-on-visible v-for="item in newsItems" :key="item.id" :item="item" :level="3" with-snippet />
      </div>
      <p v-if="loadedPages < pageCount" class="home-more">
        <Button
          :label="t('moreNews')"
          variant="secondary"
          outlined
          :is-loading="loadingMore"
          :disabled="loadingMore"
          @click="loadMore"
        />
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
      <NuxtImg
        src="/images/home/about.jpg"
        class="home-aboutPhoto"
        alt=""
        sizes="xs:100vw sm:100vw md:100vw lg:100vw xl:100vw"
        format="webp"
        quality="70"
        loading="lazy"
      />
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

.home-news {
  margin: 72px 0 80px;
}

.home-newsHeading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px 24px;
  margin-bottom: 28px;
}

.home-newsTitle {
  margin: 0;
  font-size: 36px !important;
  line-height: 44px;
  font-weight: 700;
  color: var(--heading-color);
}

.home-newsAll {
  font-size: 16px;
  font-weight: 700;
}

.home-newsList {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 32px;
}

.home-more {
  display: flex;
  justify-content: center;
  margin: 40px 0 0 !important;
}

.home-more .wb-button {
  min-width: 240px;
}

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
  max-width: none;
  object-fit: cover;
  background: #333;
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
  color: #757575;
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
    gap: 24px;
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
    margin: 48px 0 56px;
  }

  .home-newsTitle {
    font-size: 28px !important;
    line-height: 36px;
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
    "allNews": "Все новости",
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
    "allNews": "All news",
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
