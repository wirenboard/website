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

const escapeXml = (text: string) => text
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

// a "]]>" in the text would close CDATA early
const cdata = (html: string) => `<![CDATA[${html.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;

// the shop's editor leaves zero-width spaces at the start of titles
const cleanText = (text: string) => text.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();

// links in leads are relative ("/ru/catalog/"), and readers open them on another host
const absoluteLinks = (html: string, siteUrl: string) =>
  html.replace(/\b(href|src)=(["'])\/(?!\/)/gi, (_, attr, quote) => `${attr}=${quote}${siteUrl.replace(/\/+$/, '')}/`);

const rfc822 = (unixTime: number) => new Date(unixTime * 1000).toUTCString();

export default defineEventHandler(async (event) => {
  const locale = getRouterParam(event, 'locale');
  if (!isSiteLocale(locale)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' });
  }

  let items: NewsListItem[];
  try {
    items = (await fetchNewsPage(event, locale, 1, ITEMS)).items;
  } catch (error) {
    console.error(`[rss] news of ${locale} are not available:`, error);
    throw createError({ statusCode: 502, statusMessage: 'News are not available' });
  }

  const { siteUrl } = useRuntimeConfig(event).public;
  const url = (path: string) => absoluteUrl(siteUrl, path);
  const channel = CHANNEL[locale];
  const feedUrl = url(`/${locale}/news/rss.xml`);

  const itemXml = items.map((item) => {
    const link = url(`/${locale}${newsPath(item)}`);
    const picture = item.preview
      ? `<p><img src="${escapeXml(item.preview.urlJpeg)}" alt="${escapeXml(cleanText(item.title))}"></p>`
      : '';
    return [
      '    <item>',
      `      <title>${escapeXml(cleanText(item.title))}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      `      <pubDate>${rfc822(item.date)}</pubDate>`,
      `      <description>${cdata(picture + absoluteLinks(item.snippet, siteUrl))}</description>`,
      '    </item>',
    ].join('\n');
  });

  const lastBuild = items.length ? Math.max(...items.map((item) => item.updated || item.date)) : null;

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <link>${escapeXml(url(`/${locale}/news`))}</link>`,
    `    <description>${escapeXml(channel.description)}</description>`,
    `    <language>${locale}</language>`,
    ...(lastBuild ? [`    <lastBuildDate>${rfc822(lastBuild)}</lastBuildDate>`] : []),
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...itemXml,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');

  setResponseHeader(event, 'Content-Type', 'application/rss+xml; charset=utf-8');
  setResponseHeader(event, 'Cache-Control', 'public, max-age=900');
  return xml;
});
