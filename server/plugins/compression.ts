import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';

// Node answers the visitors itself (Dockerfile): without this, pages, the payload and the API
// went uncompressed (the list of articles: 620 KB instead of 70). The files of .output/public
// are compressed at the build (nitro.compressPublicAssets) and come with Content-Encoding already.
const COMPRESSIBLE = /^(?:text\/|application\/(?:json|javascript|xml|rss\+xml|manifest\+json)|image\/svg\+xml)/;
// smaller bodies gain nothing
const MIN_BYTES = 1024;

const brotli = promisify(brotliCompress);
const gzipAsync = promisify(gzip);

export default defineNitroPlugin((nitroApp) => {
  if (import.meta.dev) return;

  nitroApp.hooks.hook('beforeResponse', async (event, response) => {
    const { body } = response;
    if (typeof body !== 'string' && !(body instanceof Uint8Array)) return;
    if (event.method === 'HEAD') return;

    const res = event.node.res;
    if (res.headersSent || res.getHeader('content-encoding')) return;
    if (res.statusCode < 200 || res.statusCode === 204 || res.statusCode === 304) return;
    if (!COMPRESSIBLE.test(String(res.getHeader('content-type') ?? ''))) return;
    if (/no-transform/.test(String(res.getHeader('cache-control') ?? ''))) return;

    const input = new Uint8Array(typeof body === 'string' ? Buffer.from(body) : body);
    if (input.byteLength < MIN_BYTES) return;

    const accepted = String(getRequestHeader(event, 'accept-encoding') ?? '');
    appendResponseHeader(event, 'vary', 'Accept-Encoding');
    let output: Buffer;
    if (/\bbr\b/.test(accepted)) {
      // quality 5: about gzip's speed, a tenth smaller
      output = await brotli(input, {
        params: { [constants.BROTLI_PARAM_QUALITY]: 5, [constants.BROTLI_PARAM_SIZE_HINT]: input.byteLength },
      });
      res.setHeader('content-encoding', 'br');
    } else if (/\bgzip\b/.test(accepted)) {
      output = await gzipAsync(input, { level: 6 });
      res.setHeader('content-encoding', 'gzip');
    } else {
      return;
    }
    res.setHeader('content-length', output.byteLength);
    response.body = output;
  });
});
