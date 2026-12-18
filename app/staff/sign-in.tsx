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
import { errorMessage } from "@/lib/api/client";
import { useT } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";

/** Staff sign-in. The backend turns administrators away (they use the web panel). */
export default function StaffSignInScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { signIn } = useStaff();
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
      router.replace("/staff/orders");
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
          <Text variant="display">{t("staff.signInTitle")}</Text>
          <Text tone="muted">{t("staff.signInSubtitle")}</Text>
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
        </View>

        {error ? <InlineNotice message={error} /> : null}

        <Button title={t("common.signIn")} size="lg" fullWidth loading={busy} disabled={!email.trim() || !password} onPress={submit} />
      </ScrollView>
    </KeyboardAvoider>
  );
}
