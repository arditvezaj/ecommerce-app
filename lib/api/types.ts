/** Types mirroring the backend's /store/* presenters (ecommerce-backend/src/store). */

export interface Paginated<T> {
  data: T[];
  meta: { page: number; pageSize: number; totalItems: number; totalPages: number };
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
}

export interface Customer {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  status: string;
  /** False until the customer confirms their email. Undefined on servers without verification: treat as verified. */
  emailVerified?: boolean;
  createdAt: string;
}

export interface AuthResponse {
  customer: Customer;
  tokens: Tokens;
}

/** Reset with the 6-digit code from the email (plus the email), or with the token from its link. */
export type ResetPasswordInput = ({ email: string; code: string } | { token: string }) & { newPassword: string };

export interface ShippingMethod {
  id: string;
  name: string;
  code: string;
  price: number;
  estimatedDays: number | null;
  description: string | null;
  freeShippingThreshold: number | null;
}

export interface PaymentMethod {
  id: string;
  name: string;
  code: string;
  provider: string | null;
  description: string | null;
  /** Paid in the app (Stripe Payment Sheet). The server lists online methods only while Stripe is configured. */
  online?: boolean;
}

export interface StoreConfig {
  storeName: string;
  storeDescription: string;
  storeLogoUrl: string | null;
  currency: string;
  supportEmail: string | null;
  shippingMethods: ShippingMethod[];
  paymentMethods: PaymentMethod[];
  /** Null when card payment is off on the server. */
  stripePublishableKey?: string | null;
}

/** Home-screen banner: deal, seasonal sale, giveaway… */
export interface Promotion {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  badge: string | null;
  ctaLabel: string | null;
  /** Colour theme key: teal, holiday, night, gold, plum (unknown keys fall back to teal). */
  theme: string;
  imageUrl: string | null;
  link: { type: "NONE" | "CATEGORY" | "BRAND" | "PRODUCT" | "SEARCH" | "FEATURED"; value: string | null };
  endsAt: string | null;
  coupon: { code: string; type: "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING"; value: number; minimumOrderValue: number | null } | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  parentId: string | null;
  displayOrder: number;
  productCount: number;
  children?: Category[];
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description: string;
  logoUrl: string | null;
  productCount: number;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  options: Record<string, unknown>;
  size?: string;
  color?: string;
  price: number;
  stockQuantity: number;
  inStock: boolean;
}

export interface RatingSummary {
  average: number;
  count: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  shortDescription: string;
  price: number;
  basePrice: number;
  discountPrice: number | null;
  onSale: boolean;
  currency: string;
  images: ProductImage[];
  thumbnailUrl: string | null;
  variants: ProductVariant[];
  category: { id: string; name: string; slug: string } | null;
  brand: { id: string; name: string; slug: string } | null;
  stockQuantity: number;
  inStock: boolean;
  featured: boolean;
  rating: RatingSummary;
}

export interface ProductDetail extends Product {
  relatedProducts: Product[];
}

export type ProductSort = "newest" | "price" | "name";

export interface ProductQuery {
  search?: string;
  categorySlug?: string;
  brandId?: string;
  /** Comma-separated brand ids. */
  brandIds?: string;
  brandSlug?: string;
  minPrice?: number;
  maxPrice?: number;
  featured?: boolean;
  inStock?: boolean;
  onSale?: boolean;
  sortField?: ProductSort;
  sortDirection?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  createdAt: string;
}

export interface MyReview extends Review {
  productName: string | null;
  status: "pending" | "approved" | "rejected" | string;
}

export interface ReviewsPage extends Paginated<Review> {
  summary: { average: number; count: number; distribution: Record<string, number> };
}

export interface CartLine {
  id: string;
  productId: string;
  variantId: string | null;
  name: string;
  variantName: string | null;
  sku: string;
  imageUrl: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  taxRate: number;
  available: boolean;
  unavailableReason: string | null;
  maxQuantity: number;
}

export interface CartSummary {
  itemCount: number;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  shippingTotal: number;
  total: number;
  currency: string;
  coupon: { id: string; code: string; type: string; value: number } | null;
  couponError?: string;
  shippingMethod: { id: string; name: string; price: number } | null;
  shippingError?: string;
}

export interface Cart {
  items: CartLine[];
  summary: CartSummary;
}

export interface CartItemInput {
  productId: string;
  variantId?: string;
  quantity: number;
}

export interface CouponValidation {
  valid: boolean;
  coupon: { code: string; type: string; value: number } | null;
  discountTotal: number;
  reason: string | null;
}

export interface Address {
  id: string;
  label: string | null;
  name: string;
  phone: string | null;
  line1: string;
  line2: string | null;
  city: string;
  region: string | null;
  postalCode: string | null;
  country: string;
  isDefault: boolean;
}

export type AddressInput = Omit<Address, "id" | "isDefault" | "label" | "phone" | "line2" | "region" | "postalCode"> & {
  label?: string;
  phone?: string;
  line2?: string;
  region?: string;
  postalCode?: string;
  isDefault?: boolean;
};

export type OrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled" | "refunded";

export interface OrderItem {
  id: string;
  productId: string | null;
  variantId: string | null;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  imageUrl: string | null;
}

export interface OrderAddress {
  name?: string;
  phone?: string;
  line1?: string;
  line2?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  country?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: string;
  fulfillmentStatus: string;
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  shippingTotal: number;
  total: number;
  shippingAddress: OrderAddress;
  couponCode: string | null;
  customerNote: string | null;
  shippingMethod: { id: string; name: string } | null;
  paymentMethod: { id: string; name: string } | null;
  /** "stripe" for orders paid by card in the app, null for offline methods (cash on delivery…). */
  paymentProvider?: string | null;
  /** The server's verdict on showing "Pay now": an open, unpaid card order. */
  canPay?: boolean;
  /** An unpaid card order is cancelled automatically at this time. Null when there is nothing to pay. */
  paymentDueAt?: string | null;
  paidAt?: string | null;
  timeline: { id: string; status: string; label: string; description: string; happenedAt: string }[];
  canCancel: boolean;
  /** Issued at checkout. Null for orders created outside the app (or if issuing failed); hide the invoice then. */
  invoice: OrderInvoice | null;
  createdAt: string;
}

export interface OrderInvoice {
  number: string;
  issuedAt: string;
  /** Bearer-protected PDF path, e.g. "/store/orders/<id>/invoice". */
  url: string;
}

/** A link that downloads the invoice PDF without the Authorization header. Valid for 5 minutes. */
export interface InvoiceLink {
  url: string;
  expiresAt: string;
}

export interface CheckoutInput {
  addressId: string;
  shippingMethodId: string;
  paymentMethodId: string;
  couponCode?: string;
  note?: string;
}

/** What the Stripe Payment Sheet needs to collect a card payment for an order. */
export interface PaymentSession {
  provider: "stripe";
  paymentIntentId: string;
  clientSecret: string;
  publishableKey: string;
  customerId?: string;
  ephemeralKey?: string;
}

/** Checkout (signed in or guest) returns the order, plus a payment session when the method is paid online. */
export type CheckoutResult = Order & { payment?: PaymentSession | null };

export interface GuestCheckoutInput {
  email: string;
  name: string;
  phone?: string;
  items: CartItemInput[];
  shippingAddress: Omit<AddressInput, "label" | "isDefault">;
  shippingMethodId: string;
  paymentMethodId: string;
  couponCode?: string;
  note?: string;
}

/** A guest order, plus the secret that lets this device (and only it) see the order again. */
export type GuestCheckoutResult = CheckoutResult & { accessToken: string };

export interface CartQuoteInput {
  items: CartItemInput[];
  couponCode?: string;
  shippingMethodId?: string;
}

export interface WishlistItem {
  id: string;
  productId: string;
  addedAt: string;
  product: Product;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  module: string | null;
  targetId: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationsPage extends Paginated<AppNotification> {
  unreadCount: number;
}
