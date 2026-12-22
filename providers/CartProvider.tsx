import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, use, type ReactNode } from "react";
import { api, queryKeys } from "@/lib/api/store";
import type { Cart, CartLine, CartSummary } from "@/lib/api/types";
import { translate } from "@/lib/i18n";
import { guestCart, useGuestLines } from "@/lib/guestCart";
import { useAuth } from "./AuthProvider";

interface CartContextValue {
  mode: "guest" | "server";
  lines: CartLine[];
  /** Server totals when signed in; a subtotal-only estimate for guests. */
  summary: CartSummary | null;
  itemCount: number;
  isLoading: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
  add: (productId: string, variantId: string | null, quantity: number) => Promise<void>;
  update: (lineId: string, quantity: number) => Promise<void>;
  remove: (lineId: string) => Promise<void>;
  clear: () => Promise<void>;
  pendingLineId: string | null;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const signedIn = status === "signedIn";
  const queryClient = useQueryClient();

  // ---- Signed in: the cart lives on the server and syncs across devices.
  const serverCart = useQuery({
    queryKey: queryKeys.cart(),
    queryFn: () => api.cart.get(),
    enabled: signedIn,
  });
  const setServerCart = (cart: Cart) => {
    queryClient.setQueryData(queryKeys.cart(), cart);
    // Checkout quotes (with coupon/shipping) are keyed separately; refresh them.
    queryClient.invalidateQueries({ queryKey: ["cart"], predicate: (q) => q.queryKey.length > 1 && Object.keys(q.queryKey[1] as object).length > 0 });
  };
  const mutation = useMutation({
    mutationFn: async (action: { type: "add" | "update" | "remove" | "clear"; lineId?: string; productId?: string; variantId?: string | null; quantity?: number }) => {
      switch (action.type) {
        case "add":
          return api.cart.add({ productId: action.productId!, variantId: action.variantId ?? undefined, quantity: action.quantity! });
        case "update":
          return api.cart.update(action.lineId!, action.quantity!);
        case "remove":
          return api.cart.remove(action.lineId!);
        case "clear":
          return api.cart.clear();
      }
    },
    onSuccess: setServerCart,
  });

  // ---- Signed out: ids on the device, product data from the catalog cache.
  const guestLines = useGuestLines();
  // One query per product: several lines can be variants of the same one.
  const guestProductIds = [...new Set(guestLines.map((line) => line.productId))];
  const productQueries = useQueries({
    queries: signedIn
      ? []
      : guestProductIds.map((productId) => ({
          queryKey: queryKeys.product(productId),
          queryFn: () => api.catalog.product(productId),
          staleTime: 60_000,
        })),
  });

  let value: CartContextValue;
  if (signedIn) {
    const cart = serverCart.data;
    const pending = mutation.isPending ? (mutation.variables?.lineId ?? null) : null;
    value = {
      mode: "server",
      lines: cart?.items ?? [],
      summary: cart?.summary ?? null,
      itemCount: cart?.summary.itemCount ?? 0,
      isLoading: serverCart.isLoading,
      error: serverCart.error,
      refetch: () => serverCart.refetch(),
      add: async (productId, variantId, quantity) => {
        await mutation.mutateAsync({ type: "add", productId, variantId, quantity });
      },
      update: async (lineId, quantity) => {
        await mutation.mutateAsync({ type: "update", lineId, quantity });
      },
      remove: async (lineId) => {
        await mutation.mutateAsync({ type: "remove", lineId });
      },
      clear: async () => {
        await mutation.mutateAsync({ type: "clear" });
      },
      pendingLineId: pending,
    };
  } else {
    const lines: CartLine[] = [];
    guestLines.forEach((line) => {
      const product = productQueries[guestProductIds.indexOf(line.productId)]?.data;
      if (!product) return;
      const variant = line.variantId ? product.variants.find((v) => v.id === line.variantId) : undefined;
      const stock = variant ? variant.stockQuantity : product.stockQuantity;
      const inStock = variant ? variant.inStock : product.inStock;
      const maxQuantity = inStock ? Math.max(1, Math.min(stock || 99, 99)) : 0;
      const unitPrice = variant?.price ?? product.price;
      lines.push({
        id: guestCart.lineId(line.productId, line.variantId),
        productId: product.id,
        variantId: line.variantId,
        name: product.name,
        variantName: variant?.name ?? null,
        sku: variant?.sku ?? product.sku,
        imageUrl: product.thumbnailUrl,
        quantity: line.quantity,
        unitPrice,
        lineTotal: Math.round(unitPrice * line.quantity * 100) / 100,
        taxRate: 0,
        available: inStock,
        unavailableReason: inStock ? null : translate("common.outOfStock"),
        maxQuantity,
      });
    });
    const payable = lines.filter((line) => line.available);
    const subtotal = Math.round(payable.reduce((sum, line) => sum + line.lineTotal, 0) * 100) / 100;
    const itemCount = guestLines.reduce((sum, line) => sum + line.quantity, 0);
    value = {
      mode: "guest",
      lines,
      summary: lines.length
        ? {
            itemCount: payable.reduce((sum, line) => sum + line.quantity, 0),
            subtotal,
            discountTotal: 0,
            taxTotal: 0,
            shippingTotal: 0,
            total: subtotal,
            currency: lines.length ? (productQueries[0]?.data?.currency ?? "EUR") : "EUR",
            coupon: null,
            shippingMethod: null,
            loyaltyPointsUsed: 0,
            loyaltyDiscount: 0,
            giftCard: null,
            amountDue: subtotal,
          }
        : null,
      itemCount,
      isLoading: productQueries.some((query) => query.isLoading),
      error: productQueries.find((query) => query.error)?.error ?? null,
      refetch: () => Promise.all(productQueries.map((query) => query.refetch())),
      add: async (productId, variantId, quantity) => guestCart.add(productId, variantId, quantity),
      update: async (lineId, quantity) => guestCart.update(lineId, quantity),
      remove: async (lineId) => guestCart.remove(lineId),
      clear: async () => guestCart.clear(),
      pendingLineId: null,
    };
  }

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart() {
  const context = use(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
