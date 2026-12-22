import Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps, ReactNode } from "react";
import { ActivityIndicator, Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { useT } from "@/lib/i18n";
import { Button } from "./Button";
import { Text } from "./Text";

type IconName = ComponentProps<typeof Ionicons>["name"];

export function LoadingState({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View style={[{ flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xxl }, style]}>
      <ActivityIndicator color={colors.textMuted} />
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  action,
  style,
}: {
  icon: IconName;
  title: string;
  message?: string;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View style={[{ flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xxl, gap: spacing.md }, style]}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: radius.full,
          backgroundColor: colors.surfaceMuted,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: spacing.xs,
        }}
      >
        <Ionicons name={icon} size={30} color={colors.textMuted} />
      </View>
      <Text variant="headline" style={{ textAlign: "center" }}>
        {title}
      </Text>
      {message ? (
        <Text variant="subhead" tone="muted" style={{ textAlign: "center", maxWidth: 300 }}>
          {message}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: spacing.sm }}>{action}</View> : null}
    </View>
  );
}

export function ErrorState({ error, onRetry, style }: { error: unknown; onRetry?: () => void; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  return (
    <EmptyState
      icon="cloud-offline-outline"
      title={t("ui.loadFailed")}
      message={errorMessage(error)}
      action={onRetry ? <Button title={t("common.tryAgain")} variant="outline" size="sm" onPress={onRetry} /> : undefined}
      style={style}
    />
  );
}

/** Non-blocking banner, e.g. a failed refresh while cached content stays visible. */
export function InlineNotice({
  message,
  tone = "danger",
  onPress,
  actionLabel,
}: {
  message: string;
  tone?: "danger" | "warning" | "accent";
  onPress?: () => void;
  actionLabel?: string;
}) {
  const { colors } = useTheme();
  const bg = tone === "danger" ? colors.dangerSoft : tone === "warning" ? colors.warningSoft : colors.accentSoft;
  const fg = tone === "danger" ? colors.danger : tone === "warning" ? colors.warning : colors.accent;
  const icon: IconName = tone === "accent" ? "information-circle" : "alert-circle";
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.md,
        borderCurve: "continuous",
        backgroundColor: bg,
      }}
    >
      <Ionicons name={icon} size={18} color={fg} />
      <Text variant="footnote" style={{ color: fg, flex: 1 }}>
        {message}
      </Text>
      {actionLabel ? (
        <Text variant="footnote" style={{ color: fg, fontWeight: "700" }}>
          {actionLabel}
        </Text>
      ) : null}
    </Pressable>
  );
}
