import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { SignInPrompt } from "@/components/SignInPrompt";
import { Price } from "@/components/ui/Bits";
import { Button, IconButton } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { StockAlert } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

/** Products the customer asked to hear about. The server drops an alert once it has been sent. */
export default function AlertsScreen() {
  const t = useT();
  const signedIn = useAuth().status === "signedIn";
  const bottomPadding = useBottomPadding();
  const alerts = useQuery({ queryKey: queryKeys.alerts, queryFn: api.alerts.list, enabled: signedIn });
  const refreshControl = useRefreshControl(() => alerts.refetch());

  if (!signedIn) return <SignInPrompt icon="notifications-outline" title={t("alerts.title")} message={t("alerts.signInMessage")} />;
  if (alerts.data === undefined) return alerts.error ? <ErrorState error={alerts.error} onRetry={() => alerts.refetch()} /> : <LoadingState />;

  return (
    <FlatList
      data={alerts.data}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: screenPadding, gap: spacing.md, paddingBottom: bottomPadding, flexGrow: 1 }}
      refreshControl={refreshControl}
      renderItem={({ item }) => <AlertRow alert={item} />}
      ListEmptyComponent={
        <EmptyState
          icon="notifications-outline"
          title={t("alerts.emptyTitle")}
          message={t("alerts.emptyMessage")}
          action={<Button title={t("wishlist.browseProducts")} variant="outline" size="sm" onPress={() => router.navigate("/search")} />}
        />
      }
    />
  );
}

function AlertRow({ alert }: { alert: StockAlert }) {
  const { colors } = useTheme();
  const t = useT();
  const queryClient = useQueryClient();
  const { product } = alert;
  const name = product?.name ?? t("alerts.gone");
  const variant = product?.variants.find((item) => item.id === alert.variantId);
  const remove = useMutation({
    mutationFn: () => api.alerts.remove(alert.id),
    onSuccess: () => {
      queryClient.setQueryData<StockAlert[]>(queryKeys.alerts, (items) => items?.filter((item) => item.id !== alert.id));
    },
    onError: (error) => showAlert(t("alerts.title"), errorMessage(error)),
  });

  return (
    <Pressable
      accessibilityRole="button"
      disabled={!product}
      onPress={() => router.push({ pathname: "/product/[id]", params: { id: alert.productId } })}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface, opacity: pressed || remove.isPending ? 0.7 : 1 })}
    >
      <RemoteImage uri={product?.thumbnailUrl} alt={name} style={{ width: 64, height: 72, borderRadius: radius.md }} iconSize={20} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="callout" numberOfLines={2}>
          {name}
        </Text>
        {alert.variantName ? (
          <Text variant="footnote" tone="muted">
            {alert.variantName}
          </Text>
        ) : null}
        <Text variant="footnote" tone="accent">
          {t(alert.type === "back_in_stock" ? "alerts.backInStock" : "alerts.priceDrop")}
        </Text>
        {product ? <Price price={variant?.price ?? product.price} basePrice={variant ? undefined : product.basePrice} size="sm" /> : null}
      </View>
      <IconButton icon="close" label={t("alerts.removeLabel", { name })} color={colors.textMuted} onPress={remove.isPending ? undefined : () => remove.mutate()} />
    </Pressable>
  );
}
