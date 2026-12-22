import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import { translate } from "@/lib/i18n";
import type { WishlistItem } from "@/lib/api/types";
import { useAuth } from "@/providers/AuthProvider";

/** Add/remove mutation, with an optimistic remove and rollback on failure. */
function useWishlistMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ productId, saved }: { productId: string; saved: boolean }) => {
      if (saved) await api.wishlist.remove(productId);
      else await api.wishlist.add(productId);
    },
    onMutate: async ({ productId, saved }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.wishlist });
      const previous = queryClient.getQueryData<WishlistItem[]>(queryKeys.wishlist);
      if (saved) {
        queryClient.setQueryData<WishlistItem[]>(queryKeys.wishlist, (items) => items?.filter((item) => item.productId !== productId));
      }
      return { previous };
    },
    onError: (error, _vars, context) => {
      queryClient.setQueryData(queryKeys.wishlist, context?.previous);
      showAlert(translate("nav.wishlist"), errorMessage(error));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.wishlist }),
  });
}

/**
 * Saved state and toggle for a single product. Subscribes with `select`, so it
 * only re-renders when this product's answer changes — cheap enough for every card in a list.
 */
export function useWishlistItem(productId: string) {
  const { status } = useAuth();
  const signedIn = status === "signedIn";
  const { data: stored = false } = useQuery({
    queryKey: queryKeys.wishlist,
    queryFn: api.wishlist.list,
    enabled: signedIn,
    select: (items: WishlistItem[]) => items.some((item) => item.productId === productId),
  });
  const mutation = useWishlistMutation();
  const saved = mutation.isPending ? !mutation.variables.saved : stored;

  return {
    saved,
    toggle: () => {
      if (!signedIn) {
        router.push("/auth/sign-in");
        return;
      }
      mutation.mutate({ productId, saved });
    },
  };
}

/** The whole wishlist, for screens that list or check many products. */
export function useWishlist() {
  const { status } = useAuth();
  const signedIn = status === "signedIn";
  const query = useQuery({ queryKey: queryKeys.wishlist, queryFn: api.wishlist.list, enabled: signedIn });
  const ids = new Set((query.data ?? []).map((item) => item.productId));
  const mutation = useWishlistMutation();

  return {
    query,
    isSaved: (productId: string) => ids.has(productId) || (mutation.isPending && mutation.variables.productId === productId && !mutation.variables.saved),
    toggle: (productId: string) => {
      if (!signedIn) {
        router.push("/auth/sign-in");
        return;
      }
      mutation.mutate({ productId, saved: ids.has(productId) });
    },
  };
}
