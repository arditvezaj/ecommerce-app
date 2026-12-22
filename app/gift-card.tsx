import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useFormatDate, useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api } from "@/lib/api/store";
import { useT } from "@/lib/i18n";

const MIN_LENGTH = 8;

/** What is left on a gift card. Works without an account. */
export default function GiftCardScreen() {
  const t = useT();
  const { colors } = useTheme();
  const money = useMoney();
  const formatDate = useFormatDate();
  const bottomPadding = useBottomPadding();
  const [code, setCode] = useState("");
  const check = useMutation({ mutationFn: () => api.cart.giftCardBalance(code.trim().toUpperCase()) });
  const ready = code.trim().length >= MIN_LENGTH;

  return (
    <KeyboardAvoider>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.lg, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <Text tone="muted">{t("loyalty.giftCardIntro")}</Text>
        <TextField
          label={t("checkout.giftCard")}
          icon="card-outline"
          placeholder={t("checkout.enterGiftCard")}
          value={code}
          onChangeText={(text) => (setCode(text), check.reset())}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          maxLength={64}
          onSubmitEditing={() => ready && !check.isPending && check.mutate()}
        />
        <Button title={t("loyalty.checkBalance")} size="lg" fullWidth disabled={!ready} loading={check.isPending} onPress={() => check.mutate()} />
        {check.error ? <InlineNotice message={errorMessage(check.error)} /> : null}
        {check.data ? (
          <View style={{ alignItems: "center", gap: spacing.xs, padding: spacing.xl, borderRadius: radius.xl, borderCurve: "continuous", backgroundColor: colors.accentSoft }}>
            <Text variant="footnote" tone="muted">
              {t("ui.giftCardEnding", { last4: check.data.last4 })}
            </Text>
            <Text variant="display">{money(check.data.balance)}</Text>
            <Text variant="footnote" tone="muted">
              {check.data.expiresAt ? t("loyalty.expires", { date: formatDate(check.data.expiresAt) }) : t("loyalty.neverExpires")}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoider>
  );
}
