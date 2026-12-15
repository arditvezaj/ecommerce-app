import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { errorMessage } from "@/lib/api/client";
import { useAuth } from "@/providers/AuthProvider";

export default function SignInScreen() {
  const bottomPadding = useBottomPadding();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
      router.back();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.xl, gap: spacing.xl, paddingBottom: bottomPadding }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: spacing.xs }}>
          <Text variant="display">Welcome back</Text>
          <Text tone="muted">Sign in to check out, track orders and sync your cart.</Text>
        </View>

        <View style={{ gap: spacing.lg }}>
          <TextField
            label="Email"
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
          />
          <TextField
            label="Password"
            icon="lock-closed-outline"
            password
            value={password}
            onChangeText={setPassword}
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
        </View>

        {error ? <InlineNotice message={error} /> : null}

        <Button title="Sign in" size="lg" fullWidth loading={busy} disabled={!email.trim() || !password} onPress={submit} />

        <View style={{ alignItems: "center", gap: spacing.xs }}>
          <Text variant="subhead" tone="muted">
            New here?
          </Text>
          <Button title="Create an account" variant="ghost" onPress={() => router.replace("/auth/sign-up")} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
