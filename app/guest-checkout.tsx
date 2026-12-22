import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Group, Option } from "@/components/checkout/Parts";
import { ApplyField, DeliverySection, GiftCardField, Totals } from "@/components/checkout/Sections";
import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { CheckoutSkeleton, SummarySkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { radius, screenPadding, shadows, spacing } from "@/constants/theme";
import { useDebounced } from "@/hooks/useDebounced";
import { useDelivery } from "@/hooks/useDelivery";
import { useMoney, useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import { payAndOpenOrder } from "@/lib/checkoutFlow";
import { guestCart, useGuestLines } from "@/lib/guestCart";
import { guestOrders } from "@/lib/guestOrders";
import { useT } from "@/lib/i18n";
import { cardPaymentsSupported, isCardMethod } from "@/lib/payments";
import { pendingCoupon } from "@/lib/pendingCoupon";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Form = Record<"email" | "name" | "phone" | "line1" | "line2" | "city" | "region" | "postalCode" | "country", string>;

/**
 * Checkout without an account. The cart stays on the device; the server prices
 * it with the same code as a signed-in checkout. The order's access token is
 * kept on the device so the guest can open the order again.
 */
export default function GuestCheckoutScreen() {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const money = useMoney();
  const config = useStoreConfig();
  const lines = useGuestLines();
  const [panelHeight, setPanelHeight] = useState(260);

  const [form, setForm] = useState<Form>({ email: "", name: "", phone: "", line1: "", line2: "", city: "", region: "", postalCode: "", country: "" });
  const [touched, setTouched] = useState(false);
  const [pickedPaymentId, setPaymentId] = useState<string | null>(null);
  const [coupon, setCoupon] = useState<string | undefined>(() => pendingCoupon.get() ?? undefined);
  const [giftCard, setGiftCard] = useState<string | undefined>();
  const [note, setNote] = useState("");

  const allPaymentMethods = config.data?.paymentMethods ?? [];
  const paymentMethods = allPaymentMethods.filter((method) => cardPaymentsSupported || !isCardMethod(method));
  const paymentId = pickedPaymentId ?? paymentMethods[0]?.id ?? null;
  const paysByCard = isCardMethod(paymentMethods.find((method) => method.id === paymentId));

  // Delivery prices and tax follow the address; wait for a pause in typing before asking again.
  const country = useDebounced(form.country.trim(), 600) || undefined;
  const city = useDebounced(form.city.trim(), 600) || undefined;
  const addressSettled = (country ?? "") === form.country.trim() && (city ?? "") === form.city.trim();
  const items = guestCart.toMergeItems();
  const delivery = useDelivery({ items, country, city, couponCode: coupon });
  const shippingId = delivery.selectedId;
  const quoteBody = { items, couponCode: coupon, shippingMethodId: shippingId ?? undefined, country, city, giftCardCode: giftCard };
  const quote = useQuery({
    queryKey: queryKeys.guestQuote(quoteBody),
    queryFn: () => api.cart.quote(quoteBody),
    enabled: lines.length > 0,
    placeholderData: (previous) => previous,
  });

  const set = (key: keyof Form) => (value: string) => setForm((current) => ({ ...current, [key]: value }));
  const errors: Partial<Record<keyof Form, string | null>> = {
    email: !EMAIL.test(form.email.trim()) ? t("auth.enterValidEmail") : null,
    name: !form.name.trim() ? t("common.required") : null,
    line1: !form.line1.trim() ? t("common.required") : null,
    city: !form.city.trim() ? t("common.required") : null,
    country: form.country.trim().length < 2 ? t("common.required") : null,
  };
  const formValid = Object.values(errors).every((error) => !error);
  const shown = (key: keyof Form) => (touched ? (errors[key] ?? null) : null);

  const placeOrder = useMutation({
    mutationFn: () =>
      api.guestCheckout({
        email: form.email.trim(),
        name: form.name.trim(),
        phone: form.phone.trim() || undefined,
        items,
        shippingAddress: {
          name: form.name.trim(),
          phone: form.phone.trim() || undefined,
          line1: form.line1.trim(),
          line2: form.line2.trim() || undefined,
          city: form.city.trim(),
          region: form.region.trim() || undefined,
          postalCode: form.postalCode.trim() || undefined,
          country: form.country.trim(),
        },
        shippingMethodId: shippingId!,
        paymentMethodId: paymentId!,
        couponCode: coupon,
        giftCardCode: giftCard,
        note: note.trim() || undefined,
      }),
    onSuccess: async ({ payment, accessToken, ...order }) => {
      guestOrders.add({ id: order.id, orderNumber: order.orderNumber, email: form.email.trim(), accessToken, total: order.total, createdAt: order.createdAt });
      guestCart.clear();
      pendingCoupon.clear();
      await payAndOpenOrder({ order, payment, storeName: config.data?.storeName ?? "", guest: true });
    },
  });

  if (lines.length === 0 && !placeOrder.isPending && !placeOrder.isSuccess) {
    return <EmptyState icon="bag-outline" title={t("checkout.emptyTitle")} message={t("checkout.emptyMessage")} action={<Button title={t("checkout.browseProducts")} variant="outline" size="sm" onPress={() => router.navigate("/search")} />} />;
  }
  if (config.data === undefined) {
    return config.error ? <ErrorState error={config.error} onRetry={() => config.refetch()} /> : <CheckoutSkeleton />;
  }
  if (quote.data === undefined && quote.error) {
    return <ErrorState error={quote.error} onRetry={() => quote.refetch()} />;
  }

  const summary = quote.data?.summary;
  const quotedItems = quote.data?.items ?? [];
  const couponError = coupon ? summary?.couponError : undefined;
  const couponSaving = summary ? Math.round((summary.discountTotal - summary.loyaltyDiscount) * 100) / 100 : 0;
  const nothingToPay = summary?.giftCard != null && summary.amountDue === 0;
  // Totals from before the last change can't be ordered on: wait for the new ones.
  const settled = addressSettled && !quote.isPlaceholderData && !delivery.options.isPlaceholderData;
  const accepted = summary && summary.itemCount > 0 && !couponError && !summary.shippingError && !summary.giftCardError;
  const ready = Boolean(shippingId && paymentId && accepted && settled);

  const submit = () => {
    setTouched(true);
    if (formValid && ready) placeOrder.mutate();
  };

  return (
    <KeyboardAvoider>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: panelHeight + spacing.xl }} {...keyboardScrollProps}>
        <Button title={t("guest.signInInstead")} variant="ghost" size="sm" icon="person-circle-outline" onPress={() => router.push("/auth/sign-in")} style={{ alignSelf: "flex-start", marginBottom: -spacing.md }} />

        {/* Contact */}
        <View style={{ gap: spacing.md }}>
          <Text variant="overline" tone="muted">
            {t("guest.contact")}
          </Text>
          <TextField label={t("common.email")} icon="mail-outline" value={form.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" hint={t("guest.contactNote")} error={shown("email")} maxLength={200} />
          <TextField label={t("auth.fullName")} value={form.name} onChangeText={set("name")} autoComplete="name" textContentType="name" error={shown("name")} maxLength={120} />
          <TextField label={t("auth.phoneOptional")} value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={40} />
        </View>

        {/* Address */}
        <View style={{ gap: spacing.md }}>
          <Text variant="overline" tone="muted">
            {t("guest.shippingAddress")}
          </Text>
          <TextField label={t("addresses.line1")} placeholder={t("addresses.line1Placeholder")} value={form.line1} onChangeText={set("line1")} autoComplete="street-address" textContentType="streetAddressLine1" error={shown("line1")} maxLength={200} />
          <TextField label={t("addresses.line2")} value={form.line2} onChangeText={set("line2")} textContentType="streetAddressLine2" maxLength={200} />
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <TextField label={t("addresses.postalCode")} value={form.postalCode} onChangeText={set("postalCode")} autoComplete="postal-code" textContentType="postalCode" maxLength={20} />
            </View>
            <View style={{ flex: 1.4 }}>
              <TextField label={t("addresses.city")} value={form.city} onChangeText={set("city")} textContentType="addressCity" error={shown("city")} maxLength={120} />
            </View>
          </View>
          <TextField label={t("addresses.region")} value={form.region} onChangeText={set("region")} textContentType="addressState" maxLength={120} />
          <TextField label={t("addresses.country")} value={form.country} onChangeText={set("country")} autoComplete="country" textContentType="countryName" error={shown("country")} maxLength={56} />
        </View>

        <DeliverySection delivery={delivery} hint={country && city ? t("checkout.deliveryForAddress") : t("checkout.deliveryNoAddress")} />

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

        <TextField label={t("checkout.noteLabel")} value={note} onChangeText={setNote} placeholder={t("checkout.notePlaceholder")} multiline maxLength={1000} style={{ minHeight: 70, textAlignVertical: "top" }} />

        {/* Items */}
        <Group title={t("checkout.items", { count: summary?.itemCount ?? lines.length })}>
          {quotedItems.map((item, index) => (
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
        style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: screenPadding, paddingBottom: insets.bottom + spacing.md, gap: spacing.xs, backgroundColor: colors.surface, boxShadow: shadows.bar, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl }}
      >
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
        <Button title={t("checkout.placeOrder")} size="lg" fullWidth disabled={!ready} loading={placeOrder.isPending} onPress={submit} style={{ marginTop: spacing.sm }} />
      </View>
    </KeyboardAvoider>
  );
}
