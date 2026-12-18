import Ionicons from "@expo/vector-icons/Ionicons";
import { Image, type ImageStyle } from "expo-image";
import { useState } from "react";
import { View, type StyleProp } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { resolveImageUrl } from "@/lib/config";

/** Product/avatar image with a neutral placeholder when missing or broken. */
export function RemoteImage({
  uri,
  style,
  alt,
  iconSize = 28,
  contentFit = "cover",
  cachePolicy,
}: {
  uri: string | null | undefined;
  style?: StyleProp<ImageStyle>;
  alt?: string;
  iconSize?: number;
  contentFit?: "cover" | "contain";
  /** Pass "memory" for images replaced in place at the same URL, so a stale disk copy is never shown. */
  cachePolicy?: "none" | "disk" | "memory" | "memory-disk";
}) {
  const { colors } = useTheme();
  const source = resolveImageUrl(uri);
  // Track which source failed so a new uri gets a fresh attempt.
  const [failedSource, setFailedSource] = useState<string | null>(null);

  if (!source || failedSource === source) {
    return (
      <View
        accessibilityLabel={alt}
        style={[{ backgroundColor: colors.surfaceMuted, alignItems: "center", justifyContent: "center" }, style as object]}
      >
        <Ionicons name="image-outline" size={iconSize} color={colors.textSubtle} />
      </View>
    );
  }
  return (
    <Image
      source={{ uri: source }}
      style={[{ backgroundColor: colors.surfaceMuted }, style]}
      contentFit={contentFit}
      cachePolicy={cachePolicy}
      transition={200}
      accessibilityLabel={alt}
      onError={() => setFailedSource(source)}
    />
  );
}
