import type { CatalogMoney, Currency } from '#shared/types';

// triads split by a no-break space; euro with cents, roubles whole
export const formatAmount = (value: number, currency: Currency) =>
  value.toFixed(currency === 'EUR' ? 2 : 0).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');

export const formatPrice = (value: number, currency: Currency) => (currency === 'EUR'
  ? `€${formatAmount(value, currency)}`
  : `${formatAmount(value, currency)}\u00A0₽`);

// the shop calls euro "usd"; roubles on the English site when the shop has no euro price
export const localPrice = (money: CatalogMoney, locale: string): { value: number; currency: Currency } => (
  locale === 'en' && money.usd > 0 ? { value: money.usd, currency: 'EUR' } : { value: money.rub, currency: 'RUB' });
