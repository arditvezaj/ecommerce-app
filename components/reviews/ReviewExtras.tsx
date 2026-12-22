import { View } from "react-native";

import { PhotoGrid } from "@/components/ui/Photos";
import { Text } from "@/components/ui/Text";
import { spacing } from "@/constants/theme";
import { useFormatDate } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import type { Review } from "@/lib/api/types";
import { useT } from "@/lib/i18n";

/** A review's photos and the store's answer. */
export function ReviewExtras({ review }: { review: Review }) {
  const t = useT();
  const { colors } = useTheme();
  const formatDate = useFormatDate();
  return (
    <>
      <PhotoGrid urls={review.images ?? []} size={64} />
      {review.reply ? (
        <View style={{ gap: 2, marginTop: spacing.xs, paddingLeft: spacing.md, borderLeftWidth: 2, borderLeftColor: colors.accent }}>
          <Text variant="caption" tone="accent" style={{ fontWeight: "700" }}>
            {t("reviews.storeReply")}
            {review.reply.repliedAt ? ` · ${formatDate(review.reply.repliedAt)}` : ""}
          </Text>
          <Text variant="subhead" tone="muted">
            {review.reply.body}
          </Text>
        </View>
      ) : null}
    </>
  );
}
