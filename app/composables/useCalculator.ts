import type { CatalogProductDetail } from '#shared/types';

export interface CalculatorContext {
  sku?: string;
  product?: CatalogProductDetail;
  itemId?: string;
  openCategoryId?: string;
}

export const useCalculator = () => {
  const isOpen = useState('calculator-open', () => false);
  const context = useState<CalculatorContext | null>('calculator-context', () => null);
  const requested = useState('calculator-requested', () => false);

  const open = (ctx: CalculatorContext) => {
    context.value = ctx;
    requested.value = true;
    isOpen.value = true;
  };

  const close = () => {
    isOpen.value = false;
  };

  return { isOpen, context, requested, open, close };
};
