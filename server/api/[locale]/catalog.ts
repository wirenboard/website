// Covers and descriptions of the content product pages by article, for the catalog of the PHP site.
const SIZES = { 120: 'q_70', 160: 'q_70', 240: 'q_80', 320: 'q_80', 360: 'q_90', 480: 'q_100' } as const;

const coverSet = (image: string | undefined) => Object.fromEntries(Object.entries(SIZES)
  .map(([height, quality]) => [height, `https://wirenboard.com/_ipx/h_${height}&${quality}&f_webp/${image}`]));

export default defineEventHandler(async (event) => {
  const locale = getRouterParam(event, 'locale')!;
  const entries = await catalogContentEntries(event, locale);
  return Object.fromEntries(entries.map((entry) => [entry.article, {
    covers: coverSet(entry.cover),
    catalogCovers: coverSet(entry.catalogCover),
    description: entry.description,
  }]));
});
