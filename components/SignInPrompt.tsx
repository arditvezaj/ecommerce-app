import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import type { ComponentProps } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/States";
import { spacing } from "@/constants/theme";
import { useT } from "@/lib/i18n";

/** Shown in place of customer-only screens while signed out. */
export function SignInPrompt({
  icon,
  title,
  message,
}: {
  icon: ComponentProps<typeof Ionicons>["name"];
  title: string;
  message: string;
}) {
  const t = useT();
  return (
    <EmptyState
      icon={icon}
      title={title}
      message={message}
      action={
        <View style={{ gap: spacing.sm, alignItems: "stretch", minWidth: 220 }}>
          <Button title={t("common.signIn")} onPress={() => router.push("/auth/sign-in")} />
          <Button title={t("common.createAccount")} variant="ghost" onPress={() => router.push("/auth/sign-up")} />
        </View>
      }
    />
  );
}
