import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { FlatList, Keyboard, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { QuantityStepper, SummaryLine } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { KeyboardAvoider } from "@/components/ui/KeyboardAvoider";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, shadows, spacing } from "@/constants/theme";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useMoney, useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import type { CartLine } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";
import { useCart } from "@/providers/CartProvider";

export default function CartScreen() {
  const { colors } = useTheme();
  const money = useMoney();
  const cart = useCart();
  const { status } = useAuth();
  const config = useStoreConfig();
  const t = useT();
  const refreshControl = useRefreshControl(() => Promise.all([cart.refetch(), config.refetch()]));

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      showAlert(t("nav.cart"), errorMessage(error));
    }
  };

  // Full-screen states are padded for the floating tab bar on iOS so they center in the visible area.
  if (cart.isLoading && cart.lines.length === 0) {
    return (
      <ScrollView contentInsetAdjustmentBehavior="automatic" scrollEnabled={false}>
        <ListSkeleton variant="cart" count={3} />
      </ScrollView>
    );
  }
  if (cart.error && cart.lines.length === 0) {
    return (
      <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
        <ErrorState error={cart.error} onRetry={cart.refetch} />
      </SafeAreaView>
    );
  }

  const summary = cart.summary;
  const hasUnavailable = cart.lines.some((line) => !line.available);
  const freeThreshold = config.data?.shippingMethods.find((method) => method.freeShippingThreshold)?.freeShippingThreshold ?? null;
  const toFree = freeThreshold && summary ? freeThreshold - summary.subtotal : null;

  const checkout = () => {
    // Ends editing, so a quantity still being typed is saved.
    Keyboard.dismiss();
    if (status !== "signedIn") {
      router.push("/auth/sign-in");
      return;
    }
    router.push("/checkout");
  };

  // Rendered outside the list so it centers in the visible area. Inside the list it was
  // centered over a list that runs under the floating tab bar, so it sat too low.
  if (cart.lines.length === 0) {
    return (
      <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
        <EmptyState
          icon="bag-outline"
          title={t("cart.emptyTitle")}
          message={t("cart.emptyMessage")}
          action={<Button title={t("cart.startShopping")} variant="outline" size="sm" onPress={() => router.navigate("/search")} />}
        />
      </SafeAreaView>
    );
  }

  return (
    <KeyboardAvoider>
      <FlatList
        // A tap outside the quantity field only closes the keyboard (which saves the number);
        // with "handled" it would open the tapped product.
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="never"
        data={cart.lines}
        keyExtractor={(item) => item.id}
        // The summary panel below handles the tab bar inset, so the list doesn't need it too.
        contentInsetAdjustmentBehavior={summary ? "never" : "automatic"}
        contentContainerStyle={{ padding: screenPadding, gap: spacing.md, paddingBottom: spacing.xl }}
        refreshControl={refreshControl}
        ListHeaderComponent={
          <View style={{ gap: spacing.sm }}>
            {status !== "signedIn" ? (
              <InlineNotice tone="accent" message={t("cart.signInNotice")} actionLabel={t("common.signIn")} onPress={() => router.push("/auth/sign-in")} />
            ) : null}
            {toFree !== null && toFree > 0 ? (
              <InlineNotice tone="accent" message={t("cart.freeShippingNotice", { amount: money(toFree) })} />
            ) : null}
            {hasUnavailable ? <InlineNotice tone="warning" message={t("cart.unavailableNotice")} /> : null}
          </View>
        }
        renderItem={({ item }) => (
          <CartRow
            line={item}
            busy={cart.pendingLineId === item.id}
            onQuantity={(quantity) => run(() => cart.update(item.id, quantity))}
            onRemove={() => run(() => cart.remove(item.id))}
          />
        )}
      />

      {summary ? (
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
          {/* Pads above the floating glass tab bar on iOS (its height is part of the bottom safe area). */}
          <SafeAreaView edges={["bottom"]} style={{ gap: spacing.sm }}>
            <SummaryLine label={t.plural("cart.subtotalItems", summary.itemCount)} value={money(summary.subtotal)} />
            {cart.mode === "server" && summary.taxTotal > 0 ? <SummaryLine label={t("common.tax")} value={money(summary.taxTotal)} /> : null}
            <Text variant="footnote" tone="subtle">
              {t("cart.calculatedAtCheckout")}
            </Text>
            <Button
              title={status === "signedIn" ? t("nav.checkout") : t("cart.signInToCheckout")}
              size="lg"
              fullWidth
              disabled={summary.itemCount === 0}
              onPress={checkout}
              style={{ marginTop: spacing.xs }}
            />
            {status !== "signedIn" ? (
              <Button
                title={t("guest.continueAsGuest")}
                variant="ghost"
                fullWidth
                disabled={summary.itemCount === 0}
                onPress={() => {
                  Keyboard.dismiss();
                  router.push("/guest-checkout");
                }}
              />
            ) : null}
          </SafeAreaView>
        </View>
      ) : null}
    </KeyboardAvoider>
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
  const t = useT();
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
          <Pressable accessibilityRole="button" accessibilityLabel={t("cart.removeItem", { name: line.name })} hitSlop={10} onPress={onRemove}>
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
