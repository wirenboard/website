// Marks of ad and mail campaigns (?utm_source=…, ?yclid=…) made every visit by such a link an
// address of its own: the page cache (route rules swr in nuxt.config.ts) keys a render by the
// address, so each one was rendered again and kept apart. The key goes without them. The cache
// reads node's originalUrl, and so does getRequestURL; the router of the page takes event.path,
// and the counters read the marks in the browser.
const CAMPAIGN = /^(?:utm_\w+|yclid|ysclid|gclid|gbraid|wbraid|fbclid|_openstat|roistat\w*|mc_cid|mc_eid)$/i;

export default defineEventHandler((event) => {
  if (event.method !== 'GET' && event.method !== 'HEAD') return;
  const request = event.node.req;
  const address = request.originalUrl || request.url || '';
  const start = address.indexOf('?');
  if (start < 0) return;

  const query = new URLSearchParams(address.slice(start + 1));
  const marks = [...query.keys()].filter((key) => CAMPAIGN.test(key));
  if (!marks.length) return;
  marks.forEach((key) => query.delete(key));
  const rest = query.toString();
  request.originalUrl = `${address.slice(0, start)}${rest ? `?${rest}` : ''}`;
});
