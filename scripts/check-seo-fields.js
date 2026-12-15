import fg from 'fast-glob';
import fs from 'fs-extra';

// Keep in step with RESERVED_PAGE_SLUGS of shared/seo.ts: first segments of the addresses taken by
// the routes of app/pages, where a page of content/<locale>/pages/ with that name cannot open.
const RESERVED_PAGE_SLUGS = [
  'articles', 'solutions', 'video', 'video-education', 'partners', 'integrators',
  'catalog', 'jobs', 'login', 'news', 'order', 'product', 'user', 'ng', 'api',
];
// pages that are the text of a route of the same name (app/pages/video-education.vue)
const PAGES_OF_OWN_ROUTES = ['video-education'];

// SEO fields of content documents. Only warnings: a page without a description gets the first
// paragraph of its text (app/composables/useContentHead.ts), a product the shop subtitle.
// Missing descriptions are counted per section, as there are hundreds of them; too long titles and
// descriptions, which search engines cut, are listed one by one.

const MAX_TITLE = 70;
const MAX_DESCRIPTION = 160;
const PAGE_SECTIONS = ['articles', 'catalog', 'jobs', 'pages', 'solutions'];

const field = (yaml, name) => {
  const match = yaml.match(new RegExp(`^${name}:\s*(.+)$`, 'm'));
  return match ? match[1].trim().replace(/^(['"])(.*)\1$/, '$2') : '';
};

export async function checkSeoFields() {
  const files = await fg('content/{ru,en}/**/*.md', { ignore: ['**/_*', '**/_*/**'] });
  const warnings = [];
  const errors = [];
  const missing = new Map();

  // pages are served at /<locale>/<slug>, next to the routes of app/pages
  for (const file of await fg('content/{ru,en}/pages/*.md')) {
    const slug = file.split('/').pop().replace(/\.md$/, '');
    if (RESERVED_PAGE_SLUGS.includes(slug) && !PAGES_OF_OWN_ROUTES.includes(slug)) {
      errors.push(`${file}
  - [SEO] имя страницы «${slug}» занято маршрутом сайта: страница не откроется`);
    }
  }

  for (const file of files) {
    const yaml = (await fs.readFile(file, 'utf-8')).match(/^---([\s\S]*?)---/)?.[1] ?? '';
    const [, locale, section] = file.split('/');
    // cards of a list page, not pages by themselves
    if (!PAGE_SECTIONS.includes(section)) continue;
    if (field(yaml, 'url') || field(yaml, 'noindex') === 'true') continue;

    const title = field(yaml, 'title');
    // a product's meta description is its `meta` field
    const description = field(yaml, 'description') || (section === 'catalog' ? field(yaml, 'meta') : '');

    if (title.length > MAX_TITLE) warnings.push(`${file}\n  - [SEO] title длиннее ${MAX_TITLE} символов (${title.length})`);
    if (description.length > MAX_DESCRIPTION) {
      warnings.push(`${file}\n  - [SEO] description длиннее ${MAX_DESCRIPTION} символов (${description.length})`);
    }
    if (!description) {
      const key = `${locale}/${section}`;
      missing.set(key, (missing.get(key) ?? 0) + 1);
    }
  }

  for (const [key, count] of [...missing.entries()].sort()) {
    warnings.push(`content/${key}: ${count} док. без description (подставляется первый абзац текста)`);
  }
  return { warnings, errors };
}
