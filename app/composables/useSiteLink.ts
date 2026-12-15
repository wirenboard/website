import { withHomeSlash } from '#shared/seo';
import type { SiteNavItem } from '~/utils/siteNavigation';

/**
 * Resolves a menu link (app/utils/siteNavigation.ts): a path inside the site gets the current
 * locale ('/' — the home, '/ru/'), a full URL is kept. `isActive` tells whether the current page is at that path or below it.
 */
export const useSiteLink = () => {
  const localePath = useLocalePath();
  const route = useRoute();

  const { locales } = useI18n();

  const resolve = (to: string) => (isExternalLink(to) ? to : withHomeSlash(localePath(to)));

  // Menu links are given without the locale: compare paths without it.
  const withoutLocale = (path: string) => {
    const codes = locales.value.map((item) => (typeof item === 'string' ? item : item.code));
    const [, first, ...rest] = path.replace(/\/+$/, '').split('/');
    return codes.includes(first as never) ? `/${rest.join('/')}` : path.replace(/\/+$/, '') || '/';
  };

  const isActive = (item: SiteNavItem): boolean => {
    if (item.children?.some(isActive)) return true;
    if (isExternalLink(item.to)) return false;
    const path = withoutLocale(item.to);
    const current = withoutLocale(route.path);
    return current === path || current.startsWith(`${path}/`);
  };

  return { resolve, isActive };
};
