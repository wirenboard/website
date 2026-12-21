/**
 * "url 1x, url 2x, url 3x" of the API (signed addresses of the shop's images: the width cannot be
 * changed here) as "url 800w, url 1600w, url 2400w", read from the w= of each address. With the
 * `sizes` of the place the browser takes the smallest picture that fills it, where 2x and 3x made
 * a phone of DPR 3 download a 2400px picture for a 370px card.
 */
export const widthSrcset = (srcset: string) => srcset
  .split(',')
  .map((candidate) => {
    const url = candidate.trim().split(/\s+/)[0] ?? '';
    const width = url.match(/[?&]w=(\d+)/)?.[1];
    return width ? `${url} ${width}w` : null;
  })
  .filter(Boolean)
  .join(', ');
