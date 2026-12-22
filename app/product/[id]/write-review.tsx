import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { PhotoPicker } from "@/components/ui/Photos";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { usePhotos } from "@/hooks/usePhotos";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import { useT, type TranslationKey } from "@/lib/i18n";

const MAX_PHOTOS = 5;
const LABELS: TranslationKey[] = ["reviews.rating1", "reviews.rating2", "reviews.rating3", "reviews.rating4", "reviews.rating5"];

export default function WriteReviewScreen() {
  const bottomPadding = useBottomPadding();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { colors } = useTheme();
  const t = useT();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const photos = usePhotos(MAX_PHOTOS);

  const submit = useMutation({
    mutationFn: () => api.reviews.create(id, { rating, title: title.trim() || undefined, comment: comment.trim(), images: photos.urls.length ? photos.urls : undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.myReviews });
      showAlert(t("reviews.thanksTitle"), t("reviews.thanksMessage"), [{ text: t("common.ok"), onPress: () => router.back() }]);
    },
  });

  const canSubmit = rating > 0 && comment.trim().length > 0 && !photos.busy && !submit.isPending;

  return (
    <KeyboardAvoider>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        {name ? (
          <Text variant="subhead" tone="muted">
            {t("reviews.reviewing")} <Text variant="subhead">{name}</Text>
          </Text>
        ) : null}

        <View style={{ alignItems: "center", gap: spacing.sm }}>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable key={star} accessibilityRole="button" accessibilityLabel={t.plural("reviews.stars", star)} hitSlop={4} onPress={() => setRating(star)}>
                <Ionicons name={rating >= star ? "star" : "star-outline"} size={38} color={rating >= star ? colors.star : colors.textSubtle} />
              </Pressable>
            ))}
          </View>
          <Text variant="callout" tone="muted">
            {rating ? t(LABELS[rating - 1]) : t("reviews.tapToRate")}
          </Text>
        </View>

        <TextField label={t("reviews.titleLabel")} value={title} onChangeText={setTitle} maxLength={150} placeholder={t("reviews.titlePlaceholder")} />
        <TextField
          label={t("reviews.commentLabel")}
          value={comment}
          onChangeText={setComment}
          maxLength={5000}
          multiline
          placeholder={t("reviews.commentPlaceholder")}
          style={{ minHeight: 120, textAlignVertical: "top" }}
        />

        <PhotoPicker title={t("photos.title")} picker={photos} disabled={submit.isPending} />

        {submit.error ? <InlineNotice message={errorMessage(submit.error)} /> : null}

        <Button title={t("reviews.submit")} size="lg" fullWidth disabled={!canSubmit} loading={submit.isPending} onPress={() => submit.mutate()} />
        <Text variant="footnote" tone="subtle" style={{ textAlign: "center" }}>
          {t("reviews.moderationNote")}
        </Text>
      </ScrollView>
    </KeyboardAvoider>
  );
}
