import type { H3Event } from 'h3';

export interface RssItem {
  title: string;
  link: string;
  date: Date;
  html: string;
  category?: string;
}

export interface RssChannel {
  title: string;
  description: string;
  link: string;
  feedUrl: string;
  locale: string;
  items: RssItem[];
}

export const escapeXml = (text: string) => text
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

// a "]]>" in the text would close CDATA early
const cdata = (html: string) => `<![CDATA[${html.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;

// links in the site's own HTML are relative ("/ru/catalog/"), and readers open them on another host
export const absoluteLinks = (html: string, siteUrl: string) =>
  html.replace(/\b(href|src)=(["'])\/(?!\/)/gi, (_, attr, quote) => `${attr}=${quote}${siteUrl.replace(/\/+$/, '')}/`);

export const rssXml = (channel: RssChannel) => {
  const items = channel.items.map((item) => [
    '    <item>',
    `      <title>${escapeXml(item.title)}</title>`,
    `      <link>${escapeXml(item.link)}</link>`,
    `      <guid isPermaLink="true">${escapeXml(item.link)}</guid>`,
    `      <pubDate>${item.date.toUTCString()}</pubDate>`,
    ...(item.category ? [`      <category>${escapeXml(item.category)}</category>`] : []),
    `      <description>${cdata(item.html)}</description>`,
    '    </item>',
  ].join('\n'));
  const lastBuild = channel.items.length
    ? new Date(Math.max(...channel.items.map((item) => item.date.getTime())))
    : null;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(channel.title)}</title>`,
    `    <link>${escapeXml(channel.link)}</link>`,
    `    <description>${escapeXml(channel.description)}</description>`,
    `    <language>${channel.locale}</language>`,
    ...(lastBuild ? [`    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>`] : []),
    `    <atom:link href="${escapeXml(channel.feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
};

export const sendRss = (event: H3Event, channel: RssChannel) => {
  setResponseHeader(event, 'Content-Type', 'application/rss+xml; charset=utf-8');
  setResponseHeader(event, 'Cache-Control', 'public, max-age=900');
  return rssXml(channel);
};
