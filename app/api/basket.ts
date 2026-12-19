import { sendApi } from '~/api/gateway';
import type { Basket, BasketItemChoice, BasketValidation, PayerType } from '#shared/types';

export interface BasketItemChange extends Partial<BasketItemChoice> {
  exchange_lead_time?: boolean;
}

export const fetchBasket = (locale: string) => $fetch<Basket>('/api/basket', { query: { locale } });

export const addBasketItem = (locale: string, body: Partial<BasketItemChoice> & { product_id: number }) =>
  sendApi<Basket>('/basket/items', 'POST', body, locale);

export const changeBasketItem = (locale: string, id: string, body: BasketItemChange) =>
  sendApi<Basket>(`/basket/items/${encodeURIComponent(id)}`, 'PATCH', body, locale);

export const removeBasketItem = (locale: string, id: string) =>
  sendApi<Basket>(`/basket/items/${encodeURIComponent(id)}`, 'DELETE', undefined, locale);

export const clearBasket = (locale: string) => sendApi<Basket>('/basket', 'DELETE', undefined, locale);

export const validateBasket = (locale: string) =>
  sendApi<BasketValidation>('/basket/validate', 'POST', undefined, locale);

export const basketExportUrl = (locale: string) => `/api/basket/export?locale=${encodeURIComponent(locale)}`;

export const setPromocode = (locale: string, body: { code: string; payer_type?: PayerType }) =>
  sendApi<Basket>('/basket/promocode', 'PUT', body, locale);

export const removePromocode = (locale: string) => sendApi<Basket>('/basket/promocode', 'DELETE', undefined, locale);
