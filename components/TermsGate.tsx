import { useMutation } from "@tanstack/react-query";
import { useEffect } from "react";
import { BackHandler, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Markdown } from "@/components/ui/Markdown";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { screenPadding, spacing } from "@/constants/theme";
import { useTerms } from "@/hooks/useTerms";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api } from "@/lib/api/store";
import type { ContentPage, Customer } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

/**
 * Covers the shop when the terms have a newer version than the one the customer accepted
 * (or they never accepted any, e.g. a first Google sign-in). Drawn over the navigator instead
 * of as a modal, so it can't collide with the sign-in sheet that is just closing.
 */
export function TermsGate() {
  const { status, customer } = useAuth();
  const signedIn = status === "signedIn";
  const terms = useTerms(signedIn);
  if (!signedIn || !customer || !terms.data || (customer.termsVersion ?? 0) >= terms.data.version) return null;
  return <TermsPrompt customer={customer} terms={terms.data} />;
}

function TermsPrompt({ customer, terms }: { customer: Customer; terms: ContentPage }) {
  const t = useT();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { setCustomer, signOut } = useAuth();
  const accept = useMutation({
    mutationFn: () => api.auth.acceptTerms(terms.version),
    onSuccess: ({ termsVersion }) => setCustomer({ ...customer, termsVersion }),
  });
  const leave = useMutation({ mutationFn: signOut });

  // Android's back button would move the hidden screen underneath.
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => subscription.remove();
  }, []);

  return (
    <View accessibilityViewIsModal style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 10, backgroundColor: colors.background, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.xl, gap: spacing.lg }}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="display">{customer.termsVersion ? t("privacy.termsChanged") : t("privacy.termsWelcome")}</Text>
          <Text tone="muted">{t("privacy.termsPrompt")}</Text>
        </View>
        <Markdown>{terms.body}</Markdown>
      </ScrollView>
      <View style={{ padding: screenPadding, paddingBottom: insets.bottom + spacing.md, gap: spacing.sm, borderTopWidth: 0.5, borderTopColor: colors.border, backgroundColor: colors.surface }}>
        {accept.error ? <InlineNotice message={errorMessage(accept.error)} /> : null}
        <Button title={t("privacy.accept")} size="lg" fullWidth loading={accept.isPending} disabled={leave.isPending} onPress={() => accept.mutate()} />
        <Button title={t("common.signOut")} variant="ghost" size="sm" loading={leave.isPending} disabled={accept.isPending} onPress={() => leave.mutate()} />
      </View>
    </View>
  );
}
