import type { Locale } from '@intlify/core-base';

export interface Category {
  name: string;
  label: string;
  sub_category?: Category[];
}

export type Categories = Record<Locale, Category[]>;

export interface District {
  value: string;
  label: string;
  coordinates: number[];
  zoom: number;
}

export type Districts = Record<Locale, District[]>;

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

interface PricelistOption {
  name: string;
  /** the price is what the value adds to the product, maybe below zero */
  values: { name: string; price: CatalogMoney }[];
}

interface PricelistSet {
  name: string;
  sku: string | null;
  price: CatalogMoney;
  options: { name: string; value: string }[];
}

export interface PricelistProduct {
  /** detailed: with options and sets */
  type: 'simple' | 'detailed';
  slug: string | null;
  name: string;
  short_desc: string | null;
  sku: string | null;
  discontinued: boolean;
  price: CatalogMoney | null;
  options: PricelistOption[];
  sets: PricelistSet[];
}

export interface PricelistCategory {
  name: string;
  products: PricelistProduct[];
}

export interface Pricelist {
  categories: PricelistCategory[];
}

export interface CatalogPicture {
  path: string;
  src: string;
  srcset_webp: string;
  srcset_jpg: string;
}

export interface CatalogMoney {
  rub: number;
  /** euro, despite the name */
  usd: number;
}

export interface CatalogCategory {
  id: number;
  slug: string;
  name: string;
  title: string;
  description: string | null;
  image: CatalogPicture | null;
  layout: 'default' | 'simple';
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
}

export interface CatalogProduct {
  id: number;
  slug: string | null;
  sku: string;
  name: string;
  short_desc: string | null;
  description: string | null;
  image: CatalogPicture | null;
  discontinued: boolean;
  can_order: boolean;
  has_calculator: boolean;
  has_price_range: boolean;
  price: CatalogMoney;
  price_min: CatalogMoney;
  price_max: CatalogMoney;
  stock: {
    available: number;
    reserve: number;
    production_time_days: number;
  };
  external_content: boolean;
}

export interface CatalogCategoryWithProducts extends CatalogCategory {
  products: CatalogProduct[];
}

export interface CatalogResponse {
  categories: CatalogCategoryWithProducts[];
}

export interface CatalogOptionValue {
  id: number | null;
  name: string;
  price: CatalogMoney;
  key: string;
  conflicts: string[];
}

export interface CatalogProductOption {
  id: number;
  name: string;
  description: string | null;
  image: CatalogPicture | null;
  values: CatalogOptionValue[];
}

export interface CatalogAccessory {
  id: number;
  slug: string | null;
  sku: string;
  name: string;
  short_desc: string | null;
  price: CatalogMoney;
  can_order: boolean;
  discontinued: boolean;
  key: string;
}

export interface CatalogProductComponent {
  id: number;
  name: string;
  description: string | null;
  image: CatalogPicture | null;
  show_desc_in_tab: boolean;
  multi_select: boolean;
  max_qty: number;
  default_product_id: number | null;
  products: CatalogAccessory[];
}

export interface CatalogProductSet {
  id: number;
  name: string;
  sku: string | null;
  price: CatalogMoney;
  available: number;
  reserve: number;
  lead_time_days: number;
  production_time_days: number;
  discontinued: boolean;
  options: { option_id: number; value_id: number | null; value: string }[];
}

export interface CatalogGalleryImage {
  path: string;
  thumb: CatalogPicture;
  full: string;
  sizes: Record<string, string>;
}

export interface CatalogProductDetail extends CatalogProduct {
  title: string | null;
  subtitle: string | null;
  advantages: string | null;
  video: string | null;
  image_map: string | null;
  wiki_url: string | null;
  forum_url: string | null;
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
  order_comment: string | null;
  lead_time_days: number;
  max_per_order: number;
  main_image: CatalogPicture | null;
  gallery: CatalogGalleryImage[];
  options: CatalogProductOption[];
  sets: CatalogProductSet[];
  components: CatalogProductComponent[];
  categories: { id: number; slug: string; name: string }[];
  stock: CatalogProduct['stock'] & {
    expected: { final_assembly: number; ready_to_assembly: number; scheduled: number; total: number };
  };
}

export interface OrdersPrefill {
  locale: string;
  query: Record<string, any>;
  data: UserOrdersResponse;
}

export interface SessionUser {
  id: number;
  email: string | null;
}

export interface ProfileEmail {
  id: number | null;
  email: string;
  primary: boolean;
}

export interface ProfileDiscount {
  kind: string;
  title: string;
  percent_min: number;
  percent_max: number;
}

export interface UserProfile {
  id: number;
  email: string | null;
  name: string;
  surname: string;
  patronymic: string;
  emails: ProfileEmail[];
  discounts: ProfileDiscount[];
}

export interface CodeSent {
  email: string;
  resend_after: number;
}

export interface ApiErrorResponse {
  code: string;
  message: string;
  errors?: Record<string, string[]>;
}

declare module 'h3' {
  interface H3EventContext {
    wbOrder?: OrderPrefill;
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

export interface BasketItemOption {
  option_id: number;
  name: string;
  value_id: number | null;
  value: string;
}

export interface BasketItemComponent {
  component_id: number;
  product_id: number;
  sku: string | null;
  name: string;
  image: CatalogPicture | null;
  qty: number;
  price: CatalogMoney;
  in_stock: boolean;
  backorder: boolean;
  lead_time_days: number | null;
}

export interface BasketItem {
  id: string;
  product: {
    id: number;
    slug: string;
    sku: string | null;
    name: string;
    image: CatalogPicture | null;
    /** 0: no limit */
    max_per_order: number;
    has_calculator: boolean;
  };
  count: number;
  options: BasketItemOption[];
  components: BasketItemComponent[];
  set: { id: number; name: string | null; sku: string | null } | null;
  sku: string | null;
  retail_price: CatalogMoney;
  price: CatalogMoney;
  discount: { percent: number; description: string; applied: boolean } | null;
  components_price: CatalogMoney;
  total_price: CatalogMoney;
  sum: CatalogMoney;
  in_stock: boolean;
  backorder: boolean;
  lead_time_days: number | null;
  can_exchange_lead_time: boolean;
  exchange_lead_time: boolean;
}

export interface BasketLimited {
  component_id: number;
  name: string | null;
  max_qty: number;
  requested: number;
  message: string;
}

export interface Basket {
  items: BasketItem[];
  count: number;
  currency: Currency;
  items_sum: CatalogMoney;
  promocode_discount: CatalogMoney;
  bulk_discount: CatalogMoney;
  partner_discount: CatalogMoney;
  sum: CatalogMoney;
  discount: CatalogMoney;
  total: CatalogMoney;
  weight: number;
  promocode: {
    code: string;
    kind: 'percent' | 'fix' | 'delivery';
    notices: { type: string; severity: 'warning' | 'info'; message: string }[];
  } | null;
  free_delivery: boolean;
  order_allowed: boolean;
  max_lead_time_days: number | null;
  limited: BasketLimited[];
  merged: boolean;
}

export interface BasketValidation {
  ok: boolean;
  unavailable: string[];
  message: string | null;
}

export interface BasketComponentChoice {
  component_id: number;
  product_id: number;
  qty: number;
}

export interface BasketItemChoice {
  count: number;
  options: Record<number, number>;
  components: BasketComponentChoice[];
}

export interface CatalogConfiguration {
  product_id: number;
  count: number;
  can_order: boolean;
  options: {
    option_id: number;
    value_id: number | null;
    name: string;
    value: string;
    price: CatalogMoney;
    key: string;
  }[];
  components: {
    component_id: number;
    product_id: number;
    sku: string;
    name: string;
    qty: number;
    price: CatalogMoney;
    key: string;
  }[];
  set: { id: number; name: string; sku: string | null } | null;
  sku: string | null;
  price: CatalogMoney;
  components_price: CatalogMoney;
  total: CatalogMoney;
  sum: CatalogMoney;
  available: number;
  in_stock: boolean;
  lead_time_days: number | null;
  production_time_days: number | null;
  conflicts: { key: string; conflicts_with: string }[];
  limited: { component_id: number; name: string; max_qty: number; requested: number }[];
}
