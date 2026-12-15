import type { Locale } from '@intlify/core-base';

export interface Category {
  name: string;
  label: string;
  sub_category?: Category[];
}

export interface Categories {
  [locale: Locale]: Category[];
}

export interface District {
  value: string;
  label: string;
  coordinates: number[];
  zoom: number;
}

export interface Districts {
  [locale: Locale]: District[];
}

interface ProductOption {
  id: number;
  name: string;
  image: string;
  description: string;
}

export interface Product {
  locale: Locale;
  id: number;
  name: string;
  type: string;
  title: string;
  sub_title: string;
  discontinued: number;
  can_order: number | boolean;
  price: number;
  price_min?: number;
  price_max?: number;
  items: {
    available: number;
    scheduled: number;
    schedule_unit: 'days' | 'weeks' | 'months';
    inv_final_assembly: number;
    inv_ready_to_assembly: number;
    inv_scheduled: number;
  };
  options: ProductOption[];
  components: ProductOption[];
  use_cases: string[];
}

export interface ProductPrefill {
  article: string;
  locale: string;
  product: Product;
}

/**
 * X-WB-Order: всё, что страница оформления заказа запрашивала бы при SSR у PHP
 * (/order/prefill-info/, /order/payments/, /order/delivery/), собранное PHP заранее и переданное
 * вместе с запросом (server/middleware/order-prefill.ts, app/composables/useOrderPrefill.ts).
 * params/query — с какими параметрами собраны payments и deliveryOptions: подсказка годится,
 * только если страница стартует с них же.
 * Любая часть может отсутствовать (PHP её не прислал или middleware отбросил как невалидную) —
 * тогда страница запрашивает именно её у API как обычно, остальные части используются.
 */
export interface OrderPrefill {
  locale: string;
  orderInfo?: OrderInfo;
  payments?: { params: Record<string, any>; data: PaymentsInfo };
  deliveryOptions?: { query: Record<string, any>; data: AvailableDeliveriesInfo };
}

interface Price {
  amount: string;
  currency: 'rub' | 'usd';
}

interface PriceWithHint {
  primary: Price;
  secondary: Price | null;
}

interface PricelistOptionValue {
  label: string;
  delta: (PriceWithHint & { sign: '+' | '-' }) | null;
}

interface PricelistOption {
  name: string;
  values: PricelistOptionValue[];
}

interface PricelistSet {
  name: string;
  options: { name: string; value: string }[];
  sku: string;
  price: PriceWithHint;
}

export interface PricelistProduct {
  type: 'simple' | 'detailed';
  slug: string;
  name: string;
  short_desc: string;
  sku: string;
  price?: PriceWithHint | null;
  base_config_price?: PriceWithHint;
  options?: PricelistOption[];
  sets?: PricelistSet[];
}

export interface PricelistCategory {
  name: string;
  products: PricelistProduct[];
}

export interface Pricelist {
  categories: PricelistCategory[];
}

export interface PricelistPrefill {
  locale: string;
  pricelist: Pricelist;
}

export interface OrdersPrefill {
  locale: string;
  query: Record<string, any>;
  data: UserOrdersResponse;
}

declare module 'h3' {
  interface H3EventContext {
    wbProduct?: ProductPrefill;
    wbOrder?: OrderPrefill;
    wbPricelist?: PricelistPrefill;
    wbOrders?: OrdersPrefill;
    wbOrderInfo?: OrderInfoPrefill;
  }
}

export type Video = [string, string, string, any?];

export type PhotoLink = [string, string, string?, string?];

export type LogoLink = [string, string, string];

export enum DeliveryType {
  Courier = 'courier',
  Pickup = 'pickup',
  Point = 'point',
  Taxi = 'todoor',
}

export const RUSSIA_ID = 643;

// Delivery error codes, mirror Delivery::ERROR_* on the backend
export enum DeliveryError {
  Network = 'network_error', // failed to reach the delivery service, worth retrying later
  AddressUnavailable = 'address_unavailable', // service replied, no delivery to this address
}

export enum OrderErrorKind {
  Payment = 'payment_error', // payment method rejected/unavailable
}

export interface AvailableDelivery {
  id: string;
  type: string;
  daysMin: number | null;
  daysMax: number | null;
  title: string;
  address: string | null;
  mapUrl: string | null;
  price: number | null; // цена доставки в валюте локали; null — ещё не посчитана / ошибка
  total: number; // итог заказа с этой доставкой в той же валюте (то, что покажет «ИТОГО»)
  error?: DeliveryError | false | null; // false/null - no error
  freeDelivery: boolean;
}

export type AvailableDeliveriesInfo = AvailableDelivery[];

export interface CustomerData{
  individual:{
    fio: string;
    phone: string;
    additional: string;
    email: string;
    comment: string;
  };
  entity: {
    fio: string;
    phone: string;
    additional: string;
    inn: string;
    kpp: string;
    orgName: string;
    address: string;
    email: string;
    comment: string;
  };
  payerType: 'individual' | 'entity';
}

export interface RecentAddress {
  city: string;
  postcode: string;
  address: string;
}

export interface RecentOrg {
  inn: string;
  kpp: string;
  orgName: string;
  address: string;
}

export interface PaymentsInfo {
  methods: string[];
  default: string;
}

export interface PromocodeNotice {
  type: 'invalid_code' | 'payer_type' | 'sum_from' | 'capped' | 'outbid';
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export type Currency = 'RUB' | 'EUR';

/**
 * Разбивка суммы корзины для страницы оформления заказа (/order/prefill-info/ и /basket/promocode/).
 * Суммы — в валюте `currency`; её выбирает бэкенд по локали (ru — рубли, иначе евро), фронт
 * только форматирует. Итог заказа — `AvailableDelivery.total` у выбранной доставки, в той же валюте.
 */
export interface BasketPricing {
  currency: Currency;
  itemsSum: number;
  promocodeDiscount: number;
  bulkDiscount: number;
  partnerDiscount: number;
}

/**
 * basketData как его шлёт бэкенд: новые поля BasketPricing плюс старые *Rub (всегда рубли), которые
 * бэкенд оставляет на переходный период. Если новых полей нет (PHP ещё не выкачен или откачен), фронт
 * берёт старые и считает валюту рублями — см. normalizePricing в app/pages/order.vue.
 * TODO: убрать *Rub и Partial, когда бэкенд с новыми полями подтверждённо выкачен везде.
 */
export interface BasketPricingResponse extends Partial<BasketPricing> {
  itemsSumRub?: number;
  promocodeDiscountRub?: number;
  bulkDiscountRub?: number;
  partnerDiscountRub?: number;
}

export interface BasketData extends BasketPricingResponse {
  cost: number; // сумма корзины в рублях — для проверки «корзина пуста»
  weight: number; // кг
}

export interface OrderInfo {
  payerType: string;
  payerData: CustomerData;
  deliveryType: string;
  deliveryData: Record<string, string>;
  promocode: string;
  promocodeNotices: PromocodeNotice[];
  basketData: BasketData;
  countries: Record<number, string>;
  cdekCountries: number[];
  recentAddresses?: RecentAddress[];
  recentOrgs?: RecentOrg[];
}

export interface Tariff {
  calendar_max: number;
  calendar_min: number;
  delivery_date_range: { min: string; max: string };
  delivery_mode: number;
  delivery_sum: number;
  period_max: number;
  period_min: number;
  tariff_code: number;
  tariff_description: string;
  tariff_name: string;
}

export interface UserOrder {
  id: number;
  created: number;
  email: string;
  orgName: string | null;
  status: number;
  payStatus: number;
  sum: number;
  language: string;
  rate: number;
  canCancel: boolean;
  canUpd: boolean;
}

export interface UserOrdersResponse {
  orders: UserOrder[];
  pagination: {
    page: number;
    pageSize: number;
    pageCount: number;
    totalCount: number;
  };
}

export interface UserOrderItemOption {
  name: string;
  value: string;
}

export interface UserOrderItem {
  slug: string;
  name: string;
  shortDesc: string;
  sku: string | null;
  image: string | null;
  options: UserOrderItemOption[];
  discount: number;
  priceModify: number;
  price: number;
  sum: number;
  count: number;
}

export interface UserOrderPayment {
  createdAt: number;
  cost: number;
  ofdLink: string | null;
}

export interface UserOrderShipment {
  dateAt: number;
  sum: number;
  items: { name: string; count: number }[];
  cdekTrackingNumber: string | null;
  cdekTrackingUrl: string | null;
  manualTrackingNumber: string | null;
  ofdLink: string | null;
}

export interface UserOrderCustomer {
  fio: string;
  email: string;
  phone: string;
  fullAddress: string;
  comment: string | null;
  org: {
    name: string;
    address: string;
    inn: string;
    kpp: string;
    bankname: string;
    rsch: string;
    ksch: string;
    bik: string;
  } | null;
}

export interface UserOrderDelivery {
  typeText: string;
  isPickup: boolean;
  pickupPageUrl: string;
  trackNumber: string | null;
  trackingUrl: string | null;
  estimatedWeight: number;
  deliveryAmount: number;
}

/**
 * /user/orders/{id-or-hash} — страница "Заказ №…" (app/pages/user/orders/[id].vue), Vue-замена
 * order/info/<id> и, для hash вместо числового id, order/info/?hash=…. Состав —
 * OrderInfoApiData::build() в бэкенде.
 *
 * customer — персональные данные покупателя; их отдают, только когда текущий пользователь и есть
 * владелец заказа (Order::isOwner() на бэкенде) — для доступа по hash это не всегда так. null
 * вместе с isGuest различает, что показать вместо этого блока: "войдите, чтобы увидеть" или
 * "у вас нет доступа".
 */
export interface UserOrderInfo {
  id: number;
  created: number;
  language: string;
  rate: number;
  sum: number;
  status: number;
  payStatus: number;
  paymentsRemain: number;
  paymentsTotal: number;
  isOverpayment: boolean;
  canPayByCard: boolean;
  payUrl: string | null;
  reserve: { at: number; expiresInText: string | null } | null;
  paymentDateAt: number | null;
  leadTimeDays: number;
  showFulfillmentPlan: boolean;
  whatPreventsShipping: { sku: string; shortage: number; pendingText: string }[] | null;
  isGuest: boolean;
  customer: UserOrderCustomer | null;
  payments: UserOrderPayment[];
  shipments: UserOrderShipment[];
  delivery: UserOrderDelivery;
  items: UserOrderItem[];
}

/**
 * X-WB-OrderInfo: то, что страница "Заказ №…" иначе запрашивала бы при SSR у PHP
 * (/ng/api/v1/user/orders/{id-or-hash}), собранное PHP заранее и переданное вместе с запросом
 * (server/middleware/order-info-prefill.ts, app/composables/useOrderInfoPrefill.ts). id — тот же
 * параметр, числовой id заказа или его hash, строкой в обоих случаях.
 */
export interface OrderInfoPrefill {
  locale: string;
  id: string;
  data: UserOrderInfo;
}

export interface Destination {
  city_code: number;
  city: string;
  type: string;
  postal_code: string;
  country_code: string;
  region: string;
  have_cashless: boolean;
  have_cash: boolean;
  allowed_cod: boolean;
  is_dressing_room: boolean;
  code: string;
  name: string;
  address: string;
  work_time: string;
  location: [number, number];
  weight_min: number;
  weight_max: number;
  dimensions: any;
}

export interface NewsListItem {
  id: number;
  alias: string;
  title: string;
  date: number; // unix time, seconds
  updated: number;
  snippet: string;
  preview: NewsPreview | null;
}

export interface NewsPicture {
  url: string;
  // null when the shop could not read the file
  width: number | null;
  height: number | null;
}

export interface NewsPreview extends NewsPicture {
  urlSmall: string;
  urlJpeg: string;
}

export interface NewsListResponse {
  items: NewsListItem[];
  pagination: {
    page: number;
    pageSize: number;
    pageCount: number;
    totalCount: number;
  };
}

export interface NewsItem extends NewsListItem {
  language: string;
  seoTitle: string | null;
  seoDescription: string | null;
  image: NewsPicture | null;
  ogImage: string | null;
  content: string;
  related: NewsListItem[];
}
