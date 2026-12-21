import type { ConflictSource } from '~/composables/useCalculatorConflicts';
import type { CalculatorChoice } from '~/composables/useCalculatorSelection';
import type { CatalogMoney, CatalogPicture, CatalogProductDetail } from '#shared/types';

export interface CategoryItem {
  id: number;
  key: string;
  name: string;
  price?: CatalogMoney;
  selected: boolean;
  url?: string;
  image?: CatalogPicture;
  qty?: number;
  disabled?: boolean;
  note?: string | null;
  noteCategoryId?: string | null;
}

export interface Category {
  id: string;
  kind: 'option' | 'component';
  refId: number;
  name: string;
  description?: string | null;
  image?: CatalogPicture | null;
  multi: boolean;
  items: CategoryItem[];
  selectedItemName: string | null;
  selectedCount: number;
  qtyTotal: number;
  qtyMax: number | null;
  isModified: boolean;
}

export interface CategoryTexts {
  none: () => string;
  notAvailable: () => string;
  incompatibleWith: (name: string) => string;
  productUrl: (slug: string) => string;
}

export const radioDomId = (categoryId: string, itemKey: string) => `calculator-radio-${categoryId}-${itemKey}`;

export const useCalculatorCategories = (
  product: Ref<CatalogProductDetail | null>,
  choice: Ref<CalculatorChoice>,
  initial: Ref<CalculatorChoice | null>,
  conflictSource: (key: string) => ConflictSource | null,
  texts: CategoryTexts,
) => {
  const conflictNote = (key: string) => {
    const source = conflictSource(key);
    return source
      ? { disabled: true, note: texts.incompatibleWith(source.name), noteCategoryId: source.categoryId }
      : {};
  };

  const categories = computed<Category[]>(() => {
    if (!product.value) return [];
    const result: Category[] = [];

    for (const option of product.value.options) {
      const selectedKey = choice.value.options[option.id];
      result.push({
        id: `option-${option.id}`,
        kind: 'option',
        refId: option.id,
        name: option.name,
        description: option.description,
        image: option.image,
        multi: false,
        selectedItemName: option.values.find((v) => v.key === selectedKey)?.name ?? null,
        selectedCount: 0,
        qtyTotal: 0,
        qtyMax: null,
        isModified: selectedKey !== initial.value?.options[option.id],
        items: option.values.map((value) => ({
          id: value.id ?? 0,
          key: value.key,
          name: value.name,
          price: value.price,
          selected: selectedKey === value.key,
          ...conflictNote(value.key),
        })),
      });
    }

    for (const component of product.value.components) {
      const quantities = choice.value.quantities[component.id] ?? {};
      const selectedId = choice.value.components[component.id] ?? 0;
      const items: CategoryItem[] = component.multi_select
        ? []
        : [{ id: 0, key: `c_${component.id}_0`, name: texts.none(), selected: !selectedId }];

      for (const accessory of component.products) {
        const qty = quantities[accessory.id] ?? 0;
        const item: CategoryItem = {
          id: accessory.id,
          key: accessory.key,
          name: accessory.short_desc ? `${accessory.name} (${accessory.short_desc})` : accessory.name,
          price: accessory.price,
          selected: component.multi_select ? qty > 0 : selectedId === accessory.id,
          url: accessory.slug ? texts.productUrl(accessory.slug) : undefined,
          image: accessory.image,
          ...conflictNote(accessory.key),
        };
        if (component.multi_select) item.qty = qty;
        // what is in the basket already stays, so that it can be taken off
        if (!accessory.can_order && !item.selected) {
          item.disabled = true;
          item.note = texts.notAvailable();
        }
        items.push(item);
      }

      const selected = items.filter((item) => item.selected && item.id);
      const qtyTotal = Object.values(quantities).reduce((sum, n) => sum + n, 0);
      const initialId = initial.value?.components[component.id] ?? 0;
      result.push({
        id: `component-${component.id}`,
        kind: 'component',
        refId: component.id,
        name: component.name,
        description: component.show_desc_in_tab ? component.description : null,
        image: component.image,
        multi: component.multi_select,
        selectedItemName: component.multi_select ? null : selected[0]?.name ?? null,
        selectedCount: component.multi_select ? selected.length : 0,
        qtyTotal,
        qtyMax: component.max_qty || null,
        isModified: component.multi_select ? selected.length > 0 : selectedId !== initialId,
        items,
      });
    }

    return result;
  });

  return { categories };
};
