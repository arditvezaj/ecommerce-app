import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import type { ComponentProps } from "react";
import { View } from "react-native";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/States";
import { spacing } from "@/constants/theme";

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
  return (
    <EmptyState
      icon={icon}
      title={title}
      message={message}
      action={
        <View style={{ gap: spacing.sm, alignItems: "stretch", minWidth: 220 }}>
          <Button title="Sign in" onPress={() => router.push("/auth/sign-in")} />
          <Button title="Create account" variant="ghost" onPress={() => router.push("/auth/sign-up")} />
        </View>
      }
    />
  );
}
