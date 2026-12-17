import {
  addBasketItem,
  type BasketItemChange,
  changeBasketItem,
  clearBasket,
  fetchBasket,
  removeBasketItem,
  validateBasket,
} from '~/api/basket';
import type { Basket, BasketItemChoice } from '#shared/types';

export const useBasket = () => {
  const { locale } = useI18n();
  const basket = useState<Basket | null>('basket', () => null);
  const isOpen = useState('basket-open', () => false);
  const requested = useState('basket-requested', () => false);
  const highlighted = useState<string | null>('basket-highlighted', () => null);

  const set = (value: Basket) => (basket.value = value);

  const load = async () => set(await fetchBasket(locale.value));

  const addItem = async (productId: number, choice: Partial<BasketItemChoice> = {}) => {
    const before = new Map(basket.value?.items.map((item) => [item.id, item.count]));
    const fresh = set(await addBasketItem(locale.value, { product_id: productId, ...choice }));
    const added = fresh.items.find((item) => (before.get(item.id) ?? 0) < item.count);
    highlighted.value = added?.id ?? null;
    return fresh;
  };

  const changeItem = async (id: string, change: BasketItemChange) =>
    set(await changeBasketItem(locale.value, id, change));

  const removeItem = async (id: string) => set(await removeBasketItem(locale.value, id));

  const clear = async () => set(await clearBasket(locale.value));

  const validate = () => validateBasket(locale.value);

  const open = () => {
    requested.value = true;
    isOpen.value = true;
  };

  const close = () => {
    isOpen.value = false;
  };

  return {
    basket,
    isOpen,
    requested,
    highlighted,
    load,
    addItem,
    changeItem,
    removeItem,
    clear,
    validate,
    open,
    close,
  };
};
