import { defineTransformer } from '@nuxt/content/transformers';
import type { ParsedContent, MarkdownNode } from '@nuxt/content';

export default defineTransformer({
  name: 'image-path-transformer',
  extensions: ['.md'],
  transform(content: ParsedContent) {
    const match = content._id.match(/^content:(\w+):catalog/);
    const lang = match?.[1];

    if (lang && content.body) {
      parse(content.body, lang);
    }

    return content;
  }
});

function toCatalogPath(src: string, lang: string) {
  return src.startsWith('/img') ? src : `${lang}/catalog/${src}`;
}

// Gallery photos come as a JSON string: [["src", "caption"], ...].
// Leave anything that is not in that shape untouched instead of failing the content parse.
function rewriteGalleryData(data: string, lang: string) {
  let photos: unknown;
  try {
    photos = JSON.parse(data);
  } catch {
    return data;
  }

  if (!Array.isArray(photos)) {
    return data;
  }

  return JSON.stringify(photos.map((photo) => (
    Array.isArray(photo) && typeof photo[0] === 'string'
      ? [toCatalogPath(photo[0], lang), ...photo.slice(1)]
      : photo
  )));
}

function parse(node: MarkdownNode, lang: string) {
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      if ((child.tag === 'photo' || child.tag === 'img') && child.props?.src) {
        child.props.src = toCatalogPath(child.props.src, lang);
      }

      if (child.tag === 'gallery' && typeof child.props?.[':data'] === 'string') {
        child.props[':data'] = rewriteGalleryData(child.props[':data'], lang);
      }

      parse(child, lang);
    }
  }
}
