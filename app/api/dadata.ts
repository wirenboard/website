const SUGGEST_URL = 'https://suggestions.dadata.ru/suggestions/api/4_1/rs/suggest';

export const suggestDadata = <T>(kind: 'address' | 'party', query: string, count: number) => {
  const config = useRuntimeConfig();
  return $fetch<{ suggestions: T[] }>(`${SUGGEST_URL}/${kind}`, {
    method: 'POST',
    headers: { Authorization: `Token ${config.public.dadataKey}` },
    body: { query, count },
  });
};
