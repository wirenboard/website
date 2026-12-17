import { timingSafeEqual } from 'node:crypto';

/**
 * Проверка X-Internal-Api-Key, которым PHP подписывает подсказки X-WB-Order, X-WB-Orders и X-WB-OrderInfo:
 * без верного ключа заголовки с данными страницы игнорируются.
 */
export const isValidInternalApiKey = (given: string | undefined, expected: string | undefined): boolean => {
  if (!given || !expected) return false;
  const a = Uint8Array.from(Buffer.from(given));
  const b = Uint8Array.from(Buffer.from(expected));
  return a.length === b.length && timingSafeEqual(a, b);
};
