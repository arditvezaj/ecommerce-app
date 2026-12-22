import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { errorMessage } from "@/lib/api/client";
import { api } from "@/lib/api/store";
import { useT } from "@/lib/i18n";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Step 1 of a password reset: ask for the email, then go enter the code it receives. */
export default function ForgotPasswordScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const valid = EMAIL.test(email.trim());

  const submit = async () => {
    if (busy || !valid) return;
    setBusy(true);
    setError(null);
    try {
      await api.auth.forgotPassword(email.trim());
      router.replace({ pathname: "/reset-password", params: { email: email.trim() } });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoider>
      <ScrollView contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.xl, gap: spacing.xl, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="display">{t("password.forgotTitle")}</Text>
          <Text tone="muted">{t("password.forgotSubtitle")}</Text>
        </View>
        <TextField
          label={t("common.email")}
          icon="mail-outline"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="send"
          onSubmitEditing={submit}
          autoFocus={!params.email}
        />
        {error ? <InlineNotice message={error} /> : null}
        <Button title={t("password.sendCode")} size="lg" fullWidth loading={busy} disabled={!valid} onPress={submit} />
      </ScrollView>
    </KeyboardAvoider>
  );
}
