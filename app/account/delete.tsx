import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { SocialButtons, useSocialProviders } from "@/components/SocialButtons";
import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api } from "@/lib/api/store";
import type { SocialToken } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

export default function DeleteAccountScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { customer, forgetSession } = useAuth();
  // Google and Apple accounts have no password: a fresh token from the provider proves who it is.
  const byPassword = customer?.hasPassword !== false;
  const providers = useSocialProviders();
  const [password, setPassword] = useState("");

  const remove = useMutation({
    mutationFn: (proof: { password: string } | SocialToken) => api.auth.deleteAccount(proof),
    onSuccess: async () => {
      await forgetSession();
      router.dismissAll();
      showAlert(t("account.accountDeleted"), t("account.accountDeletedMessage"));
    },
  });

  const confirm = (proof: { password: string } | SocialToken) =>
    showAlert(t("account.deleteConfirmTitle"), t("account.deleteConfirmMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.delete"), style: "destructive", onPress: () => remove.mutate(proof) },
    ]);

  return (
    <KeyboardAvoider>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.lg, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <View style={{ gap: spacing.sm }}>
          <Text variant="title">{t("account.deleteTitle")}</Text>
          <Text tone="muted">{t("account.deleteRemoves")}</Text>
          <Text tone="muted">{t("account.deleteList")}</Text>
          <Text tone="muted">{t("account.ordersKept")}</Text>
        </View>
        {byPassword ? (
          <TextField label={t("account.deletePasswordLabel")} password value={password} onChangeText={setPassword} autoComplete="current-password" textContentType="password" />
        ) : (
          <InlineNotice tone="warning" message={providers.length ? t("privacy.deleteWithProvider") : t("privacy.deleteNoProvider")} />
        )}
        {remove.error ? <InlineNotice message={errorMessage(remove.error)} /> : null}
        {byPassword ? (
          <Button title={t("account.deleteMyAccount")} variant="danger" size="lg" fullWidth disabled={!password} loading={remove.isPending} onPress={() => confirm({ password })} />
        ) : (
          <SocialButtons disabled={remove.isPending} onResult={async ({ provider, idToken, nonce }) => confirm({ provider, idToken, nonce })} />
        )}
      </ScrollView>
    </KeyboardAvoider>
  );
}
