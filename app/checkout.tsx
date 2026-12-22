import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Group, Option } from "@/components/checkout/Parts";
import { ApplyField, DeliverySection, GiftCardField, Totals } from "@/components/checkout/Sections";
import { Button } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { CheckoutSkeleton, SummarySkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { radius, screenPadding, shadows, spacing } from "@/constants/theme";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useDelivery } from "@/hooks/useDelivery";
import { useMoney, useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import { payAndOpenOrder } from "@/lib/checkoutFlow";
import { formatAddress } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { pendingCoupon } from "@/lib/pendingCoupon";
import { cardPaymentsSupported, isCardMethod } from "@/lib/payments";
import { useCart } from "@/providers/CartProvider";

export default function CheckoutScreen() {
  const { colors } = useTheme();
  const t = useT();
  const insets = useSafeAreaInsets();
  // Measured height of the floating totals panel; the list keeps that much room so the last items stay visible.
  const [panelHeight, setPanelHeight] = useState(260);
  const money = useMoney();
  const queryClient = useQueryClient();
  const config = useStoreConfig();
  const cart = useCart();
  const addresses = useQuery({ queryKey: queryKeys.addresses, queryFn: api.addresses.list });

  const [pickedAddressId, setAddressId] = useState<string | null>(null);
  const [pickedPaymentId, setPaymentId] = useState<string | null>(null);
  // A code picked from a home-screen promotion is applied straight away.
  const [coupon, setCoupon] = useState<string | undefined>(() => pendingCoupon.get() ?? undefined);
  const [giftCard, setGiftCard] = useState<string | undefined>();
  const [points, setPoints] = useState<number | undefined>();
  const [note, setNote] = useState("");

  // Until the customer picks, use the default address and the first available methods.
  const addressId = addresses.data?.some((a) => a.id === pickedAddressId)
    ? pickedAddressId
    : ((addresses.data?.find((a) => a.isDefault) ?? addresses.data?.[0])?.id ?? null);
  // Card methods need the native Stripe sheet, so web offers only the others.
  const allPaymentMethods = config.data?.paymentMethods ?? [];
  const paymentMethods = allPaymentMethods.filter((method) => cardPaymentsSupported || !isCardMethod(method));
  const paymentId = pickedPaymentId ?? paymentMethods[0]?.id ?? null;
  const paysByCard = isCardMethod(paymentMethods.find((method) => method.id === paymentId));

  // Delivery prices and tax depend on where it goes.
  const address = addresses.data?.find((a) => a.id === addressId);
  const destination = { country: address?.country, city: address?.city };
  const cartItems = cart.lines.filter((line) => line.available).map((line) => ({ productId: line.productId, variantId: line.variantId ?? undefined, quantity: line.quantity }));
  const delivery = useDelivery({ items: cartItems, ...destination, couponCode: coupon });
  const shippingId = delivery.selectedId;

  // Points: only while the store's programme is on.
  const loyalty = useQuery({ queryKey: queryKeys.loyalty, queryFn: api.loyalty, enabled: Boolean(config.data?.loyalty), staleTime: 0 });
  const ownPoints = loyalty.data?.points ?? 0;
  const canUsePoints = Boolean(loyalty.data?.enabled && ownPoints > 0 && loyalty.data.pointValue > 0);

  // Same pricing code the backend uses at checkout, so totals here are final.
  const quoteParams = { couponCode: coupon, shippingMethodId: shippingId ?? undefined, ...destination, giftCardCode: giftCard, loyaltyPoints: points };
  const quote = useQuery({
    queryKey: queryKeys.cart(quoteParams),
    queryFn: () => api.cart.get(quoteParams),
    enabled: addresses.data !== undefined,
    placeholderData: (previous) => previous,
  });
  // Prices, stock and shipping can change while checkout is open; a pull re-quotes everything.
  const refreshControl = useRefreshControl(() => Promise.all([config.refetch(), addresses.refetch(), cart.refetch(), delivery.options.refetch(), quote.refetch(), config.data?.loyalty ? loyalty.refetch() : null]));

  const placeOrder = useMutation({
    mutationFn: () =>
      api.checkout({
        addressId: addressId!,
        shippingMethodId: shippingId!,
        paymentMethodId: paymentId!,
        couponCode: coupon,
        giftCardCode: giftCard,
        loyaltyPoints: points,
        note: note.trim() || undefined,
      }),
    onSuccess: async ({ payment, ...order }) => {
      pendingCoupon.clear();
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.unreadCount });
      queryClient.invalidateQueries({ queryKey: queryKeys.loyalty });
      // The button keeps spinning while the card sheet is up: the order exists, payment is the last step.
      await payAndOpenOrder({ order, payment, storeName: config.data?.storeName ?? "" });
    },
  });

  if (config.data === undefined || addresses.data === undefined) {
    const error = config.error ?? addresses.error;
    return error ? <ErrorState error={error} onRetry={() => (void config.refetch(), void addresses.refetch())} /> : <CheckoutSkeleton />;
  }

  const summary = quote.data?.summary;
  const items = quote.data?.items ?? [];
  // After ordering the cart is empty too, but then the order screen is about to open.
  if (quote.data && items.length === 0 && !placeOrder.isPending && !placeOrder.isSuccess) {
    return <EmptyState icon="bag-outline" title={t("checkout.emptyTitle")} message={t("checkout.emptyMessage")} action={<Button title={t("checkout.browseProducts")} variant="outline" size="sm" onPress={() => router.navigate("/search")} />} />;
  }

  const couponError = coupon ? summary?.couponError : undefined;
  const couponSaving = summary ? Math.round((summary.discountTotal - summary.loyaltyDiscount) * 100) / 100 : 0;
  const nothingToPay = summary?.giftCard != null && summary.amountDue === 0;
  // Totals from before the last change can't be ordered on: wait for the new ones.
  const settled = !quote.isPlaceholderData && !delivery.options.isPlaceholderData;
  const accepted = summary && summary.itemCount > 0 && !couponError && !summary.shippingError && !summary.giftCardError && !summary.loyaltyError;
  const ready = Boolean(addressId && shippingId && paymentId && accepted && settled);

  return (
    <KeyboardAvoider>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: panelHeight + spacing.xl }} refreshControl={refreshControl} {...keyboardScrollProps}>
        {/* Address */}
        <Group title={t("checkout.shippingAddress")} action={addresses.data.length ? { label: t("checkout.manage"), onPress: () => router.push("/addresses") } : undefined}>
          {addresses.data.length === 0 ? (
            <View style={{ padding: spacing.lg, gap: spacing.md }}>
              <Text tone="muted">{t("checkout.noAddress")}</Text>
              <Button title={t("checkout.addAddress")} icon="add" variant="outline" onPress={() => router.push("/addresses/edit")} />
            </View>
          ) : (
            <>
              {addresses.data.map((address, index) => (
                <Option key={address.id} first={index === 0} selected={addressId === address.id} onPress={() => setAddressId(address.id)} title={address.label || address.name} subtitle={formatAddress(address)} />
              ))}
              <Pressable accessibilityRole="button" onPress={() => router.push("/addresses/edit")} style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.lg, borderTopWidth: 0.5, borderTopColor: colors.border }}>
                <Ionicons name="add" size={18} color={colors.accent} />
                <Text variant="callout" tone="accent">
                  {t("checkout.addNewAddress")}
                </Text>
              </Pressable>
            </>
          )}
        </Group>

        <DeliverySection delivery={delivery} />

        {/* Payment. The server still wants a method when a gift card covers everything, but there is nothing to choose. */}
        {nothingToPay ? (
          <InlineNotice tone="accent" message={t("checkout.nothingToPay")} />
        ) : (
          <>
            <Group title={t("checkout.payment")}>
              {paymentMethods.map((method, index) => (
                <Option key={method.id} first={index === 0} selected={paymentId === method.id} onPress={() => setPaymentId(method.id)} title={method.name} subtitle={method.description ?? undefined} />
              ))}
            </Group>
            <Text variant="footnote" tone="subtle" style={{ marginTop: -spacing.md }}>
              {paysByCard ? t("payment.cardNote") : t("checkout.paymentNote")}
              {paymentMethods.length < allPaymentMethods.length ? ` ${t("payment.cardOnlyInApp")}` : ""}
            </Text>
          </>
        )}

        <ApplyField
          title={t("checkout.promoCode")}
          placeholder={t("checkout.enterCode")}
          initial={coupon}
          applied={Boolean(coupon)}
          appliedMessage={couponSaving > 0 ? t("checkout.couponAppliedSaving", { code: coupon ?? "", amount: money(couponSaving) }) : t("checkout.couponApplied", { code: coupon ?? "" })}
          error={couponError}
          loading={quote.isFetching}
          clean={(text) => text.trim().toUpperCase()}
          onApply={setCoupon}
          onRemove={() => (setCoupon(undefined), pendingCoupon.clear())}
          inputProps={{ autoCapitalize: "characters" }}
        />
        <GiftCardField code={giftCard} summary={summary} loading={quote.isFetching} onChange={setGiftCard} />
        {canUsePoints ? (
          <ApplyField
            title={t("checkout.points")}
            hint={t("checkout.pointsBalance", { points: ownPoints, amount: money(loyalty.data?.value ?? 0) })}
            placeholder={t("checkout.pointsPlaceholder")}
            applied={points !== undefined}
            appliedMessage={summary?.loyaltyPointsUsed ? t("checkout.pointsApplied", { points: summary.loyaltyPointsUsed, amount: money(summary.loyaltyDiscount) }) : t("checkout.pointsAdded")}
            error={points ? summary?.loyaltyError : undefined}
            loading={quote.isFetching}
            clean={(text) => text.replace(/\D/g, "").replace(/^0+/, "")}
            onApply={(value) => setPoints(Number(value))}
            onRemove={() => setPoints(undefined)}
            inputProps={{ keyboardType: "number-pad", inputMode: "numeric", maxLength: 9 }}
            shortcut={{ label: t("checkout.pointsUseAll"), value: String(ownPoints) }}
          />
        ) : null}

        <TextField label={t("checkout.noteLabel")} value={note} onChangeText={setNote} placeholder={t("checkout.notePlaceholder")} multiline maxLength={1000} style={{ minHeight: 70, textAlignVertical: "top" }} />

        {/* Items */}
        <Group title={t("checkout.items", { count: summary?.itemCount ?? items.length })}>
          {items.map((item, index) => (
            <View key={item.id} style={{ flexDirection: "row", gap: spacing.md, padding: spacing.md, borderTopWidth: index === 0 ? 0 : 0.5, borderTopColor: colors.border, opacity: item.available ? 1 : 0.5 }}>
              <RemoteImage uri={item.imageUrl} alt={item.name} style={{ width: 48, height: 56, borderRadius: radius.sm }} iconSize={16} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="callout" numberOfLines={1}>
                  {item.name}
                </Text>
                <Text variant="footnote" tone="muted">
                  {[item.variantName, t("checkout.qty", { count: item.quantity })].filter(Boolean).join(" · ")}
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
      <View
        onLayout={(event) => setPanelHeight(event.nativeEvent.layout.height)}
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: screenPadding, paddingBottom: insets.bottom + spacing.md, gap: spacing.xs, backgroundColor: colors.surface, boxShadow: shadows.bar, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }}>
        {summary ? (
          <Totals summary={summary} />
        ) : (
          <SummarySkeleton />
        )}
        {quote.error ? (
          <View style={{ marginTop: spacing.xs }}>
            <InlineNotice message={errorMessage(quote.error)} actionLabel={t("common.retry")} onPress={() => void quote.refetch()} />
          </View>
        ) : null}
        {placeOrder.error ? (
          <View style={{ marginTop: spacing.xs }}>
            <InlineNotice message={errorMessage(placeOrder.error)} />
          </View>
        ) : null}
        <Button title={t("checkout.placeOrder")} size="lg" fullWidth disabled={!ready} loading={placeOrder.isPending} onPress={() => placeOrder.mutate()} style={{ marginTop: spacing.sm }} />
      </View>
    </KeyboardAvoider>
  );
}

