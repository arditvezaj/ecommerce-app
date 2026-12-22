import { createApiClient } from "./client";
import type { OrderShipment, Paginated, ReturnReason, ReturnStatus, TicketStatus, Tokens } from "./types";

/**
 * Staff mode: the backend's admin API (`/orders`, `/products`, `/notifications`)
 * plus `/staff/*`, under the staff member's own session. Every call is checked
 * server-side against the staff member's permissions; the app only hides what
 * they can't use.
 */
const client = createApiClient({ tokensKey: "staff.tokens", refreshPath: "/staff/auth/refresh" });

export const staffSession = client.session;
const request = client.request;

export type PermissionModule = "orders" | "products" | "inventory" | "notifications" | "support" | "users";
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
  taxRate: number;
  /** This line's share of the order discount. */
  discountTotal: number;
  shippedQuantity: number;
  refundedQuantity: number;
}

export interface StaffShipment extends OrderShipment {
  note: string | null;
}

export interface StaffRefund {
  id: string;
  status: "pending" | "succeeded" | "failed";
  amount: number;
  giftCardAmount: number;
  reason: string | null;
  creditNoteNumber: string | null;
  createdAt: string;
}

export interface StaffOrder {
  id: string;
  orderNumber: string;
  status: StaffOrderStatus;
  paymentStatus: string;
  fulfillmentStatus: string;
  /** "stripe" for card orders: only Stripe marks those paid. Null for cash and transfer. */
  paymentProvider: string | null;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  shippingTotal: number;
  total: number;
  /** Paid with a gift card; `amountDue` is what the customer pays in money. */
  giftCardTotal: number;
  amountDue: number;
  refundedTotal: number;
  /** Over the approval limit: nothing ships until someone approves it. */
  awaitingApproval: boolean;
  assignedTo: { id: string; name: string } | null;
  shipments: StaffShipment[];
  refunds: StaffRefund[];
  returns: { id: string; number: string; status: ReturnStatus }[];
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
  barcode?: string | null;
}

export interface OrderLineQuantity {
  orderItemId: string;
  quantity: number;
}

export interface ShipmentInput {
  /** Left out: everything that is still to go. */
  items?: OrderLineQuantity[];
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
}

export interface RefundInput {
  items?: OrderLineQuantity[];
  /** Instead of the amount worked out from the items. */
  amount?: number;
  includeShipping?: boolean;
  /** Put the refunded units back in stock; the server's default is yes. */
  restock?: boolean;
  reason?: string;
}

export interface StaffReturn {
  id: string;
  number: string;
  status: ReturnStatus;
  reason: ReturnReason;
  comment: string | null;
  photos: string[];
  /** What the customer was told. */
  staffNote: string | null;
  items: { orderItemId: string; productId: string | null; name: string; sku: string; quantity: number }[];
  order: { id: string; number: string; grandTotal: number };
  customerName: string;
  customerEmail: string;
  refunds: { id: string; amount: number; status: string }[];
  createdAt: string;
}

export interface StaffTicket {
  id: string;
  number: string;
  subject: string;
  status: TicketStatus;
  assignedToId: string | null;
  customer: { id: string; name: string; email: string; phone?: string | null };
  createdAt: string;
  updatedAt: string;
}

export interface StaffTicketDetail extends StaffTicket {
  order: { id: string; number: string } | null;
  /** `staffId` is null for the customer's own messages. */
  messages: { id: string; body: string; images: string[]; staffId: string | null; staffName: string | null; createdAt: string }[];
}

export type PurchaseOrderStatus = "draft" | "ordered" | "partially_received" | "received" | "cancelled";

export interface PurchaseOrder {
  id: string;
  number: string;
  status: PurchaseOrderStatus;
  supplier: { id: string; name: string };
  warehouseId: string;
  expectedAt: string | null;
  notes: string | null;
  createdAt: string;
  items: { id: string; productId: string; variantId: string | null; name: string; sku: string; quantity: number; receivedQuantity: number }[];
}

export type StocktakeStatus = "open" | "completed" | "cancelled";

export interface StocktakeSummary {
  id: string;
  number: string;
  status: StocktakeStatus;
  warehouseId: string;
  note: string | null;
  createdAt: string;
  _count: { items: number };
}

export interface StocktakeItem {
  id: string;
  name: string;
  sku: string;
  expected: number;
  counted: number | null;
  difference: number | null;
}

export type Stocktake = Omit<StocktakeSummary, "_count"> & { items: StocktakeItem[] };

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  active: boolean;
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
  | { kind: "product"; product: { id: string; name: string; sku: string; barcode: string | null; variants: { id: string; name: string; sku: string }[]; matchedVariantId: string | null } };

export interface OrderListQuery {
  statuses?: StaffOrderStatus[];
  search?: string;
  refundRequested?: boolean;
  /** Over the approval limit and not approved yet. */
  awaitingApproval?: boolean;
  assignedToId?: string;
  page?: number;
  pageSize?: number;
}

export const staffApi = {
  auth: {
    /** 401 `auth.twoFactorRequired` asks for `twoFactorCode`. */
    login: (body: { email: string; password: string; twoFactorCode?: string }) =>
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
  /** By order number, SKU or barcode. */
  lookup: (code: string) => request<LookupResult>("/staff/lookup", { query: { code } }),
  orders: {
    list: ({ statuses, search, refundRequested, awaitingApproval, assignedToId, page = 1, pageSize = 30 }: OrderListQuery) =>
      request<Paginated<StaffOrder>>("/orders", {
        query: { statuses, search, refundRequested, awaitingApproval, assignedToId, page, pageSize, sortField: "createdAt", sortDirection: "desc" },
      }),
    get: (id: string) => request<StaffOrder>(`/orders/${id}`),
    /** `paymentReceived` with "delivered": the courier collected the cash. */
    setStatus: (id: string, status: StaffOrderStatus, paymentReceived?: boolean) =>
      request<StaffOrder>(`/orders/${id}/status`, { method: "PATCH", body: { status, paymentReceived } }),
    approve: (id: string) => request<StaffOrder>(`/orders/${id}/approve`, { method: "POST", body: {} }),
    /** Null takes the order off whoever has it. */
    assign: (id: string, userId: string | null) => request<StaffOrder>(`/orders/${id}/assignee`, { method: "PATCH", body: { userId } }),
    /** Cash or bank transfer only; Stripe marks card orders itself. */
    markPaid: (id: string, reference?: string) => request<StaffOrder>(`/orders/${id}/mark-paid`, { method: "POST", body: { reference } }),
    ship: (id: string, body: ShipmentInput) => request<StaffOrder>(`/orders/${id}/shipments`, { method: "POST", body }),
    updateShipment: (id: string, shipmentId: string, body: Omit<ShipmentInput, "items"> & { status?: "shipped" | "delivered" | "failed" }) =>
      request<StaffOrder>(`/orders/${id}/shipments/${shipmentId}`, { method: "PATCH", body }),
    partialRefund: (id: string, body: RefundInput) =>
      request<{ order: StaffOrder }>(`/orders/${id}/refunds`, { method: "POST", body }).then((result) => result.order),
    cancel: (id: string, reason?: string) => request<StaffOrder>(`/orders/${id}/cancel`, { method: "POST", body: { reason } }),
    refund: (id: string, reason?: string) => request<StaffOrder>(`/orders/${id}/refund`, { method: "POST", body: { reason } }),
    requestRefund: (id: string, reason: string) =>
      request<StaffOrder>(`/orders/${id}/refund-request`, { method: "POST", body: { reason } }),
    declineRefund: (id: string, reason?: string) =>
      request<StaffOrder>(`/orders/${id}/refund-request/decline`, { method: "POST", body: { reason } }),
  },
  returns: {
    list: (query: { status?: ReturnStatus; page?: number; pageSize?: number }) => request<Paginated<StaffReturn>>("/returns", { query }),
    get: (id: string) => request<StaffReturn>(`/returns/${id}`),
    approve: (id: string, note?: string) => request<StaffReturn>(`/returns/${id}/approve`, { method: "POST", body: { note } }),
    reject: (id: string, note?: string) => request<StaffReturn>(`/returns/${id}/reject`, { method: "POST", body: { note } }),
    receive: (id: string, restock: boolean) => request<StaffReturn>(`/returns/${id}/receive`, { method: "POST", body: { restock } }),
    refund: (id: string, body: { amount?: number; includeShipping?: boolean }) => request<StaffReturn>(`/returns/${id}/refund`, { method: "POST", body }),
  },
  support: {
    list: (query: { status?: TicketStatus; assignedToId?: string; page?: number; pageSize?: number }) => request<Paginated<StaffTicket>>("/support/tickets", { query }),
    get: (id: string) => request<StaffTicketDetail>(`/support/tickets/${id}`),
    reply: (id: string, message: string) => request<StaffTicketDetail>(`/support/tickets/${id}/messages`, { method: "POST", body: { message } }),
    update: (id: string, body: { status?: TicketStatus; assignedToId?: string | null }) =>
      request<StaffTicketDetail>(`/support/tickets/${id}`, { method: "PATCH", body }),
  },
  purchaseOrders: {
    list: (query: { status?: PurchaseOrderStatus; page?: number; pageSize?: number }) => request<Paginated<PurchaseOrder>>("/purchase-orders", { query }),
    get: (id: string) => request<PurchaseOrder>(`/purchase-orders/${id}`),
    receive: (id: string, body: { items: { itemId: string; quantity: number }[]; updateCostPrices?: boolean }) =>
      request<PurchaseOrder>(`/purchase-orders/${id}/receive`, { method: "POST", body }),
  },
  stocktakes: {
    list: (query: { page?: number; pageSize?: number }) => request<Paginated<StocktakeSummary>>("/stocktakes", { query }),
    get: (id: string) => request<Stocktake>(`/stocktakes/${id}`),
    /** 409 while the warehouse already has an open count. */
    start: (warehouseId: string) => request<Stocktake>("/stocktakes", { method: "POST", body: { warehouseId } }),
    saveCounts: (id: string, counts: { itemId: string; counted: number }[]) =>
      request<Stocktake>(`/stocktakes/${id}/counts`, { method: "PATCH", body: { counts } }),
    complete: (id: string) => request<Stocktake>(`/stocktakes/${id}/complete`, { method: "POST" }),
    cancel: (id: string) => request<Stocktake>(`/stocktakes/${id}/cancel`, { method: "POST" }),
  },
  warehouses: () => request<Warehouse[]>("/inventory/warehouses"),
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
  /** The lists take the filter as the last part. */
  returns: (status?: ReturnStatus) => ["staff", "returns", status ?? "all"] as const,
  return: (id: string) => ["staff", "return", id] as const,
  tickets: (filter: string) => ["staff", "tickets", filter] as const,
  ticket: (id: string) => ["staff", "ticket", id] as const,
  purchaseOrders: (status?: PurchaseOrderStatus) => ["staff", "purchaseOrders", status ?? "all"] as const,
  purchaseOrder: (id: string) => ["staff", "purchaseOrder", id] as const,
  stocktakes: ["staff", "stocktakes"] as const,
  stocktake: (id: string) => ["staff", "stocktake", id] as const,
  warehouses: ["staff", "warehouses"] as const,
  notifications: ["staff", "notifications"] as const,
  unread: ["staff", "unread"] as const,
};
