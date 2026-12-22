import type { Href } from "expo-router";

/** What an in-app notification and a push both carry about where they lead. */
export interface NotificationTarget {
  module?: string | null;
  targetId?: string | null;
  /** Staff pushes about a return point at its order and add the return itself. */
  returnId?: string | null;
}

/** The shop screen a customer notification opens, or null when there is nothing to open. */
export function customerHref({ module, targetId }: NotificationTarget): Href | null {
  if (module === "cart") return "/cart";
  if (!targetId) return null;
  switch (module) {
    case "orders":
      return { pathname: "/orders/[id]", params: { id: targetId } };
    case "returns":
      return { pathname: "/returns/[id]", params: { id: targetId } };
    case "products":
      return { pathname: "/product/[id]", params: { id: targetId } };
    case "support":
      return { pathname: "/support/[id]", params: { id: targetId } };
    // The store answered the customer's review; the target is the product.
    case "reviews":
      return { pathname: "/product/[id]/reviews", params: { id: targetId } };
    default:
      return null;
  }
}

/** The staff-mode screen a staff alert opens. */
export function staffHref({ module, targetId, returnId }: NotificationTarget): Href | null {
  if (returnId) return { pathname: "/staff/return/[id]", params: { id: returnId } };
  if (!targetId) return null;
  switch (module) {
    case "orders":
      return { pathname: "/staff/order/[id]", params: { id: targetId } };
    case "inventory":
      return { pathname: "/staff/product/[id]", params: { id: targetId } };
    case "support":
      return { pathname: "/staff/ticket/[id]", params: { id: targetId } };
    default:
      return null;
  }
}

/** Icon for a notification's module, shared by both inboxes. */
export function notificationIcon(module: string | null) {
  switch (module) {
    case "orders":
      return "receipt-outline";
    case "returns":
      return "return-down-back-outline";
    case "products":
      return "pricetag-outline";
    case "inventory":
      return "cube-outline";
    case "cart":
      return "bag-outline";
    case "support":
      return "chatbubbles-outline";
    case "reviews":
      return "star-outline";
    default:
      return "notifications-outline";
  }
}
