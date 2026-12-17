import type { CalculatorChoice } from '~/composables/useCalculatorSelection';
import type { CatalogProductDetail } from '#shared/types';

export interface ConflictSource {
  name: string;
  categoryId: string;
}

const chosenKeys = (choice: CalculatorChoice) => [
  ...Object.values(choice.options),
  ...Object.entries(choice.components).map(([componentId, productId]) => `c_${componentId}_${productId}`),
  ...Object.entries(choice.quantities).flatMap(([componentId, list]) => Object.entries(list)
    .filter(([, qty]) => qty > 0)
    .map(([productId]) => `c_${componentId}_${productId}`)),
];

export const useCalculatorConflicts = (product: Ref<CatalogProductDetail | null>, choice: Ref<CalculatorChoice>) => {
  const sources = computed(() => {
    const map: Record<string, ConflictSource> = {};
    for (const option of product.value?.options ?? []) {
      for (const value of option.values) map[value.key] = { name: value.name, categoryId: `option-${option.id}` };
    }
    for (const component of product.value?.components ?? []) {
      for (const accessory of component.products) {
        map[accessory.key] = { name: accessory.name, categoryId: `component-${component.id}` };
      }
    }
    return map;
  });

  const conflicts = computed(() => {
    const map: Record<string, string[]> = {};
    for (const option of product.value?.options ?? []) {
      for (const value of option.values) {
        if (value.conflicts.length) map[value.key] = value.conflicts;
      }
    }
    return map;
  });

  // the catalogue names a conflict on one side only, it blocks both
  const disabledBy = computed(() => {
    const selected = chosenKeys(choice.value);
    const disabled: Record<string, string> = {};
    for (const key of selected) {
      for (const other of conflicts.value[key] ?? []) disabled[other] = key;
      for (const [other, list] of Object.entries(conflicts.value)) {
        if (list.includes(key)) disabled[other] = key;
      }
    }
    for (const key of selected) delete disabled[key];
    return disabled;
  });

  const conflictSource = (key: string): ConflictSource | null => {
    const source = disabledBy.value[key];
    return source ? sources.value[source] ?? null : null;
  };

  return { conflictSource };
};
