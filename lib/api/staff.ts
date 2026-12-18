import { createApiClient } from "./client";
import type { Paginated, Tokens } from "./types";

/**
 * Staff mode: the backend's admin API (`/orders`, `/products`, `/notifications`)
 * plus `/staff/*`, under the staff member's own session. Every call is checked
 * server-side against the staff member's permissions; the app only hides what
 * they can't use.
 */
const client = createApiClient({ tokensKey: "staff.tokens", refreshPath: "/staff/auth/refresh" });

export const staffSession = client.session;
const request = client.request;

export type PermissionModule = "orders" | "products" | "inventory" | "notifications" | "users";
export type PermissionAction = "view" | "create" | "update" | "delete" | "approve" | "export" | "manage";
export type PermissionMap = Partial<Record<string, Partial<Record<PermissionAction, boolean>>>>;

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  roleName: string;
  effectivePermissions: PermissionMap;
}

export interface StaffAuthResponse {
  user: StaffUser;
  tokens: Tokens;
}

export type StaffOrderStatus = "pending" | "processing" | "shipped" | "delivered" | "cancelled" | "refunded";

export interface StaffOrderItem {
  id: string;
  productId: string;
  variantId: string | null;
  productName: string;
  sku: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface StaffOrder {
  id: string;
  orderNumber: string;
  status: StaffOrderStatus;
  paymentStatus: string;
  fulfillmentStatus: string;
  total: number;
  createdAt: string;
  customer: { id: string; name: string; email: string; phone?: string };
  shippingAddress: { name: string; line1: string; line2: string; city: string; region: string; postalCode: string; country: string; phone: string };
  customerNote: string | null;
  internalNotes: string;
  items: StaffOrderItem[];
  timeline: { id: string; status: string; label: string; description: string; happenedAt: string }[];
  refundRequest: { requestedAt: string; reason: string; requestedById: string | null } | null;
}

export interface StaffProduct {
  id: string;
  name: string;
  sku: string;
  status: string;
  basePrice: number;
  discountPrice: number | null;
  stock: number;
  lowStockThreshold: number;
  trackInventory: boolean;
  images: { url: string; alt: string }[];
  variants: { id: string; name: string; sku: string; stock: number }[];
}

export interface StaffNotification {
  id: string;
  title: string;
  body: string;
  module: string;
  targetId: string | null;
  read: boolean;
  createdAt: string;
}

export type LookupResult =
  | { kind: "order"; order: { id: string; orderNumber: string; status: StaffOrderStatus } }
  | { kind: "product"; product: { id: string; name: string; sku: string; matchedVariantId: string | null } };

export interface OrderListQuery {
  statuses?: StaffOrderStatus[];
  search?: string;
  refundRequested?: boolean;
  page?: number;
  pageSize?: number;
}

export const staffApi = {
  auth: {
    login: (body: { email: string; password: string }) =>
      request<StaffAuthResponse>("/staff/auth/login", { method: "POST", body, auth: false }),
    logout: (refreshToken: string) =>
      request<{ success: boolean }>("/staff/auth/logout", { method: "POST", body: { refreshToken }, auth: false }),
    me: () => request<StaffUser>("/staff/auth/me"),
  },
  devices: {
    register: (token: string, platform: "ios" | "android") =>
      request<unknown>("/staff/devices", { method: "POST", body: { token, platform } }),
    unregister: (token: string) => request<unknown>(`/staff/devices/${encodeURIComponent(token)}`, { method: "DELETE" }),
  },
  lookup: (code: string) => request<LookupResult>("/staff/lookup", { query: { code } }),
  orders: {
    list: ({ statuses, search, refundRequested, page = 1, pageSize = 30 }: OrderListQuery) =>
      request<Paginated<StaffOrder>>("/orders", {
        query: { statuses, search, refundRequested, page, pageSize, sortField: "createdAt", sortDirection: "desc" },
      }),
    get: (id: string) => request<StaffOrder>(`/orders/${id}`),
    setStatus: (id: string, status: StaffOrderStatus, note?: string) =>
      request<StaffOrder>(`/orders/${id}/status`, { method: "PATCH", body: { status, note } }),
    cancel: (id: string, reason?: string) => request<StaffOrder>(`/orders/${id}/cancel`, { method: "POST", body: { reason } }),
    refund: (id: string, reason?: string) => request<StaffOrder>(`/orders/${id}/refund`, { method: "POST", body: { reason } }),
    requestRefund: (id: string, reason: string) =>
      request<StaffOrder>(`/orders/${id}/refund-request`, { method: "POST", body: { reason } }),
    declineRefund: (id: string, reason?: string) =>
      request<StaffOrder>(`/orders/${id}/refund-request/decline`, { method: "POST", body: { reason } }),
  },
  products: {
    get: (id: string) =>
      request<StaffProduct & { stockQuantity: number }>(`/products/${id}`).then((product) => ({ ...product, stock: product.stockQuantity ?? product.stock })),
  },
  notifications: {
    list: () => request<Paginated<StaffNotification>>("/notifications", { query: { page: 1, pageSize: 40, sortField: "createdAt", sortDirection: "desc" } }),
    unreadCount: () =>
      request<Paginated<StaffNotification>>("/notifications", { query: { read: "unread", page: 1, pageSize: 1 } }).then((page) => page.meta.totalItems),
    markRead: (id: string) => request<unknown>(`/notifications/${id}/read`, { method: "PATCH" }),
    markAllRead: () => request<unknown>("/notifications/mark-all-read", { method: "POST" }),
  },
};

export const staffKeys = {
  me: ["staff", "me"] as const,
  orders: (query: OrderListQuery) => ["staff", "orders", query] as const,
  order: (id: string) => ["staff", "order", id] as const,
  product: (id: string) => ["staff", "product", id] as const,
  notifications: ["staff", "notifications"] as const,
  unread: ["staff", "unread"] as const,
};
