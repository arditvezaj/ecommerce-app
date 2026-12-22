import Ionicons from "@expo/vector-icons/Ionicons";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Platform, Pressable, TextInput, View, type StyleProp, type ViewStyle } from "react-native";
import { radius, spacing, typography } from "@/constants/theme";
import { useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { useI18n, useT, type TranslationKey } from "@/lib/i18n";
import { Text } from "./Text";

type IconName = ComponentProps<typeof Ionicons>["name"];

/** Price with the original price struck through when on sale. */
export function Price({
  price,
  basePrice,
  size = "md",
}: {
  price: number;
  basePrice?: number;
  size?: "sm" | "md" | "lg";
}) {
  const money = useMoney();
  const onSale = basePrice !== undefined && basePrice > price;
  const variant = size === "lg" ? "title" : size === "md" ? "headline" : "callout";
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline", gap: spacing.sm, flexWrap: "wrap" }}>
      <Text variant={variant} tone={onSale ? "sale" : "default"} style={{ fontVariant: ["tabular-nums"] }}>
        {money(price)}
      </Text>
      {onSale ? (
        <Text variant={size === "lg" ? "callout" : "footnote"} tone="subtle" style={{ textDecorationLine: "line-through" }}>
          {money(basePrice!)}
        </Text>
      ) : null}
    </View>
  );
}

export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  const { colors } = useTheme();
  const { t, locale } = useI18n();
  const ratingText = rating.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <View style={{ flexDirection: "row", gap: 1 }} accessibilityLabel={t("ui.starsLabel", { rating: ratingText })}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Ionicons
          key={star}
          name={rating >= star ? "star" : rating >= star - 0.5 ? "star-half" : "star-outline"}
          size={size}
          color={colors.star}
        />
      ))}
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  icon,
  swatch,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  /** Fills for a small color circle before the label; several are drawn side by side. */
  swatch?: string[];
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.xs,
        height: 36,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.full,
        backgroundColor: selected ? colors.primary : colors.surface,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.border,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      {icon ? <Ionicons name={icon} size={15} color={selected ? colors.onPrimary : colors.text} /> : null}
      {swatch ? (
        // The mid-grey ring keeps white and black visible on any chip background.
        <View
          style={{
            flexDirection: "row",
            width: 18,
            height: 18,
            marginLeft: -spacing.xs,
            marginRight: spacing.xxs,
            borderRadius: radius.full,
            borderWidth: 1,
            borderColor: "rgba(128,128,128,0.6)",
            overflow: "hidden",
          }}
        >
          {swatch.map((fill, index) => (
            <View key={index} style={{ flex: 1, backgroundColor: fill }} />
          ))}
        </View>
      ) : null}
      <Text variant="footnote" style={{ fontWeight: "600", color: selected ? colors.onPrimary : colors.text }}>
        {label}
      </Text>
    </Pressable>
  );
}

const statusTone: Record<string, "accent" | "warning" | "danger" | "muted" | "success"> = {
  pending: "warning",
  processing: "accent",
  shipped: "accent",
  delivered: "success",
  cancelled: "danger",
  refunded: "muted",
  approved: "success",
  rejected: "danger",
  // Card payment events in an order's timeline.
  paid: "success",
  payment_failed: "danger",
  partially_refunded: "muted",
  partially_shipped: "accent",
  shipment_failed: "danger",
  edited: "muted",
  dispute: "danger",
  return_requested: "warning",
  return_approved: "accent",
  return_rejected: "danger",
  return_received: "accent",
  return_refunded: "muted",
  return_cancelled: "muted",
  ticket_open: "warning",
  ticket_waiting_customer: "accent",
  ticket_closed: "muted",
  po_draft: "muted",
  po_ordered: "accent",
  po_partially_received: "warning",
  po_received: "success",
  po_cancelled: "danger",
  count_open: "accent",
  count_completed: "success",
  count_cancelled: "muted",
};

/** Labels for the status values the API sends (orders, their timeline, and reviews). */
export const statusLabel: Record<string, TranslationKey> = {
  pending: "ui.statusPending",
  processing: "ui.statusProcessing",
  shipped: "ui.statusShipped",
  delivered: "ui.statusDelivered",
  cancelled: "ui.statusCancelled",
  refunded: "ui.statusRefunded",
  approved: "ui.statusApproved",
  rejected: "ui.statusRejected",
  paid: "payment.paidTitle",
  payment_failed: "payment.failedTitle",
  partially_refunded: "ui.statusPartiallyRefunded",
  partially_shipped: "ui.statusPartiallyShipped",
  shipment_failed: "ui.statusShipmentFailed",
  edited: "ui.statusEdited",
  dispute: "ui.statusDisputed",
  return_requested: "ui.statusReturnRequested",
  return_approved: "ui.statusReturnApproved",
  return_rejected: "ui.statusReturnRejected",
  return_received: "ui.statusReturnReceived",
  return_refunded: "ui.statusReturnRefunded",
  return_cancelled: "ui.statusReturnCancelled",
  // Support conversations, with the "ticket_" prefix added by the screens.
  ticket_open: "support.status_open",
  ticket_waiting_customer: "support.status_answered",
  ticket_closed: "support.status_closed",
  // Staff mode: supplier orders ("po_") and stock counts ("count_").
  po_draft: "staff.po_draft",
  po_ordered: "staff.po_ordered",
  po_partially_received: "staff.po_partially_received",
  po_received: "staff.po_received",
  po_cancelled: "staff.po_cancelled",
  count_open: "staff.count_open",
  count_completed: "staff.count_completed",
  count_cancelled: "staff.count_cancelled",
};

/** Labels for `paymentStatus`, shared by the shop's and the staff's order screens. */
export const paymentLabel: Record<string, TranslationKey> = {
  pending: "orders.payment_pending",
  paid: "orders.payment_paid",
  failed: "orders.payment_failed",
  refunded: "orders.payment_refunded",
  partially_refunded: "orders.payment_partially_refunded",
};

export function StatusBadge({ status }: { status: string }) {
  const { colors } = useTheme();
  const t = useT();
  const tone = statusTone[status] ?? "muted";
  const labelKey = statusLabel[status];
  // Unknown statuses fall back to the raw value, capitalized.
  const label = labelKey ? t(labelKey) : status.charAt(0).toUpperCase() + status.slice(1);
  const map = {
    accent: [colors.accentSoft, colors.accent],
    warning: [colors.warningSoft, colors.warning],
    danger: [colors.dangerSoft, colors.danger],
    success: [colors.accentSoft, colors.success],
    muted: [colors.surfaceMuted, colors.textMuted],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ alignSelf: "flex-start", paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.full, backgroundColor: bg }}>
      <Text variant="caption" style={{ color: fg, fontWeight: "700" }}>
        {label}
      </Text>
    </View>
  );
}

/** Minus / plus buttons around a number that can also be typed (whole numbers from `min` to `max`). */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  disabled,
  changeOnType,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  /** Report typed numbers on every keystroke instead of once editing ends. */
  changeOnType?: boolean;
}) {
  const { colors } = useTheme();
  const t = useT();
  // What's being typed (digits only, may be empty); null when not editing.
  const [draft, setDraft] = useState<string | null>(null);
  const current = draft ? Math.min(Math.max(Number(draft), min), max) : value;

  const type = (text: string) => {
    const digits = text.replace(/\D/g, "").replace(/^0+/, "");
    const next = digits ? Math.min(Number(digits), max) : null;
    setDraft(next === null ? "" : String(next));
    if (changeOnType && next !== null && next >= min && next !== value) onChange(next);
  };
  // An empty field goes back to the last quantity.
  const finishTyping = () => {
    setDraft(null);
    if (!changeOnType && current !== value) onChange(current);
  };

  const button = (icon: IconName, label: string, next: number, enabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={!enabled || disabled}
      hitSlop={6}
      onPress={() => {
        setDraft(null);
        onChange(next);
      }}
      style={({ pressed }) => ({
        width: 32,
        height: 32,
        alignItems: "center",
        justifyContent: "center",
        opacity: !enabled || disabled ? 0.3 : pressed ? 0.5 : 1,
      })}
    >
      <Ionicons name={icon} size={16} color={colors.text} />
    </Pressable>
  );
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
      }}
    >
      {button("remove", t("ui.decreaseQuantity"), current - 1, current > min)}
      <TextInput
        accessibilityLabel={t("common.quantity")}
        value={draft === "" ? "" : String(current)}
        onChangeText={type}
        onBlur={finishTyping}
        editable={!disabled}
        keyboardType="number-pad"
        inputMode="numeric"
        returnKeyType="done"
        selectTextOnFocus
        // On web a click would bubble up to a pressable row around the stepper (cart lines).
        {...(Platform.OS === "web" ? { onClick: (event: { stopPropagation: () => void }) => event.stopPropagation() } : null)}
        style={{
          width: 36,
          height: 32,
          padding: 0,
          textAlign: "center",
          textAlignVertical: "center",
          includeFontPadding: false,
          fontSize: typography.callout.fontSize,
          fontWeight: typography.callout.fontWeight,
          fontVariant: ["tabular-nums"],
          color: colors.text,
        }}
      />
      {button("add", t("ui.increaseQuantity"), current + 1, current < max)}
    </View>
  );
}

/** Grouped container for list rows, settings-style. */
export function Section({ title, children, style, footer }: { title?: string; children: ReactNode; style?: StyleProp<ViewStyle>; footer?: string }) {
  const { colors } = useTheme();
  return (
    <View style={[{ gap: spacing.sm }, style]}>
      {title ? (
        <Text variant="overline" tone="muted" style={{ paddingHorizontal: spacing.xs }}>
          {title}
        </Text>
      ) : null}
      <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" }}>
        {children}
      </View>
      {footer ? (
        <Text variant="footnote" tone="subtle" style={{ paddingHorizontal: spacing.xs }}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

export function Row({
  icon,
  title,
  subtitle,
  value,
  onPress,
  destructive,
  trailing,
  first,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  trailing?: ReactNode;
  first?: boolean;
}) {
  const { colors } = useTheme();
  const tint = destructive ? colors.danger : colors.text;
  const content = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, minHeight: 54 }}>
      {icon ? <Ionicons name={icon} size={20} color={tint} /> : null}
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: spacing.sm,
          alignSelf: "stretch",
          paddingVertical: spacing.md,
          borderTopWidth: first ? 0 : 0.5,
          borderTopColor: colors.border,
        }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="body" style={{ color: tint }}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="footnote" tone="muted">
              {subtitle}
            </Text>
          ) : null}
        </View>
        {value ? (
          <Text variant="subhead" tone="muted">
            {value}
          </Text>
        ) : null}
        {trailing}
        {onPress && !destructive ? <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} /> : null}
      </View>
    </View>
  );
  // Without its own action it stays a plain view: a disabled button would hide a switch or button in `trailing` from screen readers.
  if (!onPress) return content;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ backgroundColor: pressed ? colors.overlay : "transparent" })}>
      {content}
    </Pressable>
  );
}

/** Count bubble for tab icons and rows. */
export function CountBadge({ count }: { count: number }) {
  const { colors } = useTheme();
  if (count <= 0) return null;
  return (
    <View style={{ minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: radius.full, backgroundColor: colors.sale, alignItems: "center", justifyContent: "center" }}>
      <Text variant="caption" style={{ color: "#FFFFFF", fontWeight: "700" }}>
        {count > 99 ? "99+" : count}
      </Text>
    </View>
  );
}

export function SummaryLine({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: "accent" | "success" }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
      <Text variant={strong ? "headline" : "subhead"} tone={strong ? "default" : "muted"}>
        {label}
      </Text>
      <Text variant={strong ? "title" : "callout"} tone={tone ?? "default"} style={{ fontVariant: ["tabular-nums"] }}>
        {value}
      </Text>
    </View>
  );
}
