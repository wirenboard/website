import type { OrderInfoPrefill } from '~/common/types';

export const useOrderInfoPrefill = (idOrHash: string): OrderInfoPrefill | undefined => {
  if (!import.meta.server) return undefined;
  const prefill = useRequestEvent()?.context.wbOrderInfo;
  if (!prefill) return undefined;

  const { locale } = useI18n();
  if (prefill.locale !== locale.value) {
    console.warn(`[order-info-prefill] X-WB-OrderInfo is for ${prefill.locale}, page is ${locale.value}; `
      + 'falling back to API');
    return undefined;
  }
  if (prefill.id !== idOrHash) {
    console.warn(`[order-info-prefill] X-WB-OrderInfo is for order ${prefill.id}, page is ${idOrHash}; `
      + 'falling back to API');
    return undefined;
  }
  return prefill;
};
