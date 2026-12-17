import type {
  BasketComponentChoice,
  BasketItem,
  BasketItemChoice,
  CatalogProductComponent,
  CatalogProductDetail,
} from '#shared/types';

export interface CalculatorChoice {
  options: Record<number, string>;
  components: Record<number, number>;
  quantities: Record<number, Record<number, number>>;
}

export const optionValueKey = (optionId: number, valueId: number | null) => `o_${optionId}_${valueId ?? 0}`;

const emptyChoice = (): CalculatorChoice => ({ options: {}, components: {}, quantities: {} });

const withAccessory = (
  choice: CalculatorChoice,
  component: CatalogProductComponent,
  productId: number,
  qty: number,
) => {
  if (component.multi_select) {
    choice.quantities[component.id] = { ...choice.quantities[component.id], [productId]: qty };
  } else {
    choice.components[component.id] = productId;
  }
};

// the way the API opens it (configure.default_values): the cheapest ready configuration,
// the first value of every option it leaves open, the default equipment
export const defaultChoice = (product: CatalogProductDetail): CalculatorChoice => {
  const choice = emptyChoice();
  const cheapest = product.sets.reduce<CatalogProductDetail['sets'][number] | null>(
    (best, set) => (!best || set.price.rub < best.price.rub ? set : best),
    null,
  );
  for (const option of product.options) {
    const fixed = cheapest?.options.find((o) => o.option_id === option.id);
    const key = fixed && optionValueKey(option.id, fixed.value_id);
    const value = option.values.find((v) => v.key === key) ?? option.values[0];
    if (value) choice.options[option.id] = value.key;
  }
  for (const component of product.components) {
    const accessory = component.products.find((p) => p.id === component.default_product_id);
    if (accessory?.can_order) withAccessory(choice, component, accessory.id, 1);
  }
  return choice;
};

export const itemChoice = (product: CatalogProductDetail, item: BasketItem): CalculatorChoice => {
  const choice = { ...defaultChoice(product), components: {}, quantities: {} };
  for (const option of item.options) {
    choice.options[option.option_id] = optionValueKey(option.option_id, option.value_id);
  }
  for (const chosen of item.components) {
    const component = product.components.find((c) => c.id === chosen.component_id);
    if (component) withAccessory(choice, component, chosen.product_id, chosen.qty);
  }
  return choice;
};

export const choiceRequest = (
  product: CatalogProductDetail,
  choice: CalculatorChoice,
  count: number,
): BasketItemChoice => {
  const options: Record<number, number> = {};
  for (const option of product.options) {
    const value = option.values.find((v) => v.key === choice.options[option.id]);
    if (value && value.id !== null) options[option.id] = value.id;
  }
  const components: BasketComponentChoice[] = [];
  for (const [componentId, productId] of Object.entries(choice.components)) {
    components.push({ component_id: Number(componentId), product_id: productId, qty: 1 });
  }
  for (const [componentId, quantities] of Object.entries(choice.quantities)) {
    for (const [productId, qty] of Object.entries(quantities)) {
      if (qty > 0) components.push({ component_id: Number(componentId), product_id: Number(productId), qty });
    }
  }
  return { count, options, components };
};

export const useCalculatorSelection = () => {
  const choice = ref<CalculatorChoice>(emptyChoice());

  const reset = (next: CalculatorChoice = emptyChoice()) => {
    choice.value = next;
  };

  const selectOptionValue = (optionId: number, key: string) => {
    choice.value = { ...choice.value, options: { ...choice.value.options, [optionId]: key } };
  };

  // 0 is "none" of the list
  const selectComponentProduct = (componentId: number, productId: number) => {
    const components = { ...choice.value.components };
    if (productId) components[componentId] = productId;
    else delete components[componentId];
    choice.value = { ...choice.value, components };
  };

  const getQty = (componentId: number, productId: number) => choice.value.quantities[componentId]?.[productId] ?? 0;

  const getComponentQtyTotal = (componentId: number) =>
    Object.values(choice.value.quantities[componentId] ?? {}).reduce((sum, n) => sum + n, 0);

  const setQty = (component: CatalogProductComponent, productId: number, value: number) => {
    let qty = Math.max(0, Math.floor(value) || 0);
    if (component.max_qty) {
      const others = getComponentQtyTotal(component.id) - getQty(component.id, productId);
      qty = Math.min(qty, Math.max(0, component.max_qty - others));
    }
    const list = { ...choice.value.quantities[component.id] };
    if (qty > 0) list[productId] = qty;
    else delete list[productId];
    choice.value = { ...choice.value, quantities: { ...choice.value.quantities, [component.id]: list } };
  };

  return { choice, reset, selectOptionValue, selectComponentProduct, getQty, setQty };
};
