import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { StatusBadge } from "@/components/ui/Bits";
import { Text } from "@/components/ui/Text";
import { radius, spacing } from "@/constants/theme";
import { useFormatDate } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import type { ReturnRequest } from "@/lib/api/types";

/** One return in a list. `guest` opens it with the order's access token kept on this device. */
export function ReturnCard({ item, guest }: { item: ReturnRequest; guest?: boolean }) {
  const { colors } = useTheme();
  const formatDate = useFormatDate();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/returns/[id]", params: { id: item.id, ...(guest ? { guestOrder: item.orderId } : {}) } })}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface, opacity: pressed ? 0.85 : 1 })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="headline">{item.number}</Text>
        <Text variant="footnote" tone="muted" numberOfLines={2}>
          {item.items.map((line) => `${line.quantity} × ${line.name}`).join(", ")}
        </Text>
        <Text variant="caption" tone="subtle">
          {formatDate(item.createdAt)}
        </Text>
      </View>
      <StatusBadge status={`return_${item.status}`} />
      <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
    </Pressable>
  );
}
