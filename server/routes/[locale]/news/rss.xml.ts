import { absoluteUrl, isSiteLocale, newsPath } from '#shared/seo';
import type { NewsListItem } from '#shared/types';

const ITEMS = 30;

const CHANNEL = {
  ru: {
    title: 'Новости Wiren Board',
    description: 'Новые контроллеры и модули, обновления ПО, интеграции, выставки и мероприятия Wiren Board.',
  },
  en: {
    title: 'Wiren Board News',
    description: 'New Wiren Board controllers and modules, software updates, integrations, exhibitions and events.',
  },
};

// the shop's editor leaves zero-width spaces at the start of titles
const cleanText = (text: string) => text.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();

export default defineEventHandler(async (event) => {
  const locale = getRouterParam(event, 'locale');
  if (!isSiteLocale(locale)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' });
  }

  let items: NewsListItem[];
  try {
    items = (await fetchNewsPage(event, locale, 1, ITEMS)).news;
  } catch (error) {
    console.error(`[rss] news of ${locale} are not available:`, error);
    throw createError({ statusCode: 502, statusMessage: 'News are not available' });
  }

  const { siteUrl } = useRuntimeConfig(event).public;
  const url = (path: string) => absoluteUrl(siteUrl, path);

  return sendRss(event, {
    ...CHANNEL[locale],
    link: url(`/${locale}/news`),
    feedUrl: url(`/${locale}/news/rss.xml`),
    locale,
    items: items.map((item) => ({
      title: cleanText(item.title),
      link: url(`/${locale}${newsPath(item)}`),
      date: new Date(item.created * 1000),
      html: (item.preview
        ? `<p><img src="${escapeXml(item.preview.src)}" alt="${escapeXml(cleanText(item.title))}"></p>`
        : '') + absoluteLinks(item.snippet, siteUrl),
    })),
  });
});
