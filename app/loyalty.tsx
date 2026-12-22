import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ScrollView, Share, View } from "react-native";

import { SignInPrompt } from "@/components/SignInPrompt";
import { Row, Section } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { OrderDetailSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate, useMoney, useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { api, queryKeys } from "@/lib/api/store";
import { useT, type TranslationKey } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

const TYPES: Record<string, TranslationKey> = {
  earn: "loyalty.type_earn",
  redeem: "loyalty.type_redeem",
  return: "loyalty.type_return",
  reverse: "loyalty.type_reverse",
  referral: "loyalty.type_referral",
  adjust: "loyalty.type_adjust",
};

/** Points, what they are worth, the code to invite friends, and where the points came from. */
export default function LoyaltyScreen() {
  const t = useT();
  const { colors } = useTheme();
  const money = useMoney();
  const formatDate = useFormatDate();
  const bottomPadding = useBottomPadding();
  const config = useStoreConfig();
  const signedIn = useAuth().status === "signedIn";
  const loyalty = useQuery({ queryKey: queryKeys.loyalty, queryFn: api.loyalty, enabled: signedIn, staleTime: 0 });
  const refreshControl = useRefreshControl(() => loyalty.refetch());

  if (!signedIn) return <SignInPrompt icon="gift-outline" title={t("loyalty.title")} message={t("loyalty.signInMessage")} />;
  if (loyalty.data === undefined) return loyalty.error ? <ErrorState error={loyalty.error} onRetry={() => loyalty.refetch()} /> : <OrderDetailSkeleton />;
  const data = loyalty.data;
  if (!data.enabled) return <EmptyState icon="gift-outline" title={t("loyalty.offTitle")} message={t("loyalty.offMessage")} />;

  const share = async () => {
    const message = t("loyalty.shareText", { store: config.data?.storeName ?? "", code: data.referralCode ?? "", points: data.referralPoints });
    try {
      await Share.share({ message });
    } catch (error) {
      // Closing the browser's share sheet also ends here; browsers without one get the text to copy.
      if (!(error instanceof Error && error.name === "AbortError")) showAlert(t("loyalty.inviteTitle"), message);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }} refreshControl={refreshControl}>
      <View style={{ alignItems: "center", gap: spacing.xs, padding: spacing.xl, borderRadius: radius.xl, borderCurve: "continuous", backgroundColor: colors.accentSoft }}>
        <Text variant="display">{t.plural("loyalty.balance", data.points)}</Text>
        <Text variant="callout" tone="accent">
          {t("loyalty.worth", { amount: money(data.value) })}
        </Text>
        {data.pointsPerUnit > 0 ? (
          <Text variant="footnote" tone="muted" style={{ textAlign: "center" }}>
            {t.plural("loyalty.howTo", data.pointsPerUnit, { amount: money(1) })}
          </Text>
        ) : null}
      </View>

      {data.referralCode && data.referralPoints > 0 ? (
        <View style={{ gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface }}>
          <Text variant="headline">{t("loyalty.inviteTitle")}</Text>
          <Text variant="subhead" tone="muted">
            {t("loyalty.inviteMessage", { points: data.referralPoints })}
          </Text>
          <Text selectable variant="title" style={{ letterSpacing: 2 }}>
            {data.referralCode}
          </Text>
          {data.referrals > 0 ? (
            <Text variant="footnote" tone="success">
              {t.plural("loyalty.invited", data.referrals)}
            </Text>
          ) : null}
          <Button title={t("loyalty.share")} icon="share-outline" variant="outline" onPress={() => void share()} style={{ marginTop: spacing.xs }} />
        </View>
      ) : null}

      {data.history.length > 0 ? (
        <Section title={t("loyalty.history")}>
          {data.history.map((entry, index) => {
            const key = TYPES[entry.type];
            const { orderId } = entry;
            return (
              <Row
                key={entry.id}
                first={index === 0}
                title={key ? t(key, {}) : entry.type}
                subtitle={[formatDate(entry.createdAt), entry.note].filter(Boolean).join(" · ")}
                value={entry.points > 0 ? `+${entry.points}` : `−${Math.abs(entry.points)}`}
                // A referral's order belongs to the friend, so only the customer's own orders open.
                onPress={orderId && entry.type !== "referral" ? () => router.push({ pathname: "/orders/[id]", params: { id: orderId } }) : undefined}
              />
            );
          })}
        </Section>
      ) : (
        <Text variant="subhead" tone="muted" style={{ textAlign: "center" }}>
          {t("loyalty.noHistory")}
        </Text>
      )}
    </ScrollView>
  );
}
