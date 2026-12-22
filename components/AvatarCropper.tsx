import { Image } from "expo-image";
import { useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureDetector, GestureHandlerRootView, usePanGesture, usePinchGesture, useSimultaneousGestures } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { captureRef } from "react-native-view-shot";

import { Text } from "@/components/ui/Text";
import { spacing } from "@/constants/theme";
import { useT } from "@/lib/i18n";

export type CroppedImage = { uri: string; mimeType: string; fileName: string; file?: File };

type Source = { uri: string; width: number; height: number };

const OUTPUT_SIZE = 800;
const MAX_SCALE = 5;
const GLASS_TINT = "rgba(255,255,255,0.18)";
const GLASS_BLUR = 40;

/**
 * Square avatar cropper. Pinch to zoom (in, or out past the photo's edges) and
 * drag to move. Where the photo no longer covers the square, a frosted-glass
 * fill made from the same photo shows instead, and is kept in the result.
 */
export function AvatarCropper({ source, onCancel, onDone }: { source: Source | null; onCancel: () => void; onDone: (image: CroppedImage) => void }) {
  return (
    <Modal visible={!!source} animationType="slide" presentationStyle="fullScreen" onRequestClose={onCancel} statusBarTranslucent>
      {source ? <CropperBody source={source} onCancel={onCancel} onDone={onDone} /> : null}
    </Modal>
  );
}

function clamp(value: number, min: number, max: number) {
  "worklet";
  return Math.min(Math.max(value, min), max);
}

/** How far the image may move from center along one axis at a given scale. */
function limit(base: number, scale: number, crop: number) {
  "worklet";
  return Math.abs(base * scale - crop) / 2;
}

function CropperBody({ source, onCancel, onDone }: { source: Source; onCancel: () => void; onDone: (image: CroppedImage) => void }) {
  const insets = useSafeAreaInsets();
  const t = useT();
  const { width: screenW } = useWindowDimensions();
  const cropRef = useRef<ComponentRef<typeof View>>(null);
  const [saving, setSaving] = useState(false);

  const crop = Math.min(screenW - spacing.xl * 2, 380);
  const imgW = source.width || 1;
  const imgH = source.height || 1;
  // At scale 1 the photo just covers the square ("cover").
  const coverScale = crop / Math.min(imgW, imgH);
  const baseW = imgW * coverScale;
  const baseH = imgH * coverScale;
  // Allow zooming out until the whole photo fits with room to spare.
  const minScale = (Math.min(imgW, imgH) / Math.max(imgW, imgH)) * 0.6;

  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const startScale = useSharedValue(1);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  const pan = usePanGesture({
    onBegin: () => {
      "worklet";
      startX.value = tx.value;
      startY.value = ty.value;
    },
    onUpdate: (event) => {
      "worklet";
      const lx = limit(baseW, scale.value, crop);
      const ly = limit(baseH, scale.value, crop);
      tx.value = clamp(startX.value + event.translationX, -lx, lx);
      ty.value = clamp(startY.value + event.translationY, -ly, ly);
    },
  });

  const pinch = usePinchGesture({
    onBegin: () => {
      "worklet";
      startScale.value = scale.value;
    },
    onUpdate: (event) => {
      "worklet";
      scale.value = clamp(startScale.value * event.scale, minScale, MAX_SCALE);
      const lx = limit(baseW, scale.value, crop);
      const ly = limit(baseH, scale.value, crop);
      tx.value = clamp(tx.value, -lx, lx);
      ty.value = clamp(ty.value, -ly, ly);
    },
  });

  const gesture = useSimultaneousGestures(pan, pinch);

  const reset = () => {
    scale.value = withSpring(1);
    tx.value = withSpring(0);
    ty.value = withSpring(0);
  };

  const save = async () => {
    setSaving(true);
    try {
      const image =
        Platform.OS === "web"
          ? await renderOnCanvas(source.uri, { crop, baseW, baseH, scale: scale.value, tx: tx.value, ty: ty.value })
          : {
              uri: await captureRef(cropRef, { format: "jpg", quality: 0.9, width: OUTPUT_SIZE, height: OUTPUT_SIZE, result: "tmpfile" }),
              mimeType: "image/jpeg",
              fileName: "avatar.jpg",
            };
      onDone(image);
    } finally {
      setSaving(false);
    }
  };

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#000" }}>
      <GestureDetector gesture={gesture}>
        <View style={StyleSheet.absoluteFill}>
          {/* The whole photo, dimmed outside the crop square. */}
          <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
            <MovingImage uri={source.uri} width={baseW} height={baseH} scale={scale} tx={tx} ty={ty} />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.65)" }]} />
          </View>

          {/* The crop square: this is exactly what gets saved. */}
          <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
            <View ref={cropRef} collapsable={false} style={{ width: crop, height: crop, overflow: "hidden", backgroundColor: "#000" }}>
              <Image source={{ uri: source.uri }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={GLASS_BLUR} />
              <View style={[StyleSheet.absoluteFill, { backgroundColor: GLASS_TINT }]} />
              <View style={[StyleSheet.absoluteFill, styles.center]}>
                <MovingImage uri={source.uri} width={baseW} height={baseH} scale={scale} tx={tx} ty={ty} />
              </View>
            </View>
            {/* Round guide showing how the avatar will look. */}
            <View
              style={{
                position: "absolute",
                width: crop,
                height: crop,
                borderRadius: crop / 2,
                borderWidth: 2,
                borderColor: "rgba(255,255,255,0.9)",
              }}
            />
          </View>
        </View>
      </GestureDetector>

      <View style={{ position: "absolute", top: insets.top + spacing.lg, left: 0, right: 0, alignItems: "center" }} pointerEvents="none">
        <Text variant="headline" style={{ color: "#fff" }}>
          {t("ui.cropTitle")}
        </Text>
        <Text variant="footnote" style={{ color: "rgba(255,255,255,0.7)", marginTop: spacing.xs }}>
          {t("ui.cropHint")}
        </Text>
      </View>

      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          paddingHorizontal: spacing.xl,
          paddingBottom: insets.bottom + spacing.lg,
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <BarButton label={t("common.cancel")} onPress={onCancel} disabled={saving} />
        <BarButton label={t("common.reset")} onPress={reset} disabled={saving} />
        {saving ? <ActivityIndicator color="#fff" style={{ width: 64 }} /> : <BarButton label={t("ui.cropChoose")} bold onPress={save} />}
      </View>
    </GestureHandlerRootView>
  );
}

function MovingImage({ uri, width, height, scale, tx, ty }: { uri: string; width: number; height: number; scale: SharedValue<number>; tx: SharedValue<number>; ty: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));
  return (
    <Animated.View style={[{ width, height }, style]}>
      <Image source={{ uri }} style={{ width, height }} contentFit="fill" />
    </Animated.View>
  );
}

function BarButton({ label, onPress, bold, disabled }: { label: string; onPress: () => void; bold?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} hitSlop={12} style={({ pressed }) => ({ opacity: disabled ? 0.4 : pressed ? 0.6 : 1, minWidth: 64 })}>
      <Text variant="headline" style={{ color: "#fff", fontWeight: bold ? "700" : "400", textAlign: "center" }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Web has no view snapshot, so draw the same composition on a canvas. */
async function renderOnCanvas(
  uri: string,
  t: { crop: number; baseW: number; baseH: number; scale: number; tx: number; ty: number },
): Promise<CroppedImage> {
  const img = new window.Image();
  img.crossOrigin = "anonymous";
  img.src = uri;
  await img.decode();

  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const ctx = canvas.getContext("2d")!;
  const k = OUTPUT_SIZE / t.crop;

  // Frosted-glass fill: the photo blurred to cover the square, with a light tint.
  const cover = Math.max(OUTPUT_SIZE / img.width, OUTPUT_SIZE / img.height);
  const cw = img.width * cover;
  const ch = img.height * cover;
  ctx.filter = `blur(${GLASS_BLUR * k * 0.5}px)`;
  ctx.drawImage(img, (OUTPUT_SIZE - cw) / 2, (OUTPUT_SIZE - ch) / 2, cw, ch);
  ctx.filter = "none";
  ctx.fillStyle = GLASS_TINT;
  ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

  // The photo at the chosen position and zoom.
  const w = t.baseW * t.scale * k;
  const h = t.baseH * t.scale * k;
  const x = OUTPUT_SIZE / 2 + t.tx * k - w / 2;
  const y = OUTPUT_SIZE / 2 + t.ty * k - h / 2;
  ctx.drawImage(img, x, y, w, h);

  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't create image"))), "image/jpeg", 0.9));
  const file = new File([blob], "avatar.jpg", { type: "image/jpeg" });
  return { uri: URL.createObjectURL(blob), mimeType: "image/jpeg", fileName: "avatar.jpg", file };
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
});
