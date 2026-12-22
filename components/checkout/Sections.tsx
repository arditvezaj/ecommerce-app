import { useState } from "react";
import { ActivityIndicator, View, type TextInputProps } from "react-native";

import { SummaryLine } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { spacing } from "@/constants/theme";
import type { useDelivery } from "@/hooks/useDelivery";
import { useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import type { CartSummary } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { Group, Option } from "./Parts";

/** Delivery methods for the address, with their real price. */
export function DeliverySection({ delivery, hint }: { delivery: ReturnType<typeof useDelivery>; hint?: string }) {
  const t = useT();
  const money = useMoney();
  const { colors } = useTheme();
  const { options, selectedId, pick } = delivery;
  const list = options.data;

  return (
    <View style={{ gap: spacing.sm }}>
      <Group title={t("checkout.delivery")}>
        {list === undefined ? (
          options.error ? (
            <InlineNotice message={errorMessage(options.error)} actionLabel={t("common.retry")} onPress={() => void options.refetch()} />
          ) : (
            <ActivityIndicator color={colors.textSubtle} style={{ padding: spacing.xl }} />
          )
        ) : list.length === 0 ? (
          <Text tone="muted" style={{ padding: spacing.lg }}>
            {t("checkout.noDelivery")}
          </Text>
        ) : (
          list.map((method, index) => (
            <Option
              key={method.id}
              first={index === 0}
              disabled={!method.available}
              selected={selectedId === method.id}
              onPress={() => pick(method.id)}
              title={method.name}
              subtitle={
                method.available
                  ? [method.estimatedDays ? t.plural("checkout.days", method.estimatedDays) : null, method.description].filter(Boolean).join(" · ") || undefined
                  : t("checkout.deliveryUnavailable")
              }
              value={!method.available ? undefined : method.price === 0 ? t("common.free") : money(method.price)}
            />
          ))
        )}
      </Group>
      {list && options.error ? <InlineNotice message={errorMessage(options.error)} actionLabel={t("common.retry")} onPress={() => void options.refetch()} /> : null}
      {list?.length && !selectedId ? <InlineNotice tone="warning" message={t("checkout.noDeliveryHere")} /> : null}
      {hint ? (
        <Text variant="footnote" tone="subtle">
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * A code or number that changes the totals: typed, then applied. While it is
 * applied and accepted a notice replaces the field; a rejected one stays
 * editable with the server's message, and editing it takes it off the order.
 */
export function ApplyField({
  title,
  hint,
  placeholder,
  initial = "",
  applied,
  appliedMessage,
  error,
  loading,
  onApply,
  onRemove,
  clean = (text) => text.trim(),
  inputProps,
  shortcut,
}: {
  title: string;
  hint?: string;
  placeholder: string;
  initial?: string;
  applied: boolean;
  appliedMessage: string;
  error?: string;
  loading: boolean;
  onApply: (value: string) => void;
  onRemove: () => void;
  clean?: (text: string) => string;
  inputProps?: TextInputProps;
  /** One tap that fills in and applies a value ("Use all"). */
  shortcut?: { label: string; value: string };
}) {
  const t = useT();
  const [text, setText] = useState(initial);
  const value = clean(text);

  return (
    <View style={{ gap: spacing.sm }}>
      <Text variant="overline" tone="muted">
        {title}
      </Text>
      {applied && !error ? (
        <InlineNotice tone="accent" message={appliedMessage} actionLabel={t("common.remove")} onPress={() => (setText(""), onRemove())} />
      ) : (
        <View style={{ flexDirection: "row", gap: spacing.sm, alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <TextField
              {...inputProps}
              accessibilityLabel={placeholder}
              value={text}
              onChangeText={(next) => {
                setText(next);
                if (applied) onRemove();
              }}
              placeholder={placeholder}
              autoCorrect={false}
              error={error}
              hint={hint}
            />
          </View>
          {shortcut && !value ? (
            <Button title={shortcut.label} variant="secondary" onPress={() => (setText(shortcut.value), onApply(shortcut.value))} style={{ height: 50 }} />
          ) : (
            <Button title={t("common.apply")} variant="secondary" disabled={!value} loading={loading && applied} onPress={() => onApply(value)} style={{ height: 50 }} />
          )}
        </View>
      )}
    </View>
  );
}

/** Gift card code; takes money off what is left to pay, not off the total. */
export function GiftCardField({ code, summary, loading, onChange }: { code: string | undefined; summary: CartSummary | undefined; loading: boolean; onChange: (code: string | undefined) => void }) {
  const t = useT();
  const money = useMoney();
  const card = summary?.giftCard;
  return (
    <ApplyField
      title={t("checkout.giftCard")}
      placeholder={t("checkout.enterGiftCard")}
      applied={Boolean(code)}
      appliedMessage={card ? t("checkout.giftCardApplied", { last4: card.last4, amount: money(card.amount) }) : t("checkout.giftCardAdded")}
      error={code ? summary?.giftCardError : undefined}
      loading={loading}
      clean={(text) => text.trim().toUpperCase()}
      onApply={onChange}
      onRemove={() => onChange(undefined)}
      inputProps={{ autoCapitalize: "characters", autoComplete: "off", maxLength: 64 }}
    />
  );
}

/** Every line of the totals panel, down to what is left to pay. */
export function Totals({ summary }: { summary: CartSummary }) {
  const t = useT();
  const money = useMoney();
  const { giftCard, loyaltyDiscount } = summary;
  // Points are part of `discountTotal`; they get their own line.
  const discount = Math.round((summary.discountTotal - loyaltyDiscount) * 100) / 100;
  return (
    <>
      <SummaryLine label={t("common.subtotal")} value={money(summary.subtotal)} />
      {discount > 0 ? <SummaryLine label={t("common.discount")} value={`−${money(discount)}`} tone="success" /> : null}
      {loyaltyDiscount > 0 ? <SummaryLine label={t("checkout.pointsLine", { points: summary.loyaltyPointsUsed })} value={`−${money(loyaltyDiscount)}`} tone="success" /> : null}
      {summary.shippingMethod ? <SummaryLine label={t("common.shipping")} value={summary.shippingTotal === 0 ? t("common.free") : money(summary.shippingTotal)} /> : null}
      {summary.taxTotal > 0 ? <SummaryLine label={t("common.tax")} value={money(summary.taxTotal)} /> : null}
      <View style={{ height: spacing.xs }} />
      <SummaryLine label={t("common.total")} value={money(summary.total)} strong={!giftCard} />
      {giftCard ? (
        <>
          <SummaryLine label={t("ui.giftCardEnding", { last4: giftCard.last4 })} value={`−${money(giftCard.amount)}`} tone="success" />
          <SummaryLine label={t("ui.amountToPay")} value={money(summary.amountDue)} strong />
        </>
      ) : null}
    </>
  );
}
