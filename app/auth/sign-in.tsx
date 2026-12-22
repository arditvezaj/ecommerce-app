import { router, Stack } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { LanguageButton } from "@/components/settings/Sheet";
import { SocialButtons } from "@/components/SocialButtons";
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

export default function SignInScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { signIn, signInWithProvider } = useAuth();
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
    <KeyboardAvoider>
      <Stack.Screen options={{ headerRight: () => <LanguageButton /> }} />
      <ScrollView contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.xl, gap: spacing.xl, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="display">{t("auth.welcomeBack")}</Text>
          <Text tone="muted">{t("auth.signInSubtitle")}</Text>
        </View>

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
          <Button
            title={t("password.forgotLink")}
            variant="ghost"
            size="sm"
            onPress={() => router.push({ pathname: "/auth/forgot-password", params: email.trim() ? { email: email.trim() } : {} })}
            style={{ alignSelf: "flex-end", marginTop: -spacing.sm }}
          />
        </View>

        {error ? <InlineNotice message={error} /> : null}

        <Button title={t("common.signIn")} size="lg" fullWidth loading={busy} disabled={!email.trim() || !password} onPress={submit} />

        {/* A first sign-in here creates the account; the terms are asked for right after. */}
        <SocialButtons
          divider
          disabled={busy}
          onResult={async (result) => {
            await signInWithProvider(result);
            router.back();
          }}
        />

        <View style={{ alignItems: "center", gap: spacing.xs }}>
          <Text variant="subhead" tone="muted">
            {t("auth.newHere")}
          </Text>
          <Button title={t("auth.createAnAccount")} variant="ghost" onPress={() => router.replace("/auth/sign-up")} />
        </View>

        <Button title={t("staff.staffLink")} variant="ghost" size="sm" icon="briefcase-outline" onPress={() => router.replace("/staff/sign-in")} />
      </ScrollView>
    </KeyboardAvoider>
  );
}
