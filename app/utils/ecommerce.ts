import type { Basket } from '#shared/types';

// Yandex Metrika takes these from dataLayer in the shape the old site sent them, always in roubles
const ecommerceProducts = (basket: Basket) => basket.items.map((item) => ({
  id: item.product.id,
  name: item.product.name,
  price: item.price.rub,
  brand: 'Wirenboard',
  quantity: item.count,
}));

const push = (ecommerce: Record<string, unknown>) => window.dataLayer?.push({ currencyCode: 'RUB', ecommerce });

export const trackPurchase = (orderId: number, basket: Basket) => {
  const products = ecommerceProducts(basket);
  if (!products.length) return;
  push({ purchase: { actionField: { id: orderId, revenue: basket.items_sum.rub }, products } });
  push({ remove: { products } });
};
