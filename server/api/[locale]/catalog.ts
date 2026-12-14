import { toHtml } from 'hast-util-to-html';
import { toHast } from 'mdast-util-to-hast';
import { isMinimarkTree, minimarkToMdc, type MinimarkNode } from '~~/common/minimark';

export default defineEventHandler(async (event) => {
  const locale = getRouterParam(event, 'locale');

  // Frontmatter fields are in `meta` (content.config.ts).
  const products = (await queryCollection(event, 'catalog')
    .where('path', 'LIKE', `/${locale}/catalog/%`)
    .all())
    .map(({ meta, ...rest }) => ({ ...meta, ...rest }));

  return products.reduce((acc: any, product: any) => {
    // The page body is one ::product block; its #description slot is a <template v-slot:description>.
    const productBlock = isMinimarkTree(product.body) ? product.body.value[0] : undefined;
    const descriptionNode = Array.isArray(productBlock)
      ? (productBlock.slice(2) as MinimarkNode[]).find(
        (item) => Array.isArray(item) && item[1] && Object.hasOwn(item[1], 'v-slot:description'),
      )
      : undefined;

    if (!descriptionNode) return acc;

    // @ts-ignore
    const hast = toHast(minimarkToMdc(descriptionNode), {
      unknownHandler(state, node) {
        return {
          type: 'element',
          tagName: node.tag === 'a' ? 'span' : 'div',
          children: state.all(node)
        };
      },
    });

    acc[product.article] = {
      covers: {
        120: `https://wirenboard.com/_ipx/h_120&q_70&f_webp/${product.cover}`,
        160: `https://wirenboard.com/_ipx/h_160&q_70&f_webp/${product.cover}`,
        240: `https://wirenboard.com/_ipx/h_240&q_80&f_webp/${product.cover}`,
        320: `https://wirenboard.com/_ipx/h_320&q_80&f_webp/${product.cover}`,
        360: `https://wirenboard.com/_ipx/h_360&q_90&f_webp/${product.cover}`,
        480: `https://wirenboard.com/_ipx/h_480&q_100&f_webp/${product.cover}`,
      },
      catalogCovers: {
        120: `https://wirenboard.com/_ipx/h_120&q_70&f_webp/${product.catalogCover}`,
        160: `https://wirenboard.com/_ipx/h_160&q_70&f_webp/${product.catalogCover}`,
        240: `https://wirenboard.com/_ipx/h_240&q_80&f_webp/${product.catalogCover}`,
        320: `https://wirenboard.com/_ipx/h_320&q_80&f_webp/${product.catalogCover}`,
        360: `https://wirenboard.com/_ipx/h_360&q_90&f_webp/${product.catalogCover}`,
        480: `https://wirenboard.com/_ipx/h_480&q_100&f_webp/${product.catalogCover}`,
      },
      description: toHtml(hast, { allowDangerousHtml: true })
    }
    return acc;
  }, {});
});
