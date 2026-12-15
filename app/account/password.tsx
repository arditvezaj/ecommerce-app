import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView } from "react-native";

import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { errorMessage } from "@/lib/api/client";
import { api } from "@/lib/api/store";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

export default function ChangePasswordScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { applyAuthResponse } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState(false);

  const change = useMutation({
    mutationFn: () => api.auth.changePassword({ currentPassword: current, newPassword: next }),
    onSuccess: async (response) => {
      // Other sessions are revoked; this device continues with the fresh tokens.
      await applyAuthResponse(response);
      Alert.alert(t("account.passwordChanged"), t("account.passwordChangedMessage"), [{ text: t("common.ok"), onPress: () => router.back() }]);
    },
  });

  const errors = {
    next: next.length < 8 ? t("account.minLength") : next === current ? t("account.mustDiffer") : null,
    confirm: confirm !== next ? t("account.passwordsDontMatch") : null,
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.lg, paddingBottom: bottomPadding }} keyboardShouldPersistTaps="handled">
        <Text tone="muted">{t("account.passwordIntro")}</Text>
        <TextField label={t("account.currentPassword")} password value={current} onChangeText={setCurrent} autoComplete="current-password" textContentType="password" />
        <TextField label={t("account.newPassword")} password value={next} onChangeText={setNext} autoComplete="new-password" textContentType="newPassword" error={touched ? errors.next : null} hint={t("account.minLength")} />
        <TextField label={t("account.confirmPassword")} password value={confirm} onChangeText={setConfirm} autoComplete="new-password" textContentType="newPassword" error={touched ? errors.confirm : null} />
        {change.error ? <InlineNotice message={errorMessage(change.error)} /> : null}
        <Button
          title={t("account.updatePassword")}
          size="lg"
          fullWidth
          disabled={!current}
          loading={change.isPending}
          onPress={() => {
            setTouched(true);
            if (!errors.next && !errors.confirm) change.mutate();
          }}
          style={{ marginTop: spacing.sm }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
