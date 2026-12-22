import { router, Stack } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { LanguageButton } from "@/components/settings/Sheet";
import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { ApiError, errorMessage } from "@/lib/api/client";
import { useT } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";

/** Staff sign-in, with a code step for those who turned on two-factor. The backend turns administrators away (they use the web panel). */
export default function StaffSignInScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { signIn } = useStaff();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  /** Null until the server asks for the second step. */
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy || (code !== null && !code.trim())) return;
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password, code?.trim() || undefined);
      router.replace("/staff/orders");
    } catch (e) {
      if (code === null && e instanceof ApiError && e.errorKey === "auth.twoFactorRequired") setCode("");
      else setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const askCode = code !== null;
  return (
    <KeyboardAvoider>
      <Stack.Screen options={{ headerRight: () => <LanguageButton /> }} />
      <ScrollView contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.xl, gap: spacing.xl, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="display">{t(askCode ? "staff.codeTitle" : "staff.signInTitle")}</Text>
          <Text tone="muted">{t(askCode ? "staff.codeSubtitle" : "staff.signInSubtitle")}</Text>
        </View>

        {askCode ? (
          <TextField
            label={t("staff.codeLabel")}
            icon="keypad-outline"
            value={code}
            onChangeText={setCode}
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={20}
            returnKeyType="go"
            onSubmitEditing={submit}
          />
        ) : (
          <View style={{ gap: spacing.lg }}>
            <TextField
              label={t("common.email")}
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
              label={t("common.password")}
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
        )}

        {error ? <InlineNotice message={error} /> : null}

        <Button title={t(askCode ? "staff.confirmCode" : "common.signIn")} size="lg" fullWidth loading={busy} disabled={askCode ? !code.trim() : !email.trim() || !password} onPress={submit} />
        {askCode ? (
          <Button
            title={t("common.back")}
            variant="ghost"
            disabled={busy}
            onPress={() => {
              setCode(null);
              setError(null);
            }}
          />
        ) : null}
      </ScrollView>
    </KeyboardAvoider>
  );
}
