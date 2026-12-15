import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Alert, FlatList, Pressable, RefreshControl, View } from "react-native";

import { QuantityStepper, SummaryLine } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { EmptyState, ErrorState, InlineNotice, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, shadows, spacing } from "@/constants/theme";
import { useMoney, useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import type { CartLine } from "@/lib/api/types";
import { useAuth } from "@/providers/AuthProvider";
import { useCart } from "@/providers/CartProvider";

export default function CartScreen() {
  const { colors } = useTheme();
  const money = useMoney();
  const cart = useCart();
  const { status } = useAuth();
  const config = useStoreConfig();

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      Alert.alert("Cart", errorMessage(error));
    }
  };

  if (cart.isLoading && cart.lines.length === 0) return <LoadingState />;
  if (cart.error && cart.lines.length === 0) return <ErrorState error={cart.error} onRetry={cart.refetch} />;

  const summary = cart.summary;
  const hasUnavailable = cart.lines.some((line) => !line.available);
  const freeThreshold = config.data?.shippingMethods.find((method) => method.freeShippingThreshold)?.freeShippingThreshold ?? null;
  const toFree = freeThreshold && summary ? freeThreshold - summary.subtotal : null;

  const checkout = () => {
    if (status !== "signedIn") {
      router.push("/auth/sign-in");
      return;
    }
    router.push("/checkout");
  };

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={cart.lines}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: screenPadding, gap: spacing.md, flexGrow: 1, paddingBottom: spacing.xl }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={cart.refetch} tintColor={colors.textMuted} />}
        ListHeaderComponent={
          cart.lines.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              {status !== "signedIn" ? (
                <InlineNotice tone="accent" message="Sign in to check out and sync your cart." actionLabel="Sign in" onPress={() => router.push("/auth/sign-in")} />
              ) : null}
              {toFree !== null && toFree > 0 ? (
                <InlineNotice tone="accent" message={`Add ${money(toFree)} more for free shipping.`} />
              ) : null}
              {hasUnavailable ? <InlineNotice tone="warning" message="Some items are unavailable and won't be included at checkout." /> : null}
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <CartRow
            line={item}
            busy={cart.pendingLineId === item.id}
            onQuantity={(quantity) => run(() => cart.update(item.id, quantity))}
            onRemove={() => run(() => cart.remove(item.id))}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="bag-outline"
            title="Your cart is empty"
            message="Items you add will appear here."
            action={<Button title="Start shopping" variant="outline" size="sm" onPress={() => router.navigate("/search")} />}
          />
        }
      />

      {summary && cart.lines.length > 0 ? (
        <View
          style={{
            padding: screenPadding,
            gap: spacing.sm,
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            boxShadow: shadows.bar,
          }}
        >
          <SummaryLine label={`Subtotal (${summary.itemCount} ${summary.itemCount === 1 ? "item" : "items"})`} value={money(summary.subtotal)} />
          {cart.mode === "server" && summary.taxTotal > 0 ? <SummaryLine label="Tax" value={money(summary.taxTotal)} /> : null}
          <Text variant="footnote" tone="subtle">
            Shipping and discounts are calculated at checkout.
          </Text>
          <Button
            title={status === "signedIn" ? "Checkout" : "Sign in to checkout"}
            size="lg"
            fullWidth
            disabled={summary.itemCount === 0}
            onPress={checkout}
            style={{ marginTop: spacing.xs }}
          />
        </View>
      ) : null}
    </View>
  );
}

function CartRow({
  line,
  busy,
  onQuantity,
  onRemove,
}: {
  line: CartLine;
  busy: boolean;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const { colors } = useTheme();
  const money = useMoney();
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/product/[id]", params: { id: line.productId } })}
      style={{
        flexDirection: "row",
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        borderCurve: "continuous",
        backgroundColor: colors.surface,
        opacity: busy ? 0.6 : 1,
      }}
    >
      <RemoteImage uri={line.imageUrl} alt={line.name} style={{ width: 84, height: 100, borderRadius: radius.md }} iconSize={20} />
      <View style={{ flex: 1, gap: spacing.xs }}>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="callout" numberOfLines={2}>
              {line.name}
            </Text>
            {line.variantName ? (
              <Text variant="footnote" tone="muted">
                {line.variantName}
              </Text>
            ) : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${line.name}`} hitSlop={10} onPress={onRemove}>
            <Ionicons name="close" size={20} color={colors.textSubtle} />
          </Pressable>
        </View>
        {line.unavailableReason ? (
          <Text variant="footnote" tone="danger">
            {line.unavailableReason}
          </Text>
        ) : null}
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <QuantityStepper value={line.quantity} max={Math.max(line.maxQuantity, 1)} onChange={onQuantity} disabled={busy} />
          <Text variant="headline" style={{ fontVariant: ["tabular-nums"] }}>
            {money(line.lineTotal)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
