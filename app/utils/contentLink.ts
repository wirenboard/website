const OWN_HOST = /^https?:\/\/(?:www\.)?wirenboard\.com(?=\/)/i;
const NUXT_SECTIONS =
  /^\/(?:ru|en)\/(?:articles|solutions|product|news|video|video-education|partners|integrators|jobs)(?:\/|$)/;

// Texts link to this site absolutely and by old /contents/ addresses: either would reload the
// page and pass a 301. Null for what the server must resolve (/pages/…, the shop, other sites).
export const contentLinkPath = (href: string) => {
  const [, path = '', tail = ''] = href.replace(OWN_HOST, '').match(/^([^?#]*)(.*)$/) ?? [];
  if (!path.startsWith('/')) return null;

  const current = path
    .replace(/^\/(ru|en)\/contents(?=\/|$)/, '/$1')
    .replace(/^(\/(?:ru|en)\/product\/)([^/]+)/, (_, prefix: string, slug: string) => prefix + slug.toLowerCase())
    .replace(/(.)\/+$/, '$1');

  return NUXT_SECTIONS.test(current) ? current + tail : null;
};
