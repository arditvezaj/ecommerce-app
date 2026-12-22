import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { StatusBadge } from "@/components/ui/Bits";
import { Text } from "@/components/ui/Text";
import { radius, spacing } from "@/constants/theme";
import { useFormatDate, useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import type { StaffOrder } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";

/** One order in the staff queue and approvals lists. */
export function StaffOrderCard({ order, showReason }: { order: StaffOrder; showReason?: boolean }) {
  const { colors } = useTheme();
  const t = useT();
  const money = useMoney();
  const formatDate = useFormatDate();
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/staff/order/[id]", params: { id: order.id } })}
      style={({ pressed }) => ({
        gap: spacing.sm,
        padding: spacing.lg,
        borderRadius: radius.lg,
        borderCurve: "continuous",
        backgroundColor: colors.surface,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
        <Text variant="headline" numberOfLines={1} style={{ flexShrink: 1 }}>
          {order.orderNumber}
        </Text>
        <StatusBadge status={order.status} />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: spacing.sm }}>
        <Text variant="subhead" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
          {order.customer.name} · {t.plural("staff.itemCount", itemCount)}
        </Text>
        <Text variant="callout" style={{ fontVariant: ["tabular-nums"] }}>
          {money(order.total)}
        </Text>
      </View>
      <Text variant="caption" tone="subtle">
        {[formatDate(order.createdAt, true), order.assignedTo?.name].filter(Boolean).join(" · ")}
      </Text>
      {order.awaitingApproval ? (
        <View style={{ flexDirection: "row", gap: spacing.xs, alignItems: "center", padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.warningSoft }}>
          <Ionicons name="shield-half" size={14} color={colors.warning} />
          <Text variant="footnote" style={{ color: colors.warning, flex: 1 }}>
            {t("staff.awaitingApproval")}
          </Text>
        </View>
      ) : null}
      {order.refundRequest ? (
        <View style={{ flexDirection: "row", gap: spacing.xs, alignItems: "flex-start", padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.warningSoft }}>
          <Ionicons name="return-down-back" size={14} color={colors.warning} style={{ marginTop: 2 }} />
          <Text variant="footnote" style={{ color: colors.warning, flex: 1 }} numberOfLines={showReason ? 3 : 1}>
            {showReason ? order.refundRequest.reason : t("staff.refundRequested")}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
