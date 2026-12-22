import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";

import { Group, Option } from "@/components/checkout/Parts";
import { QuantityStepper } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { PhotoPicker } from "@/components/ui/Photos";
import { EmptyState, ErrorState, InlineNotice, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { usePhotos } from "@/hooks/usePhotos";
import { useFormatDate } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { ReturnReason } from "@/lib/api/types";
import { useGuestOrders } from "@/lib/guestOrders";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

const REASONS: ReturnReason[] = ["damaged", "wrong_item", "not_as_described", "changed_mind", "other"];
const MAX_PHOTOS = 6;

/** Asks the store to take items back. Guests use the order's access token and can't add photos. */
export default function RequestReturnScreen() {
  const t = useT();
  const { colors } = useTheme();
  const formatDate = useFormatDate();
  const bottomPadding = useBottomPadding();
  const queryClient = useQueryClient();
  const { id, guest } = useLocalSearchParams<{ id: string; guest?: string }>();
  const { status } = useAuth();
  const isGuest = guest === "1" && status !== "signedIn";
  const token = useGuestOrders().find((ref) => ref.id === id)?.accessToken ?? "";

  const eligibility = useQuery({
    queryKey: queryKeys.returnEligibility(id),
    queryFn: () => (isGuest ? api.guestOrders.returnEligibility(id, token) : api.orders.returnEligibility(id)),
    enabled: !isGuest || Boolean(token),
    // What can go back must be right when the form opens.
    staleTime: 0,
  });
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<ReturnReason | null>(null);
  const [comment, setComment] = useState("");
  const photos = usePhotos(MAX_PHOTOS);

  const items = (eligibility.data?.items ?? [])
    .map((item) => ({ orderItemId: item.orderItemId, quantity: Math.min(quantities[item.orderItemId] ?? 0, item.returnableQuantity) }))
    .filter((item) => item.quantity > 0);

  const submit = useMutation({
    mutationFn: () => {
      const body = { items, reason: reason!, comment: comment.trim() || undefined };
      return isGuest ? api.guestOrders.requestReturn(id, token, body) : api.orders.requestReturn(id, { ...body, photos: photos.urls.length ? photos.urls : undefined });
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.returns });
      void queryClient.invalidateQueries({ queryKey: queryKeys.returnEligibility(id) });
      void queryClient.invalidateQueries({ queryKey: isGuest ? queryKeys.guestOrder(id) : queryKeys.order(id) });
      router.back();
      showAlert(t("returns.sentTitle"), t("returns.sentMessage", { number: created.number }));
    },
  });

  if (isGuest && !token) return <EmptyState icon="return-down-back-outline" title={t("returns.one")} message={t("guest.orderNotFound")} />;
  if (eligibility.data === undefined) return eligibility.error ? <ErrorState error={eligibility.error} onRetry={() => eligibility.refetch()} /> : <LoadingState />;
  if (!eligibility.data.canReturn && !submit.isSuccess) return <EmptyState icon="return-down-back-outline" title={t("returns.notPossible")} message={t("returns.notPossibleMessage")} />;

  return (
    <KeyboardAvoider>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        {eligibility.data.returnUntil ? <InlineNotice tone="accent" message={t("returns.until", { date: formatDate(eligibility.data.returnUntil) })} /> : null}

        <Group title={t("returns.chooseItems")}>
          {eligibility.data.items.map((item, index) => (
            <View key={item.orderItemId} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderTopWidth: index === 0 ? 0 : 0.5, borderTopColor: colors.border }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="callout" tone={item.returnableQuantity ? "default" : "subtle"}>
                  {item.name}
                </Text>
                <Text variant="footnote" tone="muted">
                  {item.returnableQuantity ? t("returns.canReturn", { count: item.returnableQuantity }) : t("returns.cannotReturn")}
                </Text>
              </View>
              {item.returnableQuantity ? (
                <QuantityStepper
                  min={0}
                  max={item.returnableQuantity}
                  changeOnType
                  disabled={submit.isPending}
                  value={Math.min(quantities[item.orderItemId] ?? 0, item.returnableQuantity)}
                  onChange={(value) => setQuantities((current) => ({ ...current, [item.orderItemId]: value }))}
                />
              ) : null}
            </View>
          ))}
        </Group>

        <Group title={t("returns.why")}>
          {REASONS.map((value, index) => (
            <Option key={value} first={index === 0} selected={reason === value} onPress={() => setReason(value)} title={t(`returns.reason_${value}`)} />
          ))}
        </Group>

        <TextField label={t("returns.comment")} value={comment} onChangeText={setComment} placeholder={t("returns.commentPlaceholder")} multiline maxLength={2000} style={{ minHeight: 90, textAlignVertical: "top" }} />
        {isGuest ? null : <PhotoPicker title={t("photos.title")} picker={photos} disabled={submit.isPending} />}

        {submit.error ? <InlineNotice message={errorMessage(submit.error)} /> : null}
        <Button title={t("returns.submit")} size="lg" fullWidth disabled={items.length === 0 || !reason || photos.busy} loading={submit.isPending} onPress={() => submit.mutate()} />
      </ScrollView>
    </KeyboardAvoider>
  );
}
