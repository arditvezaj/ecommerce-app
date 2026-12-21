import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Group, Option } from "@/components/checkout/Parts";
import { SummaryLine } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { CheckoutSkeleton, SummarySkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { radius, screenPadding, shadows, spacing } from "@/constants/theme";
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
  const [pickedShippingId, setShippingId] = useState<string | null>(null);
  const [pickedPaymentId, setPaymentId] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState(() => pendingCoupon.get() ?? "");
  const [coupon, setCoupon] = useState<string | undefined>(() => pendingCoupon.get() ?? undefined);
  const [note, setNote] = useState("");

  const shippingId = pickedShippingId ?? config.data?.shippingMethods[0]?.id ?? null;
  const allPaymentMethods = config.data?.paymentMethods ?? [];
  const paymentMethods = allPaymentMethods.filter((method) => cardPaymentsSupported || !isCardMethod(method));
  const paymentId = pickedPaymentId ?? paymentMethods[0]?.id ?? null;
  const paysByCard = isCardMethod(paymentMethods.find((method) => method.id === paymentId));

  const items = guestCart.toMergeItems();
  const quoteBody = { items, couponCode: coupon, shippingMethodId: shippingId ?? undefined };
  const quote = useQuery({
    queryKey: queryKeys.guestQuote(quoteBody),
    queryFn: () => api.cart.quote(quoteBody),
    enabled: Boolean(shippingId) && lines.length > 0,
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
  const ready = Boolean(shippingId && paymentId && summary && summary.itemCount > 0 && !couponError && !summary.shippingError);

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

        {/* Delivery */}
        <Group title={t("checkout.delivery")}>
          {config.data.shippingMethods.length === 0 ? (
            <Text tone="muted" style={{ padding: spacing.lg }}>
              {t("checkout.noDelivery")}
            </Text>
          ) : (
            config.data.shippingMethods.map((method, index) => {
              const free = method.freeShippingThreshold !== null && summary !== undefined && summary.subtotal >= method.freeShippingThreshold;
              const details = [
                method.estimatedDays ? t.plural("checkout.days", method.estimatedDays) : null,
                method.freeShippingThreshold ? t("checkout.freeOver", { amount: money(method.freeShippingThreshold) }) : null,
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
                  value={free || method.price === 0 ? t("common.free") : money(method.price)}
                />
              );
            })
          )}
        </Group>

        {/* Payment */}
        <Group title={t("checkout.payment")}>
          {paymentMethods.map((method, index) => (
            <Option key={method.id} first={index === 0} selected={paymentId === method.id} onPress={() => setPaymentId(method.id)} title={method.name} subtitle={method.description ?? undefined} />
          ))}
        </Group>
        <Text variant="footnote" tone="subtle" style={{ marginTop: -spacing.md }}>
          {paysByCard ? t("payment.cardNote") : t("checkout.paymentNote")}
          {paymentMethods.length < allPaymentMethods.length ? ` ${t("payment.cardOnlyInApp")}` : ""}
        </Text>

        {/* Coupon */}
        <View style={{ gap: spacing.sm }}>
          <Text variant="overline" tone="muted">
            {t("checkout.promoCode")}
          </Text>
          {coupon && !couponError ? (
            <InlineNotice tone="accent" message={summary?.discountTotal ? t("checkout.couponAppliedSaving", { code: coupon, amount: money(summary.discountTotal) }) : t("checkout.couponApplied", { code: coupon })} actionLabel={t("common.remove")} onPress={() => (setCoupon(undefined), setCouponInput(""), pendingCoupon.clear())} />
          ) : (
            <View style={{ flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <TextField value={couponInput} onChangeText={setCouponInput} placeholder={t("checkout.enterCode")} autoCapitalize="characters" autoCorrect={false} error={couponError} />
              </View>
              <Button title={t("common.apply")} variant="secondary" disabled={!couponInput.trim()} loading={quote.isFetching && Boolean(coupon)} onPress={() => setCoupon(couponInput.trim().toUpperCase())} style={{ height: 50 }} />
            </View>
          )}
        </View>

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
          <>
            <SummaryLine label={t("common.subtotal")} value={money(summary.subtotal)} />
            {summary.discountTotal > 0 ? <SummaryLine label={t("common.discount")} value={`−${money(summary.discountTotal)}`} tone="success" /> : null}
            <SummaryLine label={t("common.shipping")} value={summary.shippingTotal === 0 ? t("common.free") : money(summary.shippingTotal)} />
            {summary.taxTotal > 0 ? <SummaryLine label={t("common.tax")} value={money(summary.taxTotal)} /> : null}
            <View style={{ height: spacing.xs }} />
            <SummaryLine label={t("common.total")} value={money(summary.total)} strong />
          </>
        ) : (
          <SummarySkeleton />
        )}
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
