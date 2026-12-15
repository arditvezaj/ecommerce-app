import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { errorMessage } from "@/lib/api/client";
import { api } from "@/lib/api/store";
import { useAuth } from "@/providers/AuthProvider";

export default function DeleteAccountScreen() {
  const bottomPadding = useBottomPadding();
  const { forgetSession } = useAuth();
  const [password, setPassword] = useState("");

  const remove = useMutation({
    mutationFn: () => api.auth.deleteAccount(password),
    onSuccess: async () => {
      await forgetSession();
      router.dismissAll();
      Alert.alert("Account deleted", "Your account and personal data have been removed.");
    },
  });

  const confirm = () =>
    Alert.alert("Delete your account?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => remove.mutate() },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.lg, paddingBottom: bottomPadding }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: spacing.sm }}>
          <Text variant="title">We’re sorry to see you go</Text>
          <Text tone="muted">Deleting your account permanently removes:</Text>
          <Text tone="muted">{"•  Your profile, saved addresses and wishlist\n•  Your cart and notifications\n•  Your name on any reviews you wrote"}</Text>
          <Text tone="muted">Order records are kept for accounting, without your personal details.</Text>
        </View>
        <TextField label="Enter your password to confirm" password value={password} onChangeText={setPassword} autoComplete="current-password" textContentType="password" />
        {remove.error ? <InlineNotice message={errorMessage(remove.error)} /> : null}
        <Button title="Delete my account" variant="danger" size="lg" fullWidth disabled={!password} loading={remove.isPending} onPress={confirm} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
