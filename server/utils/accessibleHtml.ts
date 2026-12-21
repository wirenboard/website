import type { SiteLocale } from '#shared/seo';

const IMAGE_FILE = /\.(?:png|jpe?g|gif|webp|svg)(?:[?#].*)?$/i;

const attribute = (attributes: string, name: string) =>
  new RegExp(String.raw`\b${name}\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))`, 'i').exec(attributes);

const hasText = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&nbsp;|\s/g, '') !== '';

const withAlt = (html: string, alt: string) =>
  html.replace(/<img\b([^>]*?)\s*(\/?)>/gi, (tag, attributes: string, slash: string) => {
    const current = attribute(attributes, 'alt');
    if (current && (current[1] ?? current[2] ?? current[3])) return tag;
    const rest = current ? attributes.replace(current[0], '') : attributes;
    return `<img${rest} alt="${alt.replace(/"/g, '&quot;')}"${slash ? ' /' : ''}>`;
  });

// A link that holds only a picture without alt has no name: it is named by where it leads, the last
// segment of its address ("WB-MRGB", "Power Meter WB-MAP6S"), or as a picture when it opens one.
const nameOfLink = (href: string, openImage: string) => {
  if (IMAGE_FILE.test(href)) return openImage;
  let segment = '';
  try {
    segment = new URL(href, 'https://wirenboard.com').pathname.split('/').filter(Boolean).at(-1) ?? '';
    segment = decodeURIComponent(segment);
  } catch { /* a broken address keeps the picture unnamed */ }
  return segment.replace(/[_+]/g, ' ').replace(/\.\w+$/, '');
};

const frameTitle = (src: string) => {
  try {
    const host = new URL(src, 'https://wirenboard.com').hostname;
    if (/youtube|youtu\.be/.test(host)) return 'YouTube';
    if (host.includes('ivideon')) return 'Ivideon';
    if (host.includes('peertube')) return 'PeerTube';
    if (host.includes('yandex')) return 'Yandex';
    return host;
  } catch {
    return '';
  }
};

/** Fills the names an old news text from the shop's editor lacks: alt of pictures, title of frames; drops empty links. */
export const accessibleHtml = (html: string, locale: SiteLocale) => {
  const openImage = locale === 'ru' ? 'Открыть изображение' : 'Open the image';
  return withAlt(
    html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (link, attributes: string, inner: string) => {
      if (hasText(inner) || attribute(attributes, 'aria-label')) return link;
      // an empty link is not seen on the page, but a screen reader and Tab stop at it
      if (!/<(?:img|svg|picture|iframe|video)\b/i.test(inner)) return inner;
      if (!/<img\b/i.test(inner)) return link;
      const name = nameOfLink(attribute(attributes, 'href')?.slice(1).find(Boolean) ?? '', openImage);
      return name ? `<a${attributes}>${withAlt(inner, name)}</a>` : link;
    }),
    '',
  ).replace(/<iframe\b([^>]*)>/gi, (tag, attributes: string) => {
    if (attribute(attributes, 'title')) return tag;
    const title = frameTitle(attribute(attributes, 'src')?.slice(1).find(Boolean) ?? '');
    return title ? `<iframe${attributes} title="${title}">` : tag;
  });
};
