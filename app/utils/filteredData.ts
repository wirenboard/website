import { FilterDateKeys } from '#shared/constants';
import type { Category } from '#shared/types';
import type { ContentDocument } from '~/composables/localizedData';

export const getFilteredByCategory = (data: ContentDocument[] | null | undefined, category: Category) => data!
  .filter((item) => item.category === category.name)
  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

// a copy: sorting the reactive array in place during render would re-trigger the render
export const getFilteredByDate = (data: ContentDocument[] | null | undefined, dateFilter?: string) => [...data!]
  .sort((a, b) => dateFilter === FilterDateKeys.ASC
    ? new Date(b.date).getTime() - new Date(a.date).getTime() : new Date(a.date).getTime() - new Date(b.date).getTime() );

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
