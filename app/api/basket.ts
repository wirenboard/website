import { sendApi } from '~/api/gateway';
import type { Basket, BasketItemChoice } from '#shared/types';

export const fetchBasket = (locale: string) => $fetch<Basket>('/api/basket', { query: { locale } });

export const addBasketItem = (locale: string, body: BasketItemChoice & { product_id: number }) =>
  sendApi<Basket>('/basket/items', 'POST', body, locale);

export const changeBasketItem = (locale: string, id: string, body: Partial<BasketItemChoice>) =>
  sendApi<Basket>(`/basket/items/${encodeURIComponent(id)}`, 'PATCH', body, locale);
