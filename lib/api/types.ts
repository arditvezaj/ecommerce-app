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
  /** False for Google/Apple accounts: deleting the account then needs a fresh ID token. */
  hasPassword?: boolean;
  /** Agreed to receive offers. */
  marketingOptIn?: boolean;
  loyaltyPoints?: number;
  /** Version of the terms last accepted; ask again when the page has a newer one. */
  termsVersion?: number | null;
  createdAt: string;
}

export interface AuthResponse {
  customer: Customer;
  tokens: Tokens;
}

/** What a new customer agrees to, and who invited them. Applied only when the account is created. */
export interface SignUpConsent {
  /** Version of the "terms" page they accepted. */
  termsVersion?: number;
  /** Agreed to offers; the box must start unticked. */
  marketingOptIn?: boolean;
  referralCode?: string;
}

export interface RegisterInput extends SignUpConsent {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export type SocialProvider = "google" | "apple";

/** An ID token fresh from Google or Apple, with the raw nonce its hash was made from. */
export interface SocialToken {
  provider: SocialProvider;
  idToken: string;
  nonce: string;
}

/** Apple gives the name to the app only, and only the first time. */
export type SocialLoginInput = SocialToken & SignUpConsent & { name?: string };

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
  /** Days after delivery in which items can be sent back. */
  returnWindowDays?: number;
  /** Null when the loyalty programme is off. */
  loyalty?: { pointsPerUnit: number; pointValue: number; referralPoints: number } | null;
  /** Which sign-in buttons to show. */
  socialLogin?: { google: boolean; apple: boolean };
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
  size?: string;
  color?: string;
  minRating?: number;
  sortField?: ProductSort;
  sortDirection?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

/** Matches while typing in search. */
export interface SearchSuggestions {
  products: { id: string; name: string; slug: string; thumbnailUrl: string | null; price: number }[];
  categories: { id: string; name: string; slug: string }[];
  brands: { id: string; name: string; slug: string; logoUrl: string | null }[];
}

/** Values the size, color and price filters can take, for the whole shop or one category. */
export interface ProductFacets {
  sizes: string[];
  colors: string[];
  minPrice: number | null;
  maxPrice: number | null;
}

export type AlertType = "back_in_stock" | "price_drop";

/** "Tell me when back" / "Tell me when cheaper". */
export interface StockAlert {
  id: string;
  type: AlertType;
  productId: string;
  variantId: string | null;
  variantName: string | null;
  createdAt: string;
  product: Product | null;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  images: string[];
  /** The store's public answer. */
  reply: { body: string; repliedAt: string | null } | null;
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
  loyaltyPointsUsed: number;
  /** Already part of `discountTotal`. */
  loyaltyDiscount: number;
  loyaltyError?: string;
  /** The gift card and how much of it this order uses. */
  giftCard: { id: string; last4: string; amount: number } | null;
  giftCardError?: string;
  /** What is left to pay in money: `total` minus the gift card. */
  amountDue: number;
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

/** Payment states the API sends; unknown ones are shown as they come. */
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded" | "partially_refunded" | (string & {});

export interface OrderRefund {
  id: string;
  /** Card or cash plus gift card. */
  amount: number;
  giftCardAmount: number;
  /** The credit note PDF exists once this is set. */
  creditNoteNumber: string | null;
  completedAt: string | null;
}

export type ReturnStatus = "requested" | "approved" | "rejected" | "received" | "refunded" | "cancelled";

/** One parcel. An order can go out in several. */
export interface OrderShipment {
  id: string;
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  status: "shipped" | "delivered" | "failed";
  shippedAt: string;
  deliveredAt: string | null;
  items: { orderItemId: string; quantity: number }[];
}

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
  paymentStatus: PaymentStatus;
  fulfillmentStatus: string;
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  shippingTotal: number;
  total: number;
  /** Paid with a gift card; `amountDue` is the rest, paid in money. */
  giftCardTotal: number;
  giftCardLast4: string | null;
  amountDue: number;
  loyaltyPointsUsed: number;
  /** Already part of `discountTotal`. */
  loyaltyDiscount: number;
  refundedTotal: number;
  refunds: OrderRefund[];
  shipments: OrderShipment[];
  /** Delivered, so a return may be possible; the eligibility endpoint says what can go back. */
  canRequestReturn: boolean;
  deliveredAt: string | null;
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
  giftCardCode?: string;
  loyaltyPoints?: number;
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
  giftCardCode?: string;
  note?: string;
}

/** A guest order, plus the secret that lets this device (and only it) see the order again. */
export type GuestCheckoutResult = CheckoutResult & { accessToken: string };

/** What the totals depend on. Delivery prices and tax follow the address, so send it once known. */
export interface QuoteOptions {
  couponCode?: string;
  shippingMethodId?: string;
  country?: string;
  city?: string;
  giftCardCode?: string;
}

/** Signed-in customers can also pay with points. */
export type CartQuery = QuoteOptions & { loyaltyPoints?: number };

export interface CartQuoteInput extends QuoteOptions {
  items: CartItemInput[];
}

export interface ShippingOptionsInput {
  items: CartItemInput[];
  country?: string;
  city?: string;
  /** Free-delivery coupons change the prices. */
  couponCode?: string;
}

/** A delivery method priced for one cart and address. */
export interface ShippingOption {
  id: string;
  name: string;
  description: string | null;
  estimatedDays: number | null;
  /** False when it doesn't deliver to that address. */
  available: boolean;
  price: number;
}

export interface GiftCardBalance {
  last4: string;
  balance: number;
  expiresAt: string | null;
}

/** "Order again" fills the cart and lists what it had to leave out. */
export type ReorderResult = Cart & { skipped: { productId: string; variantId?: string | null; reason: string }[] };

export type ReturnReason = "damaged" | "wrong_item" | "not_as_described" | "changed_mind" | "other";

export interface ReturnEligibility {
  canReturn: boolean;
  returnUntil: string | null;
  items: { orderItemId: string; name: string; returnableQuantity: number }[];
}

export interface ReturnInput {
  items: { orderItemId: string; quantity: number }[];
  reason: ReturnReason;
  comment?: string;
  /** Uploaded image URLs; signed-in customers only. */
  photos?: string[];
}

export interface ReturnRequest {
  id: string;
  number: string;
  orderId: string;
  orderNumber: string;
  status: ReturnStatus;
  /** In the app's language. */
  statusLabel: string;
  reason: ReturnReason;
  comment: string | null;
  photos: string[];
  /** The store's answer. */
  staffNote: string | null;
  items: { orderItemId: string; productId: string | null; name: string; sku: string; quantity: number }[];
  refundedAmount: number;
  canCancel: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Loyalty {
  enabled: boolean;
  points: number;
  /** Money value of one point. */
  pointValue: number;
  /** Money value of all points. */
  value: number;
  pointsPerUnit: number;
  referralCode: string | null;
  /** Points both sides get for a referral. 0 when referrals are off. */
  referralPoints: number;
  referrals: number;
  history: {
    id: string;
    type: "earn" | "redeem" | "return" | "reverse" | "referral" | "adjust" | (string & {});
    points: number;
    note: string | null;
    orderId: string | null;
    createdAt: string;
  }[];
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  topic: string | null;
}

/** Terms, privacy, returns policy… */
export interface PageSummary {
  slug: string;
  title: string;
  version: number;
  updatedAt: string;
}

/** `body` is Markdown. */
export type ContentPage = PageSummary & { body: string };

export type TicketStatus = "open" | "waiting_customer" | "closed";

export interface SupportTicket {
  id: string;
  number: string;
  orderId: string | null;
  subject: string;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessage {
  id: string;
  body: string;
  images: string[];
  staffName: string | null;
  fromStaff: boolean;
  createdAt: string;
}

export type TicketDetail = SupportTicket & { messages: TicketMessage[] };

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
