import { FilterDateKeys } from '#shared/constants';
import type { Category } from '#shared/types';

type Dated = Record<string, unknown>;

const time = (item: Dated) => new Date(item.date as string).getTime();

export const getFilteredByCategory = <T extends Dated>(data: T[] | null | undefined, category: Category) => data!
  .filter((item) => item.category === category.name)
  .sort((a, b) => time(b) - time(a));

// a copy: sorting the reactive array in place during render would re-trigger the render
export const getFilteredByDate = <T extends Dated>(data: T[] | null | undefined, dateFilter?: string) => [...data!]
  .sort((a, b) => (dateFilter === FilterDateKeys.ASC ? time(b) - time(a) : time(a) - time(b)));

/**
 * Sort as Nuxt Content 2 did for sort: [{ a: 1 }, { b: 1 }]: one stable sort per key in turn, so
 * the last key ends up the primary one; values compared as strings by Intl.Collator, a missing
 * value as "undefined".
 */
export const sortLikeContent2 = <T extends Record<string, any>>(data: T[], keys: string[]) => {
  const collator = new Intl.Collator();
  const value = (item: T, key: string) => (item[key] === null ? undefined : item[key]);
  for (const key of keys) {
    data.sort((a, b) => collator.compare(value(a, key), value(b, key)));
  }
  return data;
};
