import { gunzipSync } from 'node:zlib';
import type { OrderInfoPrefill } from '~/common/types';
import { isValidInternalApiKey } from '../utils/internalApiKey';

const isObject = (value: unknown): value is Record<string, any> => typeof value === 'object' && value !== null;

export default defineEventHandler((event) => {
  const raw = getHeader(event, 'x-wb-orderinfo');
  if (!raw) return;

  const config = useRuntimeConfig(event);
  if (!isValidInternalApiKey(getHeader(event, 'x-internal-api-key'), config.internalApiKey as string)) {
    console.warn(`[order-info-prefill] X-WB-OrderInfo ignored: missing or invalid X-Internal-Api-Key (${event.path})`);
    return;
  }

  let data: unknown;
  try {
    data = JSON.parse(gunzipSync(Uint8Array.from(Buffer.from(raw, 'base64'))).toString('utf8'));
  } catch (e) {
    console.warn(`[order-info-prefill] X-WB-OrderInfo ignored: ${(e as Error).message} (${event.path})`);
    return;
  }
  if (!isObject(data) || typeof data.locale !== 'string' || typeof data.id !== 'string' || !isObject(data.data)) {
    console.warn(`[order-info-prefill] X-WB-OrderInfo ignored: expected { locale, id, data } (${event.path})`);
    return;
  }
  event.context.wbOrderInfo = data as OrderInfoPrefill;
});
