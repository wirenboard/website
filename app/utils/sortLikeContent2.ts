/**
 * Sort as Nuxt Content 2 did for sort: [{ a: 1 }, { b: 1 }]: one stable sort per key in turn, so
 * the last key ends up the primary one; values compared as strings by Intl.Collator, a missing
 * value as "undefined".
 */
export const sortLikeContent2 = <T extends Record<string, unknown>>(data: T[], keys: string[]) => {
  const collator = new Intl.Collator();
  const value = (item: T, key: string) => String(item[key] ?? undefined);
  for (const key of keys) {
    data.sort((a, b) => collator.compare(value(a, key), value(b, key)));
  }
  return data;
};
