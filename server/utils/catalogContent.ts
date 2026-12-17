import type { H3Event } from 'h3';
// explicit: the auto-import type of the app's queryCollection (no event) shadows the server one
import { queryCollection } from '@nuxt/content/nitro';
import { toHtml } from 'hast-util-to-html';
import { type Handler, toHast } from 'mdast-util-to-hast';
import { isMinimarkTree, minimarkToMdc, type MinimarkNode } from '#shared/minimark';

export interface CatalogContentEntry {
  slug: string;
  article: string;
  cover?: string;
  catalogCover?: string;
  description: string;
}

interface CatalogDocument {
  path: string;
  body: unknown;
  article: string;
  cover?: string;
  catalogCover?: string;
}

export const catalogContentEntries = async (event: H3Event, locale: string): Promise<CatalogContentEntry[]> => {
  const products = ((await queryCollection(event, 'catalog')
    .where('path', 'LIKE', `/${locale}/catalog/%`)
    .all())
    .map(({ meta, ...rest }) => ({ ...meta, ...rest }))) as unknown as CatalogDocument[];

  return products.flatMap((product) => {
    const productBlock = isMinimarkTree(product.body) ? product.body.value[0] : undefined;
    const descriptionNode = Array.isArray(productBlock)
      ? (productBlock.slice(2) as MinimarkNode[]).find(
        (item) => Array.isArray(item) && item[1] && Object.hasOwn(item[1], 'v-slot:description'),
      )
      : undefined;

    if (!descriptionNode) return [];

    const unknownHandler: Handler = (state, node) => ({
      type: 'element',
      tagName: (node as { tag?: string }).tag === 'a' ? 'span' : 'div',
      properties: {},
      children: state.all(node),
    });
    const hast = toHast(minimarkToMdc(descriptionNode) as Parameters<typeof toHast>[0], { unknownHandler });

    return [{
      slug: String(product.path).split('/').pop()!,
      article: product.article,
      cover: product.cover,
      catalogCover: product.catalogCover,
      description: toHtml(hast, { allowDangerousHtml: true }),
    }];
  });
};
