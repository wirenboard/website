import type { FetchError } from 'ofetch';

export const useAddToBasket = () => {
  const { addItem, open } = useBasket();
  const adding = ref(false);
  const error = ref<string | null>(null);

  const add = async (productId: number) => {
    if (adding.value) return;
    adding.value = true;
    error.value = null;
    try {
      await addItem(productId);
      open();
    } catch (e) {
      error.value = (e as FetchError).data?.message ?? null;
    } finally {
      adding.value = false;
    }
  };

  return { add, adding, error };
};
