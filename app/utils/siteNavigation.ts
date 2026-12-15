/**
 * Site menu: the header nav, the mobile nav and the footer columns are all built from it.
 *
 * `to` is either a path inside the site without the locale ('/articles', resolved with
 * useLocalePath()) or a full URL (https://, mailto:). Pages this site does not have yet link to
 * the current wirenboard.com.
 */
export interface SiteNavItem {
  label: string;
  to: string;
  children?: SiteNavItem[];
  /** Shown in one place only; both when omitted. */
  only?: 'header' | 'footer';
}

export interface SiteContacts {
  email: string;
  phones: { label: string; href: string }[];
  socials: { name: 'telegram' | 'github' | 'peertube' | 'linkedin'; label: string; href: string }[];
}

/** A crumb of <PageHeading>; `to` as in SiteNavItem, none for the current page. */
export interface Breadcrumb {
  label: string; to?: string;
}

const OLD_SITE = 'https://wirenboard.com';

export const isExternalLink = (to: string) => /^[a-z][a-z0-9+.-]*:/i.test(to);

const ru: SiteNavItem[] = [
  {
    label: 'О компании',
    to: '/about_company',
    children: [
      { label: 'О Wiren Board', to: '/about_company' },
      { label: 'Контакты', to: '/contacts' },
      { label: 'Интеграторы', to: '/integrators' },
      { label: 'Партнеры', to: '/partners' },
      { label: 'Новости', to: '/news' },
      { label: 'Работа у нас', to: '/jobs' },
      { label: 'Буклеты и каталоги', to: '/booklets' },
      { label: 'СМИ и блогерам', to: '/media-support' },
    ],
  },
  {
    label: 'Оборудование',
    to: `${OLD_SITE}/catalog/`,
    children: [
      { label: 'Контроллеры', to: `${OLD_SITE}/catalog/kontrollery/` },
      { label: 'Модули для контроллеров', to: `${OLD_SITE}/catalog/wb-extensions/` },
      { label: 'Датчики', to: `${OLD_SITE}/catalog/sensors/` },
      { label: 'Модули реле WB-MR', to: `${OLD_SITE}/catalog/wb-mr-relay-modules/` },
      { label: 'Многоканальные счетчики электроэнергии', to: `${OLD_SITE}/catalog/wb-map-energy-meters/` },
      { label: 'Диммеры для освещения', to: `${OLD_SITE}/catalog/dimmers/` },
      { label: 'Сетевые карты для холодильников', to: `${OLD_SITE}/catalog/ref-modbus-adapters/` },
      { label: 'HMI-панели на Android', to: `${OLD_SITE}/catalog/hmi/` },
      { label: 'Прочие устройства', to: `${OLD_SITE}/catalog/procee/` },
      { label: 'Комплектующие', to: `${OLD_SITE}/catalog/accessories/`, only: 'header' },
      { label: 'Демо-чемоданы', to: `${OLD_SITE}/ru/product/WB-demo-kit/`, only: 'header' },
      { label: 'Сняты с производства', to: `${OLD_SITE}/ru/catalog/discontinued/`, only: 'header' },
      { label: 'Восстановленные устройства', to: `${OLD_SITE}/ru/pages/refurbished/`, only: 'header' },
      { label: 'WIRENBOARD PRO', to: `${OLD_SITE}/ru/catalog/wirenboard-pro/` },
      { label: 'Прайс-лист', to: '/catalog/pricelist' },
    ],
  },
  { label: 'Статьи', to: '/articles' },
  {
    label: 'Софт',
    to: '/programmirovanie-kontrollerov',
    children: [
      { label: 'Wiren Board Cloud', to: '/cloud' },
      { label: 'Демо-доступ к контроллеру', to: '/demo' },
      { label: 'Возможности программирования контроллеров', to: '/programmirovanie-kontrollerov' },
      { label: 'Встроенное веб-приложение', to: '/wb-software' },
      { label: 'Веб-конструктор интерфейсов', to: '/deveditor' },
      { label: 'Интеграции с системами на базе Wiren Board', to: '/integrations' },
    ],
  },
  { label: 'Где применяется', to: '/solutions' },
  {
    label: 'Поддержка',
    to: 'https://support.wirenboard.com/',
    children: [
      { label: 'Документация', to: `${OLD_SITE}/wiki/index.php/Центр_документации` },
      { label: 'Обучение', to: '/video-education' },
      { label: 'Портал техподдержки', to: 'https://support.wirenboard.com/' },
      { label: 'Видеообзоры', to: '/video' },
      { label: 'Гарантийные обязательства', to: '/warranty' },
      { label: 'Условия возврата', to: '/return-conditions' },
      { label: 'Условия для компаний', to: '/for-integrators' },
      { label: 'Как купить', to: '/purchase-terms' },
      { label: 'Сертификаты', to: '/certificate' },
      { label: 'Конференция и выставка WBCE', to: '/wbce' },
      { label: 'Политика обработки персональных данных', to: '/personal-data-policy', only: 'footer' },
    ],
  },
];

const en: SiteNavItem[] = [
  {
    label: 'About us',
    to: '/about_company',
    children: [
      { label: 'About us', to: '/about_company' },
      { label: 'Contacts', to: '/contacts' },
      { label: 'Partners', to: '/partners' },
      { label: 'Integrators', to: '/integrators' },
      { label: 'News', to: '/news' },
      { label: 'Jobs', to: '/jobs' },
      { label: 'Booklets', to: '/booklets' },
    ],
  },
  {
    label: 'Catalog',
    to: `${OLD_SITE}/catalog/`,
    children: [
      { label: 'Controllers', to: `${OLD_SITE}/catalog/kontrollery/` },
      { label: 'Extension modules', to: `${OLD_SITE}/catalog/wb-extensions/` },
      { label: 'Sensors', to: `${OLD_SITE}/catalog/sensors/` },
      { label: 'Relay modules WB-MR', to: `${OLD_SITE}/catalog/wb-mr-relay-modules/` },
      { label: 'Multi-circuit energy meters', to: `${OLD_SITE}/catalog/wb-map-energy-meters/` },
      { label: 'Refrigeration controllers networking cards', to: `${OLD_SITE}/catalog/ref-modbus-adapters/` },
      { label: 'Light dimmers', to: `${OLD_SITE}/catalog/dimmers/` },
      { label: 'Other devices', to: `${OLD_SITE}/catalog/procee/` },
      { label: 'Components', to: `${OLD_SITE}/catalog/accessories/` },
      { label: 'Demo kit', to: `${OLD_SITE}/en/product/WB-demo-kit/` },
      { label: 'Discontinued', to: `${OLD_SITE}/en/catalog/discontinued/` },
      { label: 'WIRENBOARD PRO', to: `${OLD_SITE}/en/catalog/wirenboard-pro/` },
      { label: 'Price list', to: '/catalog/pricelist' },
    ],
  },
  { label: 'Solutions', to: '/solutions' },
  {
    label: 'Software',
    to: '/demo',
    children: [
      { label: 'Demo access to the controller', to: '/demo' },
      { label: 'Wiren Board Cloud', to: '/cloud' },
    ],
  },
  {
    label: 'Support',
    to: `${OLD_SITE}/wiki/Documentation/en`,
    children: [
      { label: 'Documentation', to: `${OLD_SITE}/wiki/Documentation/en` },
      { label: 'Technical support', to: 'mailto:info@wirenboard.com?subject=Support%20Request' },
      { label: 'Certificates', to: '/certificate' },
      { label: 'Purchase terms', to: '/purchase-terms' },
      { label: 'Warranties', to: '/warranty' },
    ],
  },
];

const contacts: Record<string, SiteContacts> = {
  ru: {
    email: 'info@wirenboard.com',
    phones: [{ label: '+7 (495) 150-66-19', href: 'tel:+74951506619' }],
    socials: [
      { name: 'telegram', label: 'Telegram', href: 'https://t.me/wirenboard_official' },
      { name: 'github', label: 'GitHub', href: 'https://github.com/wirenboard' },
      { name: 'peertube', label: 'PeerTube', href: 'https://peertube.wirenboard.com' },
    ],
  },
  en: {
    email: 'info@wirenboard.com',
    phones: [
      { label: '+7 706 430 6619', href: 'tel:+77064306619' },
      { label: '+49 3046690053', href: 'tel:+493046690053' },
    ],
    socials: [
      { name: 'github', label: 'GitHub', href: 'https://github.com/wirenboard' },
      { name: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/company/wirenboard' },
    ],
  },
};

const withoutPlacement = (items: SiteNavItem[], hidden: 'header' | 'footer'): SiteNavItem[] =>
  items
    .filter((item) => item.only !== hidden)
    .map((item) => (item.children ? { ...item, children: withoutPlacement(item.children, hidden) } : item));

/** Menu items for the header (`placement: 'header'`) or the footer columns. */
export const siteNavigation = (locale: string, placement: 'header' | 'footer') =>
  withoutPlacement(locale === 'en' ? en : ru, placement === 'header' ? 'footer' : 'header');

export const siteContacts = (locale: string) => contacts[locale] ?? contacts.ru!;

export const organizationAddress = (locale: string) => (locale === 'en'
  ? { '@type': 'PostalAddress', addressLocality: 'Astana', addressCountry: 'KZ' }
  : {
    '@type': 'PostalAddress',
    streetAddress: 'Лихачевский проезд, 6с1, 4 этаж',
    addressLocality: 'Долгопрудный',
    addressRegion: 'Московская область',
    addressCountry: 'RU',
  });

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export const organizationContactPoints = (locale: string, siteContacts: SiteContacts) => [
  {
    '@type': 'ContactPoint',
    contactType: 'sales',
    telephone: siteContacts.phones.map((phone) => phone.href.replace(/^tel:/, '')),
    email: siteContacts.email,
    availableLanguage: locale === 'en' ? ['English', 'Russian'] : ['Russian'],
    hoursAvailable: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: WEEKDAYS,
      opens: locale === 'en' ? '09:00:00+01:00' : '10:00:00+03:00',
      closes: locale === 'en' ? '16:00:00+01:00' : '18:00:00+03:00',
    },
  },
  {
    '@type': 'ContactPoint',
    contactType: 'technical support',
    url: 'https://support.wirenboard.com/',
    availableLanguage: ['Russian', 'English'],
  },
];
