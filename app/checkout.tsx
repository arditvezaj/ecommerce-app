import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SummaryLine } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { EmptyState, ErrorState, InlineNotice, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { radius, screenPadding, shadows, spacing } from "@/constants/theme";
import { useMoney, useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import { formatAddress } from "@/lib/format";

export default function CheckoutScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const money = useMoney();
  const queryClient = useQueryClient();
  const config = useStoreConfig();
  const addresses = useQuery({ queryKey: queryKeys.addresses, queryFn: api.addresses.list });

  const [pickedAddressId, setAddressId] = useState<string | null>(null);
  const [pickedShippingId, setShippingId] = useState<string | null>(null);
  const [pickedPaymentId, setPaymentId] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<string | undefined>();
  const [note, setNote] = useState("");

  // Until the customer picks, use the default address and the first available methods.
  const addressId = addresses.data?.some((a) => a.id === pickedAddressId)
    ? pickedAddressId
    : ((addresses.data?.find((a) => a.isDefault) ?? addresses.data?.[0])?.id ?? null);
  const shippingId = pickedShippingId ?? config.data?.shippingMethods[0]?.id ?? null;
  const paymentId = pickedPaymentId ?? config.data?.paymentMethods[0]?.id ?? null;

  // Same pricing code the backend uses at checkout, so totals here are final.
  const quoteParams = { couponCode: coupon, shippingMethodId: shippingId ?? undefined };
  const quote = useQuery({
    queryKey: queryKeys.cart(quoteParams),
    queryFn: () => api.cart.get(quoteParams),
    enabled: Boolean(shippingId),
    placeholderData: (previous) => previous,
  });

  const placeOrder = useMutation({
    mutationFn: () =>
      api.checkout({
        addressId: addressId!,
        shippingMethodId: shippingId!,
        paymentMethodId: paymentId!,
        couponCode: coupon,
        note: note.trim() || undefined,
      }),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount });
      router.dismissAll();
      router.push({ pathname: "/orders/[id]", params: { id: order.id, placed: "1" } });
    },
  });

  if (config.data === undefined || addresses.data === undefined) {
    const error = config.error ?? addresses.error;
    return error ? <ErrorState error={error} onRetry={() => (void config.refetch(), void addresses.refetch())} /> : <LoadingState />;
  }

  const summary = quote.data?.summary;
  const items = quote.data?.items ?? [];
  if (quote.data && items.length === 0) {
    return <EmptyState icon="bag-outline" title="Your cart is empty" message="Add something to your cart before checking out." action={<Button title="Browse products" variant="outline" size="sm" onPress={() => router.navigate("/search")} />} />;
  }

  const couponError = coupon ? summary?.couponError : undefined;
  const ready = Boolean(addressId && shippingId && paymentId && summary && summary.itemCount > 0 && !couponError && !summary.shippingError);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: 180 + insets.bottom }} keyboardShouldPersistTaps="handled">
        {/* Address */}
        <Group title="Shipping address" action={addresses.data.length ? { label: "Manage", onPress: () => router.push("/addresses") } : undefined}>
          {addresses.data.length === 0 ? (
            <View style={{ padding: spacing.lg, gap: spacing.md }}>
              <Text tone="muted">Add an address to deliver your order to.</Text>
              <Button title="Add address" icon="add" variant="outline" onPress={() => router.push("/addresses/edit")} />
            </View>
          ) : (
            <>
              {addresses.data.map((address, index) => (
                <Option key={address.id} first={index === 0} selected={addressId === address.id} onPress={() => setAddressId(address.id)} title={address.label || address.name} subtitle={formatAddress(address)} />
              ))}
              <Pressable accessibilityRole="button" onPress={() => router.push("/addresses/edit")} style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.lg, borderTopWidth: 0.5, borderTopColor: colors.border }}>
                <Ionicons name="add" size={18} color={colors.accent} />
                <Text variant="callout" tone="accent">
                  Add a new address
                </Text>
              </Pressable>
            </>
          )}
        </Group>

        {/* Delivery */}
        <Group title="Delivery">
          {config.data.shippingMethods.length === 0 ? (
            <Text tone="muted" style={{ padding: spacing.lg }}>
              No delivery options are available right now.
            </Text>
          ) : (
            config.data.shippingMethods.map((method, index) => {
              const free = method.freeShippingThreshold !== null && summary !== undefined && summary.subtotal >= method.freeShippingThreshold;
              const details = [
                method.estimatedDays ? `${method.estimatedDays} ${method.estimatedDays === 1 ? "day" : "days"}` : null,
                method.freeShippingThreshold ? `Free over ${money(method.freeShippingThreshold)}` : null,
                method.description,
              ].filter(Boolean);
              return (
                <Option
                  key={method.id}
                  first={index === 0}
                  selected={shippingId === method.id}
                  onPress={() => setShippingId(method.id)}
                  title={method.name}
                  subtitle={details.join(" · ") || undefined}
                  value={free || method.price === 0 ? "Free" : money(method.price)}
                />
              );
            })
          )}
        </Group>

        {/* Payment */}
        <Group title="Payment">
          {config.data.paymentMethods.map((method, index) => (
            <Option key={method.id} first={index === 0} selected={paymentId === method.id} onPress={() => setPaymentId(method.id)} title={method.name} subtitle={method.description ?? undefined} />
          ))}
        </Group>
        <Text variant="footnote" tone="subtle" style={{ marginTop: -spacing.md }}>
          You won’t be charged in the app. Your order is confirmed and payment is collected as arranged with the store.
        </Text>

        {/* Coupon */}
        <View style={{ gap: spacing.sm }}>
          <Text variant="overline" tone="muted">
            Promo code
          </Text>
          {coupon && !couponError ? (
            <InlineNotice tone="accent" message={`${coupon} applied${summary?.discountTotal ? ` — you save ${money(summary.discountTotal)}` : ""}`} actionLabel="Remove" onPress={() => (setCoupon(undefined), setCouponInput(""))} />
          ) : (
            <View style={{ flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <TextField value={couponInput} onChangeText={setCouponInput} placeholder="Enter code" autoCapitalize="characters" autoCorrect={false} error={couponError} />
              </View>
              <Button title="Apply" variant="secondary" disabled={!couponInput.trim()} loading={quote.isFetching && Boolean(coupon)} onPress={() => setCoupon(couponInput.trim().toUpperCase())} style={{ height: 50 }} />
            </View>
          )}
        </View>

        <TextField label="Order note (optional)" value={note} onChangeText={setNote} placeholder="Delivery instructions, gift message…" multiline maxLength={1000} style={{ minHeight: 70, textAlignVertical: "top" }} />

        {/* Items */}
        <Group title={`Items (${summary?.itemCount ?? items.length})`}>
          {items.map((item, index) => (
            <View key={item.id} style={{ flexDirection: "row", gap: spacing.md, padding: spacing.md, borderTopWidth: index === 0 ? 0 : 0.5, borderTopColor: colors.border, opacity: item.available ? 1 : 0.5 }}>
              <RemoteImage uri={item.imageUrl} alt={item.name} style={{ width: 48, height: 56, borderRadius: radius.sm }} iconSize={16} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="callout" numberOfLines={1}>
                  {item.name}
                </Text>
                <Text variant="footnote" tone="muted">
                  {[item.variantName, `Qty ${item.quantity}`].filter(Boolean).join(" · ")}
                </Text>
                {item.unavailableReason ? (
                  <Text variant="footnote" tone="danger">
                    {item.unavailableReason}
                  </Text>
                ) : null}
              </View>
              <Text variant="callout">{money(item.lineTotal)}</Text>
            </View>
          ))}
        </Group>
      </ScrollView>

      {/* Totals + place order */}
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: screenPadding, paddingBottom: insets.bottom + spacing.md, gap: spacing.xs, backgroundColor: colors.surface, boxShadow: shadows.bar, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }}>
        {summary ? (
          <>
            <SummaryLine label="Subtotal" value={money(summary.subtotal)} />
            {summary.discountTotal > 0 ? <SummaryLine label="Discount" value={`−${money(summary.discountTotal)}`} tone="success" /> : null}
            <SummaryLine label="Shipping" value={summary.shippingTotal === 0 ? "Free" : money(summary.shippingTotal)} />
            {summary.taxTotal > 0 ? <SummaryLine label="Tax" value={money(summary.taxTotal)} /> : null}
            <View style={{ height: spacing.xs }} />
            <SummaryLine label="Total" value={money(summary.total)} strong />
          </>
        ) : (
          <LoadingState style={{ padding: spacing.md }} />
        )}
        {placeOrder.error ? (
          <View style={{ marginTop: spacing.xs }}>
            <InlineNotice message={errorMessage(placeOrder.error)} />
          </View>
        ) : null}
        <Button title="Place order" size="lg" fullWidth disabled={!ready} loading={placeOrder.isPending} onPress={() => placeOrder.mutate()} style={{ marginTop: spacing.sm }} />
      </View>
    </KeyboardAvoidingView>
  );
}

function Group({ title, children, action }: { title: string; children: ReactNode; action?: { label: string; onPress: () => void } }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
        <Text variant="overline" tone="muted">
          {title}
        </Text>
        {action ? (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={action.onPress}>
            <Text variant="footnote" tone="accent" style={{ fontWeight: "600" }}>
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" }}>{children}</View>
    </View>
  );
}

function Option({ title, subtitle, value, selected, onPress, first }: { title: string; subtitle?: string; value?: string; selected: boolean; onPress: () => void; first?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderTopWidth: first ? 0 : 0.5, borderTopColor: colors.border, backgroundColor: pressed ? colors.overlay : "transparent" })}
    >
      <Ionicons name={selected ? "radio-button-on" : "radio-button-off"} size={22} color={selected ? colors.text : colors.textSubtle} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="callout">{title}</Text>
        {subtitle ? (
          <Text variant="footnote" tone="muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? <Text variant="callout">{value}</Text> : null}
    </Pressable>
  );
}
