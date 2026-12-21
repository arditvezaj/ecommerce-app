import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { LanguageButton } from "@/components/settings/Sheet";
import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { errorMessage } from "@/lib/api/client";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignUpScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  // Prefilled when a guest creates an account from their order.
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const errors = {
    name: !name.trim() ? t("auth.enterName") : null,
    email: !EMAIL.test(email.trim()) ? t("auth.enterValidEmail") : null,
    password: password.length < 8 ? t("auth.minLength") : null,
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
    <KeyboardAvoider>
      <Stack.Screen options={{ headerRight: () => <LanguageButton /> }} />
      <ScrollView contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.xl, gap: spacing.xl, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="display">{t("common.createAccount")}</Text>
          <Text tone="muted">{t("auth.signUpSubtitle")}</Text>
        </View>

        <View style={{ gap: spacing.lg }}>
          <TextField label={t("auth.fullName")} icon="person-outline" value={name} onChangeText={setName} autoComplete="name" textContentType="name" error={touched ? errors.name : null} maxLength={120} />
          <TextField
            label={t("common.email")}
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            error={touched ? errors.email : null}
          />
          <TextField label={t("auth.phoneOptional")} icon="call-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={40} />
          <TextField
            label={t("common.password")}
            icon="lock-closed-outline"
            password
            value={password}
            onChangeText={setPassword}
            autoComplete="new-password"
            textContentType="newPassword"
            hint={t("auth.minLength")}
            error={touched ? errors.password : null}
            onSubmitEditing={submit}
          />
        </View>

        {error ? <InlineNotice message={error} /> : null}

        <Button title={t("common.createAccount")} size="lg" fullWidth loading={busy} onPress={submit} />

        <View style={{ alignItems: "center", gap: spacing.xs }}>
          <Text variant="subhead" tone="muted">
            {t("auth.haveAccount")}
          </Text>
          <Button title={t("common.signIn")} variant="ghost" onPress={() => router.replace("/auth/sign-in")} />
        </View>
      </ScrollView>
    </KeyboardAvoider>
  );
}
