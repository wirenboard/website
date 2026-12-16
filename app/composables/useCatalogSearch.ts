import { searchCatalog } from '~/api/catalog';
import type { CatalogProduct } from '#shared/types';

const MIN_QUERY_LENGTH = 3;
const DEBOUNCE_MS = 600;

export const useCatalogSearch = () => {
  const { locale } = useI18n();
  const query = ref('');
  const results = ref<CatalogProduct[] | null>(null);
  const pending = ref(false);

  let timer: ReturnType<typeof setTimeout> | undefined;
  let abort: AbortController | undefined;

  watch(query, (value) => {
    clearTimeout(timer);
    abort?.abort();
    pending.value = false;
    const trimmed = value.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      results.value = null;
      return;
    }
    timer = setTimeout(async () => {
      pending.value = true;
      abort = new AbortController();
      try {
        results.value = await searchCatalog(locale.value, trimmed, abort.signal);
        pending.value = false;
      } catch (error) {
        if ((error as Error)?.name !== 'AbortError') {
          pending.value = false;
          throw error;
        }
      }
    }, DEBOUNCE_MS);
  });

  onScopeDispose(() => {
    clearTimeout(timer);
    abort?.abort();
  });

  return { query, results, pending };
};
