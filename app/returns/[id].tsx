import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { ScrollView, View } from "react-native";

import { SignInPrompt } from "@/components/SignInPrompt";
import { Row, Section, StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { PhotoGrid } from "@/components/ui/Photos";
import { OrderDetailSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate, useMoney } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import { useGuestOrders } from "@/lib/guestOrders";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

/** One return. The API has no single-return call, so it is picked from the list; `guestOrder` marks a guest's return. */
export default function ReturnScreen() {
  const { t } = useI18n();
  const { colors } = useTheme();
  const formatDate = useFormatDate();
  const money = useMoney();
  const bottomPadding = useBottomPadding();
  const queryClient = useQueryClient();
  const { id, guestOrder } = useLocalSearchParams<{ id: string; guestOrder?: string }>();
  const signedIn = useAuth().status === "signedIn";
  const isGuest = Boolean(guestOrder) && !signedIn;
  const token = useGuestOrders().find((ref) => ref.id === guestOrder)?.accessToken;

  const returns = useQuery({
    queryKey: isGuest ? queryKeys.orderReturns(guestOrder!) : queryKeys.returns,
    queryFn: () => (isGuest ? api.guestOrders.returns(guestOrder!, token!) : api.returns.list()),
    enabled: isGuest ? Boolean(token) : signedIn,
    // Usually opened from a notification about a change.
    staleTime: 0,
  });
  const refreshControl = useRefreshControl(() => returns.refetch());
  const data = returns.data?.find((item) => item.id === id);

  const cancel = useMutation({
    mutationFn: () => api.returns.cancel(id),
    onSuccess: async (updated) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.returnEligibility(updated.orderId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.order(updated.orderId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.returns });
    },
    onError: (error) => showAlert(t("returns.cancelFailed"), errorMessage(error)),
  });
  const confirmCancel = () =>
    showAlert(t("returns.cancelTitle"), t("returns.cancelMessage"), [
      { text: t("returns.keep"), style: "cancel" },
      { text: t("returns.cancel"), style: "destructive", onPress: () => cancel.mutate() },
    ]);

  if (!isGuest && !signedIn) return <SignInPrompt icon="return-down-back-outline" title={t("returns.one")} message={t("returns.signInMessage")} />;
  if (!data) {
    if (returns.error) return <ErrorState error={returns.error} onRetry={() => returns.refetch()} />;
    return returns.isLoading ? <OrderDetailSkeleton /> : <EmptyState icon="return-down-back-outline" title={t("returns.one")} message={t("returns.notFound")} />;
  }

  return (
    <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }} refreshControl={refreshControl}>
      <Stack.Screen options={{ title: data.number }} />

      <View style={{ gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
          <Text variant="headline">{t("returns.forOrder", { number: data.orderNumber })}</Text>
          <StatusBadge status={`return_${data.status}`} />
        </View>
        <Text variant="footnote" tone="muted">
          {t("returns.requestedOn", { date: formatDate(data.createdAt, true) })}
        </Text>
        {data.refundedAmount > 0 ? (
          <Text variant="callout" tone="success">
            {t("returns.refunded")}: {money(data.refundedAmount)}
          </Text>
        ) : null}
      </View>

      {data.staffNote ? <InlineNotice tone={data.status === "rejected" ? "warning" : "accent"} message={`${t("returns.storeAnswer")}: ${data.staffNote}`} /> : null}

      <Section title={t("returns.items")}>
        {data.items.map((item, index) => (
          <Row key={item.orderItemId} first={index === 0} title={item.name} subtitle={item.sku} value={`× ${item.quantity}`} />
        ))}
      </Section>

      <View style={{ gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface }}>
        <View style={{ gap: 2 }}>
          <Text variant="footnote" tone="muted">
            {t("returns.reason")}
          </Text>
          <Text>{t(`returns.reason_${data.reason}` as TranslationKey, {})}</Text>
        </View>
        {data.comment ? (
          <View style={{ gap: 2 }}>
            <Text variant="footnote" tone="muted">
              {t("returns.yourComment")}
            </Text>
            <Text>{data.comment}</Text>
          </View>
        ) : null}
        <PhotoGrid urls={data.photos} />
      </View>

      <Button title={t("returns.viewOrder")} variant="outline" fullWidth onPress={() => router.push({ pathname: "/orders/[id]", params: { id: data.orderId, ...(isGuest ? { guest: "1" } : {}) } })} />
      {/* Guests can't cancel: the server has no call for it. */}
      {data.canCancel && !isGuest ? <Button title={t("returns.cancel")} variant="danger" fullWidth loading={cancel.isPending} onPress={confirmCancel} /> : null}
    </ScrollView>
  );
}
