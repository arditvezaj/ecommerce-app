import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Alert } from "react-native";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { WishlistItem } from "@/lib/api/types";
import { useAuth } from "@/providers/AuthProvider";

export function useWishlist() {
  const { status } = useAuth();
  const signedIn = status === "signedIn";
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: queryKeys.wishlist, queryFn: api.wishlist.list, enabled: signedIn });
  const ids = new Set((query.data ?? []).map((item) => item.productId));

  const toggle = useMutation({
    mutationFn: async ({ productId, saved }: { productId: string; saved: boolean }) => {
      if (saved) await api.wishlist.remove(productId);
      else await api.wishlist.add(productId);
    },
    // Optimistic: flip the heart immediately, roll back on failure.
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
      Alert.alert("Wishlist", errorMessage(error));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.wishlist }),
  });

  return {
    query,
    isSaved: (productId: string) => ids.has(productId) || (toggle.isPending && toggle.variables?.productId === productId && !toggle.variables.saved),
    toggle: (productId: string) => {
      if (!signedIn) {
        router.push("/auth/sign-in");
        return;
      }
      toggle.mutate({ productId, saved: ids.has(productId) });
    },
  };
}
