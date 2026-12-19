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
  Payment = 'payment_unavailable',
}

export type PayerType = 'individual' | 'entity';
export type PaymentType = 'requisites' | 'card' | 'qr';

export interface AvailableDelivery {
  id: string;
  type: DeliveryType;
  title: string;
  days_min: number | null;
  days_max: number | null;
  address: string | null;
  map_url: string | null;
  price: number | null;
  total: number;
  currency: Currency;
  error: DeliveryError | null;
  free_delivery: boolean;
}

export type AvailableDeliveriesInfo = AvailableDelivery[];

export interface CustomerData {
  individual: {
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
}

export interface CheckoutPayer {
  fio: string;
  phone: string;
  additional: string;
  email: string;
  inn: string;
  kpp: string;
  org_name: string;
  address: string;
}

export interface CheckoutCountry {
  code: number;
  name: string;
}

export interface RecentAddress {
  city: string;
  address: string;
}

export interface RecentOrg {
  org_name: string;
  inn: string | null;
  kpp: string | null;
  address: string | null;
}

export interface PaymentsInfo {
  methods: PaymentType[];
  default: PaymentType;
}

export interface PromocodeNotice {
  type: string;
  message: string;
  severity: 'error' | 'warning' | 'info';
}

export type Currency = 'RUB' | 'EUR';

export interface CheckoutPrefill {
  payer_type: PayerType;
  payer: CheckoutPayer;
  delivery_type: string;
  delivery: Record<string, string | number>;
  countries: CheckoutCountry[];
  cdek_countries: number[];
  recent_addresses: RecentAddress[];
  recent_orgs: RecentOrg[];
  payments: PaymentsInfo;
  promocode_rejected: string | null;
  basket: Basket;
}

export interface OrderCreated {
  id: number;
  hash: string;
  payment_type: PaymentType;
  total: number;
  currency: Currency;
}

export type OrderStatusName = 'new' | 'agreed' | 'ready_to_ship' | 'sent' | 'partial_sent' | 'ready_for_pickup'
  | 'partial_ready_for_pickup' | 'cancelled';

export interface OrderPayment {
  id: number;
  status: OrderStatusName;
  pay_status: OrderPayStatusName;
  payment_type: PaymentType;
  total: CatalogMoney;
  paid: CatalogMoney;
  remain: CatalogMoney;
  can_pay_by_card: boolean;
  qr: { payload: string; image: string } | null;
  failure: { message: string; details: Record<string, unknown> } | null;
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

export type OrderPayStatusName = 'not_paid' | 'paid' | 'partial';

export interface UserOrder {
  id: number;
  hash: string;
  created: number;
  email: string | null;
  org_name: string | null;
  status: OrderStatusName;
  pay_status: OrderPayStatusName;
  total: CatalogMoney;
  language: string | null;
  can_cancel: boolean;
  can_upd: boolean;
}

export interface UserOrders {
  orders: UserOrder[];
  pagination: { page: number; per_page: number; pages: number; total: number };
}

export interface UserOrderItem {
  slug: string | null;
  name: string | null;
  short_desc: string | null;
  sku: string | null;
  image: string | null;
  options: { name: string | null; value: string }[];
  is_accessory: boolean;
  discount: number;
  price_modify: CatalogMoney;
  price: CatalogMoney;
  sum: CatalogMoney;
  count: number;
}

export interface UserOrderShipment {
  date: number;
  sum: CatalogMoney;
  items: { name: string | null; count: number }[];
  cdek_tracking_number: string | null;
  cdek_tracking_url: string | null;
  manual_tracking_number: string | null;
  receipt_url: string | null;
}

export interface UserOrderCustomer {
  fio: string | null;
  email: string | null;
  phone: string | null;
  full_address: string;
  comment: string | null;
  org: {
    name: string | null;
    address: string | null;
    inn: string | null;
    kpp: string | null;
    bank_name: string | null;
    account: string | null;
    corr_account: string | null;
    bik: string | null;
  } | null;
}

export interface UserOrderShortage {
  sku: string | null;
  shortage: number;
  out_of_stock: boolean;
  production_time_days: number | null;
  expected: { final_assembly: number; ready_to_assembly: number; scheduled: number; total: number };
}

export interface UserOrderInfo extends OrderPayment {
  hash: string;
  created: number;
  language: string | null;
  is_overpayment: boolean;
  reserve_until: number | null;
  payment_date: number | null;
  lead_time_days: number;
  show_fulfillment_plan: boolean;
  shortages: UserOrderShortage[];
  is_owner: boolean;
  can_cancel: boolean;
  can_upd: boolean;
  customer: UserOrderCustomer | null;
  payments: { created: number; cost: number; receipt_url: string | null }[];
  shipments: UserOrderShipment[];
  delivery: {
    type: string | null;
    name: string;
    is_pickup: boolean;
    track_number: string | null;
    tracking_url: string | null;
    weight: number;
    amount: CatalogMoney;
  };
  items: UserOrderItem[];
}

export interface UserOrderRepeated {
  unavailable: string[];
  basket: Basket;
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
