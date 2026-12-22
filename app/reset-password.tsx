import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api } from "@/lib/api/store";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

/**
 * Step 2 of a password reset. Opened from the forgot-password screen with
 * `email` (the customer types the 6-digit code), or from the email's link
 * agmarket://reset-password?token=… (no code needed).
 */
export default function ResetPasswordScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { signInWith } = useAuth();
  const { email, token } = useLocalSearchParams<{ email?: string; token?: string }>();
  const fromLink = Boolean(token);

  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);

  const errors = {
    code: !fromLink && !/^\d{6}$/.test(code.trim()) ? t("password.enterCode") : null,
    password: password.length < 8 ? t("auth.minLength") : null,
    confirm: confirm !== password ? t("password.passwordsDontMatch") : null,
  };
  const valid = !errors.code && !errors.password && !errors.confirm && (fromLink || Boolean(email));

  const submit = async () => {
    setTouched(true);
    if (busy || !valid) return;
    setBusy(true);
    setError(null);
    try {
      const response = await api.auth.resetPassword(
        token ? { token, newPassword: password } : { email: email!, code: code.trim(), newPassword: password },
      );
      await signInWith(response);
      router.dismissAll();
      router.navigate("/account");
      showAlert(t("password.resetDoneTitle"), t("password.resetDoneMessage"));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!email || resending) return;
    setResending(true);
    setError(null);
    try {
      await api.auth.forgotPassword(email);
      setNotice(t("password.codeSent"));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setResending(false);
    }
  };

  return (
    <KeyboardAvoider>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.xl, gap: spacing.xl, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="display">{t("password.resetTitle")}</Text>
          <Text tone="muted">{fromLink ? t("password.resetFromLinkSubtitle") : t("password.resetSubtitle", { email: email ?? "" })}</Text>
        </View>

        <View style={{ gap: spacing.lg }}>
          {!fromLink ? (
            <TextField
              label={t("password.code")}
              icon="keypad-outline"
              value={code}
              onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={6}
              autoFocus
              error={touched ? errors.code : null}
            />
          ) : null}
          <TextField
            label={t("password.newPassword")}
            icon="lock-closed-outline"
            password
            value={password}
            onChangeText={setPassword}
            autoComplete="new-password"
            textContentType="newPassword"
            hint={t("auth.minLength")}
            error={touched ? errors.password : null}
          />
          <TextField
            label={t("password.confirmPassword")}
            icon="lock-closed-outline"
            password
            value={confirm}
            onChangeText={setConfirm}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={submit}
            error={touched ? errors.confirm : null}
          />
        </View>

        {error ? <InlineNotice message={error} /> : notice ? <InlineNotice tone="accent" message={notice} /> : null}

        <Button title={t("password.resetAndSignIn")} size="lg" fullWidth loading={busy} onPress={submit} />
        {!fromLink && email ? <Button title={t("password.resendCode")} variant="ghost" loading={resending} onPress={resend} /> : null}
      </ScrollView>
    </KeyboardAvoider>
  );
}
