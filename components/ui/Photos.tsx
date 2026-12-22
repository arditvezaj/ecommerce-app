import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { radius, spacing } from "@/constants/theme";
import type { usePhotos } from "@/hooks/usePhotos";
import { useTheme } from "@/hooks/useTheme";
import { resolveImageUrl } from "@/lib/config";
import { useT } from "@/lib/i18n";
import { IconButton } from "./Button";
import { RemoteImage } from "./RemoteImage";
import { Text } from "./Text";

const SIZE = 72;

/** Thumbnails of the photos in a form, with buttons to add and remove them. */
export function PhotoPicker({ picker, title, disabled }: { picker: ReturnType<typeof usePhotos>; title?: string; disabled?: boolean }) {
  const { colors } = useTheme();
  const t = useT();
  const { photos, max } = picker;
  return (
    <View style={{ gap: spacing.sm }}>
      {title ? (
        <Text variant="footnote" tone="muted" style={{ fontWeight: "600" }}>
          {title}
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        {photos.map((photo) => (
          <View key={photo.uri} style={{ width: SIZE, height: SIZE }}>
            <Pressable
              accessibilityRole={photo.status === "failed" ? "button" : undefined}
              accessibilityLabel={photo.status === "failed" ? t("photos.retry") : undefined}
              disabled={photo.status !== "failed"}
              onPress={() => picker.retry(photo)}
            >
              <Image source={{ uri: photo.uri }} style={{ width: SIZE, height: SIZE, borderRadius: radius.md, opacity: photo.status === "done" ? 1 : 0.4 }} contentFit="cover" />
              {photo.status === "done" ? null : (
                <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" }}>
                  {photo.status === "failed" ? <Ionicons name="refresh-circle" size={30} color={colors.danger} /> : <ActivityIndicator color={colors.text} />}
                </View>
              )}
            </Pressable>
            {disabled ? null : (
              <Pressable accessibilityRole="button" accessibilityLabel={t("photos.remove")} hitSlop={8} onPress={() => picker.remove(photo)} style={{ position: "absolute", top: -6, right: -6, borderRadius: radius.full, backgroundColor: colors.background }}>
                <Ionicons name="close-circle" size={22} color={colors.text} />
              </Pressable>
            )}
          </View>
        ))}
        {photos.length < max ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("photos.add")}
            disabled={disabled || picker.picking}
            onPress={() => void picker.add()}
            style={({ pressed }) => ({ width: SIZE, height: SIZE, borderRadius: radius.md, borderWidth: 1, borderStyle: "dashed", borderColor: colors.border, alignItems: "center", justifyContent: "center", opacity: disabled || pressed ? 0.6 : 1 })}
          >
            {picker.picking ? <ActivityIndicator color={colors.textSubtle} /> : <Ionicons name="camera-outline" size={24} color={colors.textMuted} />}
          </Pressable>
        ) : null}
      </View>
      {photos.some((photo) => photo.status === "failed") ? (
        <Text variant="footnote" tone="danger">
          {t("photos.retry")}
        </Text>
      ) : (
        <Text variant="footnote" tone="subtle">
          {t("photos.hint", { count: max })}
        </Text>
      )}
    </View>
  );
}

/** Photos someone attached; tapping one shows it full screen. */
export function PhotoGrid({ urls, size = SIZE }: { urls: string[]; size?: number }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<string | null>(null);
  if (urls.length === 0) return null;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
      {urls.map((url, index) => (
        <Pressable key={url} accessibilityRole="imagebutton" accessibilityLabel={t("photos.open", { number: index + 1 })} onPress={() => setOpen(url)}>
          <RemoteImage uri={url} style={{ width: size, height: size, borderRadius: radius.md }} iconSize={20} />
        </Pressable>
      ))}
      <Modal visible={open !== null} transparent animationType="fade" onRequestClose={() => setOpen(null)} statusBarTranslucent>
        <Pressable accessibilityLabel={t("common.close")} onPress={() => setOpen(null)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.94)" }}>
          <Image source={{ uri: resolveImageUrl(open) ?? undefined }} style={{ flex: 1 }} contentFit="contain" />
          <IconButton icon="close" label={t("common.close")} color="#FFFFFF" size={26} onPress={() => setOpen(null)} style={{ position: "absolute", top: insets.top + spacing.sm, right: spacing.md }} />
        </Pressable>
      </Modal>
    </View>
  );
}
