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

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignUpScreen() {
  const bottomPadding = useBottomPadding();
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const errors = {
    name: !name.trim() ? "Enter your name" : null,
    email: !EMAIL.test(email.trim()) ? "Enter a valid email" : null,
    password: password.length < 8 ? "At least 8 characters" : null,
  };
  const valid = !errors.name && !errors.email && !errors.password;

  const submit = async () => {
    setTouched(true);
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      await signUp({ name: name.trim(), email: email.trim(), password, phone: phone.trim() || undefined });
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
          <Text variant="display">Create account</Text>
          <Text tone="muted">It takes less than a minute.</Text>
        </View>

        <View style={{ gap: spacing.lg }}>
          <TextField label="Full name" icon="person-outline" value={name} onChangeText={setName} autoComplete="name" textContentType="name" error={touched ? errors.name : null} maxLength={120} />
          <TextField
            label="Email"
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            error={touched ? errors.email : null}
          />
          <TextField label="Phone (optional)" icon="call-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={40} />
          <TextField
            label="Password"
            icon="lock-closed-outline"
            password
            value={password}
            onChangeText={setPassword}
            autoComplete="new-password"
            textContentType="newPassword"
            hint="At least 8 characters"
            error={touched ? errors.password : null}
            onSubmitEditing={submit}
          />
        </View>

        {error ? <InlineNotice message={error} /> : null}

        <Button title="Create account" size="lg" fullWidth loading={busy} onPress={submit} />

        <View style={{ alignItems: "center", gap: spacing.xs }}>
          <Text variant="subhead" tone="muted">
            Already have an account?
          </Text>
          <Button title="Sign in" variant="ghost" onPress={() => router.replace("/auth/sign-in")} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
