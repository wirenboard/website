import { configureCatalogProduct } from '~/api/catalog';
import { choiceRequest, type CalculatorChoice } from '~/composables/useCalculatorSelection';
import type { CatalogConfiguration, CatalogProductDetail } from '#shared/types';

export const useCalculatorQuote = (
  product: Ref<CatalogProductDetail | null>,
  choice: Ref<CalculatorChoice>,
  count: Ref<number>,
) => {
  const { locale } = useI18n();
  const quote = ref<CatalogConfiguration | null>(null);
  const quoting = ref(false);
  const failed = ref(false);
  let controller: AbortController | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const request = async () => {
    if (!product.value) return;
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    quoting.value = true;
    try {
      quote.value = await configureCatalogProduct(
        locale.value,
        product.value.id,
        choiceRequest(product.value, choice.value, count.value),
        signal,
      );
      failed.value = false;
    } catch {
      if (signal.aborted) return;
      failed.value = true;
    }
    quoting.value = false;
  };

  watch([choice, count], () => {
    if (!product.value) return;
    quoting.value = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(request, 250);
  });

  const reset = () => {
    controller?.abort();
    if (timer) clearTimeout(timer);
    quote.value = null;
    quoting.value = false;
    failed.value = false;
  };

  onScopeDispose(reset);

  return { quote, quoting, failed, reset };
};
