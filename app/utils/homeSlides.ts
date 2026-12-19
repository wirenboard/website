/**
 * Slides of the home page carousel (components/home/HomeSlider.vue), as on the current
 * wirenboard.com home. `to` as in SiteNavItem: a path inside the site without the locale or a full
 * URL. The pictures (a device on coloured circles) are those of the current site.
 *
 * A copy of the "main-gallery" block of the shop's admin (wirenboard.ru, frontend/views/site/index.php):
 * the shop has no API for it yet, so a change of the slides there has to be made here too.
 */
export interface HomeSlide {
  /** The kind of device, above the name. */
  kind: string;
  name: string;
  text: string;
  to: string;
  image: string;
}

const OLD_SITE = 'https://wirenboard.com';

const images = {
  wb8: `${OLD_SITE}/storage/source/1/d_GAc5e5HJ7UMkFbXzp2FlLLNaRwo82Y.png`,
  // the English slide has a picture of its own
  wb8En: `${OLD_SITE}/storage/source/1/r5236hRPi-KgkKrUueZ9o2Is17_6o0Pn.png`,
  mge: `${OLD_SITE}/storage/source/1/4V9r_ovJYZOjNHRVR84neClf9FpIi4V9.png`,
  mai6: `${OLD_SITE}/statics/content/content/639828d95c56f.png`,
  ref: `${OLD_SITE}/statics/content/content/618565770fdc2.png`,
  msw: `${OLD_SITE}/statics/content/content/5d134ba2cd3f9.png`,
};

const ru: HomeSlide[] = [
  {
    kind: 'Контроллер для автоматизации на базе Linux',
    name: 'Wiren Board 8',
    text: 'Модульный программируемый контроллер для автоматизации и мониторинга',
    to: '/product/wiren-board-8',
    image: images.wb8,
  },
  {
    kind: 'Мульти-протокольный шлюз',
    name: 'WB-MGE v.3',
    text: 'Преобразователь интерфейсов RS-485, Ethernet, Wi-Fi, WBIO',
    to: '/product/wb-mge-v3',
    image: images.mge,
  },
  {
    kind: 'Модуль аналогового ввода с RS-485 (Modbus RTU)',
    name: 'WB-MAI6',
    text: 'Подключайте датчики температуры всех распространённых типов, термопары, сигналы 4-20мА и прочие стандартные сигналы к контроллеру Wiren Board или любому устройству с поддержкой Modbus RTU',
    to: '/product/wb-mai6',
    image: images.mai6,
  },
  {
    kind: 'Сетевые карты для холодильников',
    name: 'WB-REF',
    text: 'Подключайте лари, горки и морозильные камеры с контроллерами Danfoss, Carel и Eliwell к вашей SCADA или контроллеру с поддержкой Modbus RTU',
    to: `${OLD_SITE}/ru/catalog/ref-modbus-adapters/`,
    image: images.ref,
  },
  {
    kind: 'Настенный комбинированный датчик 8-в-1 c RS-485, Modbus RTU',
    name: 'WB-MSW v.4',
    text: 'Датчик температуры, влажности, освещенности, движения, уровня шума, концентрации CO2 и летучих органических соединений с ИК-передатчиком. Предназначен для контроля климата в жилых и офисных помещениях. Является средством измерения',
    to: '/product/wb-msw-v4',
    image: images.msw,
  },
];

const en: HomeSlide[] = [
  {
    kind: 'Programmable Automation Controller',
    name: 'Wiren Board 8',
    text: 'Modular Linux-powered controller for automation and monitoring',
    to: '/product/wiren-board-8',
    image: images.wb8En,
  },
  {
    kind: 'Multi-protocol gateway',
    name: 'WB-MGE v.3',
    text: 'RS-485, Ethernet, Wi-Fi, WBIO interface converter',
    to: '/product/wb-mge-v3',
    image: images.mge,
  },
  {
    kind: 'RS-485 Modbus RTU Analog input module',
    name: 'WB-MAI6',
    text: 'Supports all common types of temperature sensors, thermocouples, 4-20mA signals, and other standard analog signals',
    to: '/product/wb-mai6',
    image: images.mai6,
  },
  {
    kind: 'Refrigerator network cards',
    name: 'WB-REF',
    text: 'Connect chests, slide and freezers with Danfoss, Carel and Eliwell controllers to your SCADA or Modbus RTU controller',
    to: `${OLD_SITE}/en/catalog/ref-modbus-adapters/`,
    image: images.ref,
  },
  {
    kind: 'RS-485 Modbus RTU hybrid 8-in-1 wall-mounted sensor',
    name: 'WB-MSW v.4',
    text: 'Hybrid digital sensor of temperature, humidity, illumination, noise, CO2 and VOC level, has IR blaster. Designed for climate control in residential and office premises.',
    to: '/product/wb-msw-v4',
    image: images.msw,
  },
];

export const homeSlides = (locale: string) => (locale === 'en' ? en : ru);
