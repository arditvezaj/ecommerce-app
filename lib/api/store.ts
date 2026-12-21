import { request } from "./client";
import type {
  Address,
  AddressInput,
  AppNotification,
  AuthResponse,
  Brand,
  Cart,
  CartItemInput,
  CartQuoteInput,
  Category,
  CheckoutInput,
  CheckoutResult,
  CouponValidation,
  Customer,
  GuestCheckoutInput,
  GuestCheckoutResult,
  InvoiceLink,
  MyReview,
  NotificationsPage,
  Order,
  OrderStatus,
  Paginated,
  PaymentSession,
  Product,
  ProductDetail,
  ProductQuery,
  Promotion,
  ResetPasswordInput,
  ReviewsPage,
  StoreConfig,
  WishlistItem,
} from "./types";

/** Every customer-facing endpoint of the backend's /store API. */
export const api = {
  auth: {
    register: (body: { name: string; email: string; password: string; phone?: string }) =>
      request<AuthResponse>("/store/auth/register", { method: "POST", body, auth: false }),
    login: (body: { email: string; password: string }) =>
      request<AuthResponse>("/store/auth/login", { method: "POST", body, auth: false }),
    logout: (refreshToken: string) =>
      request<{ success: boolean }>("/store/auth/logout", { method: "POST", body: { refreshToken }, auth: false }),
    me: () => request<Customer>("/store/auth/me"),
    updateMe: (body: { name?: string; phone?: string }) =>
      request<Customer>("/store/auth/me", { method: "PATCH", body }),
    uploadAvatar: (file: FormData) => request<Customer>("/store/auth/me/avatar", { method: "POST", body: file }),
    changePassword: (body: { currentPassword: string; newPassword: string }) =>
      request<AuthResponse>("/store/auth/change-password", { method: "POST", body }),
    deleteAccount: (password: string) =>
      request<{ success: boolean }>("/store/auth/me", { method: "DELETE", body: { password } }),
    /** Always succeeds (the server never says whether the email exists); emails a code and a link if it does. */
    forgotPassword: (email: string) =>
      request<{ success: boolean }>("/store/auth/forgot-password", { method: "POST", body: { email }, auth: false }),
    /** Sets the new password and signs in: other sessions are revoked. */
    resetPassword: (body: ResetPasswordInput) =>
      request<AuthResponse>("/store/auth/reset-password", { method: "POST", body, auth: false }),
    /** A typed code needs the session; the token from the email link works on its own. */
    verifyEmail: (body: { code: string } | { token: string }) =>
      request<{ customer: Customer }>("/store/auth/verify-email", { method: "POST", body, auth: "code" in body }),
    /** `emailVerified: true` means it was already verified and nothing was sent. 429 within a minute of the last email. */
    resendVerification: () =>
      request<{ success: boolean; emailVerified: boolean }>("/store/auth/resend-verification", { method: "POST" }),
  },

  catalog: {
    config: () => request<StoreConfig>("/store/config", { auth: false }),
    /** Banner copy comes back in `lang` (falls back to English server-side). */
    promotions: (lang: string) => request<Promotion[]>("/store/promotions", { auth: false, query: { lang } }),
    categories: () => request<Category[]>("/store/categories", { auth: false }),
    brands: () => request<Brand[]>("/store/brands", { auth: false }),
    products: (query: ProductQuery, signal?: AbortSignal) =>
      request<Paginated<Product>>("/store/products", { query: { ...query }, auth: false, signal }),
    product: (idOrSlug: string) =>
      request<ProductDetail>(`/store/products/${encodeURIComponent(idOrSlug)}`, { auth: false }),
    reviews: (productId: string, page = 1, pageSize = 10) =>
      request<ReviewsPage>(`/store/products/${productId}/reviews`, { query: { page, pageSize }, auth: false }),
  },

  cart: {
    get: (query: { couponCode?: string; shippingMethodId?: string } = {}) =>
      request<Cart>("/store/cart", { query }),
    add: (body: CartItemInput) => request<Cart>("/store/cart/items", { method: "POST", body }),
    update: (itemId: string, quantity: number) =>
      request<Cart>(`/store/cart/items/${itemId}`, { method: "PATCH", body: { quantity } }),
    remove: (itemId: string) => request<Cart>(`/store/cart/items/${itemId}`, { method: "DELETE" }),
    clear: () => request<Cart>("/store/cart", { method: "DELETE" }),
    merge: (items: CartItemInput[]) =>
      request<Cart & { skipped: { productId: string; reason: string }[] }>("/store/cart/merge", {
        method: "POST",
        body: { items },
      }),
    /** Totals for a cart kept on the device (guests), priced by the same code as the server cart. */
    quote: (body: CartQuoteInput) => request<Cart>("/store/cart/quote", { method: "POST", body, auth: false }),
    validateCoupon: (code: string) =>
      request<CouponValidation>("/store/coupons/validate", { method: "POST", body: { code } }),
  },

  checkout: (body: CheckoutInput) => request<CheckoutResult>("/store/checkout", { method: "POST", body }),
  guestCheckout: (body: GuestCheckoutInput) =>
    request<GuestCheckoutResult>("/store/checkout/guest", { method: "POST", body, auth: false }),

  orders: {
    list: (query: { page?: number; pageSize?: number; status?: OrderStatus }) =>
      request<Paginated<Order>>("/store/orders", { query }),
    get: (id: string) => request<Order>(`/store/orders/${id}`),
    cancel: (id: string, reason?: string) =>
      request<Order>(`/store/orders/${id}/cancel`, { method: "POST", body: { reason } }),
    /** Fresh signed link to the invoice PDF; request a new one each time, it expires after 5 minutes. */
    invoiceLink: (id: string) => request<InvoiceLink>(`/store/orders/${id}/invoice/link`, { method: "POST" }),
    /** A fresh payment session to pay (or retry paying) an unpaid card order. */
    payment: (id: string) => request<{ payment: PaymentSession }>(`/store/orders/${id}/payment`, { method: "POST" }),
  },

  /** A guest's orders, reachable only with the access token guest checkout returned. */
  guestOrders: {
    get: (id: string, token: string) => request<Order>(`/store/guest-orders/${id}`, { query: { token }, auth: false }),
    cancel: (id: string, token: string) =>
      request<Order>(`/store/guest-orders/${id}/cancel`, { method: "POST", query: { token }, auth: false }),
    invoiceLink: (id: string, token: string) =>
      request<InvoiceLink>(`/store/guest-orders/${id}/invoice/link`, { method: "POST", query: { token }, auth: false }),
    payment: (id: string, token: string) =>
      request<{ payment: PaymentSession }>(`/store/guest-orders/${id}/payment`, { method: "POST", query: { token }, auth: false }),
  },

  addresses: {
    list: () => request<Address[]>("/store/addresses"),
    create: (body: AddressInput) => request<Address>("/store/addresses", { method: "POST", body }),
    update: (id: string, body: Partial<AddressInput>) =>
      request<Address>(`/store/addresses/${id}`, { method: "PATCH", body }),
    setDefault: (id: string) => request<Address>(`/store/addresses/${id}/default`, { method: "PATCH" }),
    remove: (id: string) => request<{ success: boolean }>(`/store/addresses/${id}`, { method: "DELETE" }),
  },

  wishlist: {
    list: () => request<WishlistItem[]>("/store/wishlist"),
    add: (productId: string) => request<WishlistItem[]>("/store/wishlist", { method: "POST", body: { productId } }),
    remove: (productId: string) =>
      request<{ success: boolean }>(`/store/wishlist/${productId}`, { method: "DELETE" }),
  },

  reviews: {
    create: (productId: string, body: { rating: number; title?: string; comment: string }) =>
      request<MyReview>(`/store/products/${productId}/reviews`, { method: "POST", body }),
    mine: (page = 1) => request<Paginated<MyReview>>("/store/reviews/mine", { query: { page, pageSize: 20 } }),
  },

  notifications: {
    list: (page = 1) => request<NotificationsPage>("/store/notifications", { query: { page, pageSize: 20 } }),
    unreadCount: () => request<{ unreadCount: number }>("/store/notifications/unread-count"),
    markRead: (id: string) => request<AppNotification>(`/store/notifications/${id}/read`, { method: "PATCH" }),
    markAllRead: () => request<{ success: boolean }>("/store/notifications/read-all", { method: "POST" }),
    remove: (id: string) => request<{ success: boolean }>(`/store/notifications/${id}`, { method: "DELETE" }),
  },

  devices: {
    register: (token: string, platform: "ios" | "android" | "web") =>
      request<unknown>("/store/devices", { method: "POST", body: { token, platform } }),
    unregister: (token: string) =>
      request<unknown>(`/store/devices/${encodeURIComponent(token)}`, { method: "DELETE" }),
  },
};

export const queryKeys = {
  config: ["config"] as const,
  promotions: (lang: string) => ["promotions", lang] as const,
  categories: ["categories"] as const,
  brands: ["brands"] as const,
  products: (query: ProductQuery) => ["products", query] as const,
  product: (id: string) => ["product", id] as const,
  reviews: (productId: string) => ["reviews", productId] as const,
  me: ["me"] as const,
  cart: (query: { couponCode?: string; shippingMethodId?: string } = {}) => ["cart", query] as const,
  orders: (status?: OrderStatus) => ["orders", status ?? "all"] as const,
  order: (id: string) => ["order", id] as const,
  guestOrder: (id: string) => ["guestOrder", id] as const,
  guestQuote: (body: CartQuoteInput) => ["guestQuote", body] as const,
  addresses: ["addresses"] as const,
  wishlist: ["wishlist"] as const,
  myReviews: ["myReviews"] as const,
  notifications: ["notifications"] as const,
  unreadCount: ["unreadCount"] as const,
};
