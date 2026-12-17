import { addBasketItem, changeBasketItem, fetchBasket } from '~/api/basket';
import type { Basket, BasketItemChoice } from '#shared/types';

export const useBasket = () => {
  const { locale } = useI18n();
  const basket = useState<Basket | null>('basket', () => null);

  const load = async () => (basket.value = await fetchBasket(locale.value));

  const addItem = async (productId: number, choice: BasketItemChoice) =>
    (basket.value = await addBasketItem(locale.value, { product_id: productId, ...choice }));

  const changeItem = async (id: string, choice: Partial<BasketItemChoice>) =>
    (basket.value = await changeBasketItem(locale.value, id, choice));

  return { basket, load, addItem, changeItem };
};
