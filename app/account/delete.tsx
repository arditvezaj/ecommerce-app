import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";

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

export default function DeleteAccountScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { forgetSession } = useAuth();
  const [password, setPassword] = useState("");

  const remove = useMutation({
    mutationFn: () => api.auth.deleteAccount(password),
    onSuccess: async () => {
      await forgetSession();
      router.dismissAll();
      Alert.alert(t("account.accountDeleted"), t("account.accountDeletedMessage"));
    },
  });

  const confirm = () =>
    Alert.alert(t("account.deleteConfirmTitle"), t("account.deleteConfirmMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.delete"), style: "destructive", onPress: () => remove.mutate() },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.lg, paddingBottom: bottomPadding }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: spacing.sm }}>
          <Text variant="title">{t("account.deleteTitle")}</Text>
          <Text tone="muted">{t("account.deleteRemoves")}</Text>
          <Text tone="muted">{t("account.deleteList")}</Text>
          <Text tone="muted">{t("account.ordersKept")}</Text>
        </View>
        <TextField label={t("account.deletePasswordLabel")} password value={password} onChangeText={setPassword} autoComplete="current-password" textContentType="password" />
        {remove.error ? <InlineNotice message={errorMessage(remove.error)} /> : null}
        <Button title={t("account.deleteMyAccount")} variant="danger" size="lg" fullWidth disabled={!password} loading={remove.isPending} onPress={confirm} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
