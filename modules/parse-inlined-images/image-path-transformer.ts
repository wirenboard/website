import { defineTransformer } from '@nuxt/content';
import { isMinimarkTree, walkMinimark } from '../../shared/minimark';

// Runs at build time on every parsed markdown file (content.build.transformers in nuxt.config.ts).
export default defineTransformer({
  name: 'image-path-transformer',
  extensions: ['.md'],
  transform(content) {
    // id: <collection>/<locale>/catalog/<file>.md
    const match = String(content.id).match(/^[^/]+\/(\w+)\/catalog\//);
    const lang = match?.[1];

    if (lang && isMinimarkTree(content.body)) {
      walkMinimark(content.body.value, ([tag, props]) => {
        if ((tag === 'photo' || tag === 'img') && props?.src) {
          props.src = toCatalogPath(props.src, lang);
        }

        if (tag === 'gallery' && typeof props?.[':data'] === 'string') {
          props[':data'] = rewriteGalleryData(props[':data'], lang);
        }
      });
    }

    return content;
  },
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
