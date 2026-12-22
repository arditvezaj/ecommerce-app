import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { spacing } from "@/constants/theme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { AlertType } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

/** "Tell me when back" (only while sold out) and "Tell me when cheaper"; tapping again turns it off. */
export function AlertButtons({ productId, variantId, inStock }: { productId: string; variantId: string | null; inStock: boolean }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
      {inStock ? null : <AlertButton type="back_in_stock" productId={productId} variantId={variantId} />}
      <AlertButton type="price_drop" productId={productId} variantId={variantId} />
    </View>
  );
}

function AlertButton({ type, productId, variantId }: { type: AlertType; productId: string; variantId: string | null }) {
  const t = useT();
  const queryClient = useQueryClient();
  const signedIn = useAuth().status === "signedIn";
  const alerts = useQuery({ queryKey: queryKeys.alerts, queryFn: api.alerts.list, enabled: signedIn });
  const active = signedIn ? alerts.data?.find((alert) => alert.type === type && alert.productId === productId && alert.variantId === variantId) : undefined;

  const toggle = useMutation({
    mutationFn: async () => {
      if (active) await api.alerts.remove(active.id);
      else await api.alerts.create({ productId, variantId: variantId ?? undefined, type });
      // Wait for the list, so the button doesn't flip back for a moment.
      await queryClient.invalidateQueries({ queryKey: queryKeys.alerts });
    },
    onError: (error) => showAlert(t("alerts.title"), errorMessage(error)),
  });

  const back = type === "back_in_stock";
  return (
    <Button
      size="sm"
      variant={active ? "secondary" : "outline"}
      icon={active ? "checkmark-circle" : back ? "notifications-outline" : "pricetag-outline"}
      title={t(back ? (active ? "product.tellBackOn" : "product.tellBack") : active ? "product.tellCheaperOn" : "product.tellCheaper")}
      loading={toggle.isPending || (signedIn && alerts.isLoading)}
      onPress={() => (signedIn ? toggle.mutate() : router.push("/auth/sign-in"))}
    />
  );
}
