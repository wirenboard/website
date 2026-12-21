// explicit: the auto-import type of the app's queryCollection (no event) shadows the server one
import { queryCollection } from '@nuxt/content/nitro';
import { categories as articleCategories } from '#shared/article_categories';
import {
  absoluteUrl, contentImagePath, documentPagePath, isSiteLocale, sectionCollection, splitLocale,
} from '#shared/seo';
import { categories as solutionCategories } from '#shared/solution_categories';
import type { Categories } from '#shared/types';

const ITEMS = 30;

const SECTIONS = {
  articles: {
    categories: articleCategories,
    ru: {
      title: 'Статьи Wiren Board',
      description: 'Статьи о проектировании, монтаже и программировании систем автоматизации '
        + 'на оборудовании Wiren Board.',
    },
    en: {
      title: 'Wiren Board articles',
      description: 'Articles on designing, installing and programming automation systems '
        + 'based on Wiren Board equipment.',
    },
  },
  solutions: {
    categories: solutionCategories,
    ru: {
      title: 'Примеры использования Wiren Board',
      description: 'Примеры внедрения оборудования Wiren Board в магазинах, ресторанах, офисах, '
        + 'домах и на производстве.',
    },
    en: {
      title: 'Wiren Board solutions',
      description: 'Case studies of Wiren Board deployments in shops, restaurants, offices, homes and industry.',
    },
  },
};

interface FeedRow {
  path: string;
  title: string;
  description?: string;
  url?: string | null;
  meta?: { date?: string; cover?: string; category?: string };
}

/**
 * RSS of the newest articles or solutions of a locale (/ru/articles/rss.xml). A material on another
 * site (url) links there, as its card in the list does.
 */
export const contentFeedHandler = (section: keyof typeof SECTIONS) => defineEventHandler(async (event) => {
  const locale = getRouterParam(event, 'locale');
  if (!isSiteLocale(locale)) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' });
  }

  const { siteUrl } = useRuntimeConfig(event).public;
  const url = (path: string) => absoluteUrl(siteUrl, path);
  const labels = new Map(((SECTIONS[section].categories as Categories)[locale] ?? [])
    .flatMap((category) => [category, ...(category.sub_category ?? [])])
    .map((category) => [category.name, category.label]));

  const rows = await queryCollection(event, sectionCollection(section))
    .where('path', 'LIKE', `/${locale}/${section}/%`)
    .select('path', 'title', 'description', 'url', 'meta')
    .all() as FeedRow[];

  const items = rows
    .filter((row) => row.meta?.date && (row.url || documentPagePath(section, splitLocale(row.path).path, row)))
    .map((row) => ({ row, date: new Date(row.meta!.date!) }))
    .filter(({ date }) => !Number.isNaN(date.getTime()))
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, ITEMS)
    .map(({ row, date }) => {
      const cover = row.meta?.cover ? url(contentImagePath(locale, section, row.meta.cover)) : '';
      return {
        title: row.title,
        link: row.url ? url(row.url) : url(row.path),
        date,
        category: row.meta?.category ? labels.get(row.meta.category) : undefined,
        html: [
          cover ? `<p><img src="${escapeXml(cover)}" alt=""></p>` : '',
          row.description && row.description !== row.title ? `<p>${escapeXml(row.description)}</p>` : '',
        ].join(''),
      };
    });

  if (!items.length) {
    throw createError({ statusCode: 404, statusMessage: 'Not found' });
  }

  return sendRss(event, {
    ...SECTIONS[section][locale],
    link: url(`/${locale}/${section}`),
    feedUrl: url(`/${locale}/${section}/rss.xml`),
    locale,
    items,
  });
});
