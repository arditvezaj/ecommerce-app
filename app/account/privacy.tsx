import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActivityIndicator, ScrollView, Switch } from "react-native";

import { Row, Section } from "@/components/ui/Bits";
import { SignInPrompt } from "@/components/SignInPrompt";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import { shareFile } from "@/lib/files";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

/** Offers on or off, the customer's own data, the store's legal pages, and deleting the account. */
export default function PrivacyScreen() {
  const t = useT();
  const { colors } = useTheme();
  const bottomPadding = useBottomPadding();
  const { status, customer, setCustomer } = useAuth();
  const pages = useQuery({ queryKey: queryKeys.pages, queryFn: api.help.pages });

  const offers = useMutation({
    mutationFn: (marketingOptIn: boolean) => api.auth.updateMe({ marketingOptIn }),
    onSuccess: setCustomer,
    onError: (error) => showAlert(t("privacy.offers"), errorMessage(error)),
  });
  const download = useMutation({
    mutationFn: async () => {
      const data = await api.auth.exportData();
      await shareFile({ name: "ag-market-data.json", mimeType: "application/json", data: JSON.stringify(data, null, 2) });
    },
    onError: (error) => showAlert(t("privacy.downloadFailed"), errorMessage(error)),
  });

  if (status !== "signedIn") return <SignInPrompt icon="lock-closed-outline" title={t("privacy.title")} message={t("nav.welcomeMessage")} />;

  return (
    <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }}>
      <Section footer={t("privacy.offersHint")}>
        <Row
          first
          icon="megaphone-outline"
          title={t("privacy.offers")}
          trailing={
            <Switch
              accessibilityLabel={t("privacy.offers")}
              // Follows the finger while saving, and goes back if saving fails.
              value={offers.isPending ? offers.variables : Boolean(customer?.marketingOptIn)}
              onValueChange={(value) => offers.mutate(value)}
              disabled={offers.isPending || !customer}
              trackColor={{ true: colors.accent }}
            />
          }
        />
      </Section>
      <Section footer={t("privacy.downloadHint")}>
        <Row
          first
          icon="download-outline"
          title={t("privacy.download")}
          onPress={download.isPending ? undefined : () => download.mutate()}
          trailing={download.isPending ? <ActivityIndicator size="small" color={colors.textSubtle} /> : undefined}
        />
      </Section>
      {pages.data?.length ? (
        <Section>
          {pages.data.map((page, index) => (
            <Row key={page.slug} first={index === 0} icon="document-text-outline" title={page.title} onPress={() => router.push({ pathname: "/pages/[slug]", params: { slug: page.slug } })} />
          ))}
        </Section>
      ) : null}
      <Section>
        <Row first icon="trash-outline" title={t("nav.deleteAccount")} destructive onPress={() => router.push("/account/delete")} />
      </Section>
    </ScrollView>
  );
}
