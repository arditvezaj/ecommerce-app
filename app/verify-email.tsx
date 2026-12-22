import Ionicons from "@expo/vector-icons/Ionicons";
import { useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { EmptyState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { Customer } from "@/lib/api/types";
import { guestOrders } from "@/lib/guestOrders";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

/**
 * Confirms the customer's email. Opened from the Account banner (type the
 * 6-digit code, signed in) or from the email's link
 * agmarket://verify-email?token=… (verifies straight away, signed in or not).
 */
export default function VerifyEmailScreen() {
  const t = useT();
  const { colors } = useTheme();
  const bottomPadding = useBottomPadding();
  const queryClient = useQueryClient();
  const { status, customer, setCustomer } = useAuth();
  const { token } = useLocalSearchParams<{ token?: string }>();

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(Boolean(token));
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);

  const done = ({ customer: updated }: { customer: Customer }) => {
    // A link can be opened while signed in to another account; only update the session if it's theirs.
    if (customer && updated.id === customer.id) setCustomer(updated);
    // Verifying attaches this email's guest orders to the account, so they now live in Orders.
    guestOrders.forgetEmail(updated.email);
    void queryClient.invalidateQueries({ queryKey: ["orders"] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.me });
    setVerified(true);
  };

  // A link verifies on open, once.
  const started = useRef(false);
  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    api.auth
      .verifyEmail({ token })
      .then(done, (e) => setError(errorMessage(e)))
      .finally(() => setBusy(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const submit = async () => {
    if (busy || !/^\d{6}$/.test(code)) return;
    setBusy(true);
    setError(null);
    try {
      done(await api.auth.verifyEmail({ code }));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (resending) return;
    setResending(true);
    setError(null);
    try {
      const result = await api.auth.resendVerification();
      if (result.emailVerified) {
        // Verified meanwhile (e.g. through the link on another device): nothing was sent.
        const fresh = await api.auth.me();
        done({ customer: fresh });
        return;
      }
      setNotice(t("password.emailResent"));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setResending(false);
    }
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace("/account"));

  if (verified) {
    return (
      <>
        <Stack.Screen options={{ title: "" }} />
        <EmptyState icon="checkmark-circle-outline" title={t("password.verifiedTitle")} message={t("password.verifiedMessage")} action={<Button title={t("common.done")} variant="outline" size="sm" onPress={close} />} />
      </>
    );
  }

  if (token) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.lg, padding: screenPadding }}>
        <Stack.Screen options={{ title: "" }} />
        {busy ? (
          <>
            <ActivityIndicator color={colors.textSubtle} />
            <Text tone="muted">{t("password.verifyingLink")}</Text>
          </>
        ) : (
          <>
            <Ionicons name="alert-circle-outline" size={44} color={colors.danger} />
            <Text variant="title">{t("password.verifyLinkFailed")}</Text>
            {error ? <InlineNotice message={error} /> : null}
            {status === "signedIn" ? <Button title={t("password.resendEmail")} variant="outline" loading={resending} onPress={resend} /> : null}
            {notice ? <InlineNotice tone="accent" message={notice} /> : null}
          </>
        )}
      </View>
    );
  }

  if (status !== "signedIn") {
    return <EmptyState icon="mail-outline" title={t("password.verifyTitle")} message={t("password.signInToVerify")} action={<Button title={t("common.signIn")} variant="outline" size="sm" onPress={() => router.replace("/auth/sign-in")} />} />;
  }

  return (
    <KeyboardAvoider>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.xl, gap: spacing.xl, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="display">{t("password.verifyTitle")}</Text>
          <Text tone="muted">{t("password.verifySubtitle", { email: customer?.email ?? "" })}</Text>
        </View>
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
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        {error ? <InlineNotice message={error} /> : notice ? <InlineNotice tone="accent" message={notice} /> : null}
        <Button title={t("password.verifyButton")} size="lg" fullWidth loading={busy} disabled={code.length !== 6} onPress={submit} />
        <Button title={t("password.resendEmail")} variant="ghost" loading={resending} onPress={resend} />
      </ScrollView>
    </KeyboardAvoider>
  );
}
