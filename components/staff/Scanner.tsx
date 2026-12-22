import Ionicons from "@expo/vector-icons/Ionicons";
import { CameraView, useCameraPermissions, type BarcodeType } from "expo-camera";
import * as Haptics from "expo-haptics";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { Platform, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { useT } from "@/lib/i18n";

/** Product codes, order labels, and the kinds carriers print on parcels. */
const BARCODE_TYPES: BarcodeType[] = ["qr", "ean13", "ean8", "upc_a", "upc_e", "code128", "code39", "code93", "itf14", "codabar", "pdf417", "aztec", "datamatrix"];

const buzz = (type: Haptics.NotificationFeedbackType) => {
  if (Platform.OS !== "web") void Haptics.notificationAsync(type);
};

/**
 * Camera scanner with a field to type the code instead (the only way on web).
 * `onCode` handles one code at a time; what it throws is shown under the camera.
 */
export function Scanner({
  onCode,
  hint,
  compact,
  repeatAfter = 3000,
  manual = true,
}: {
  onCode: (code: string) => Promise<void> | void;
  hint?: string;
  /** A lower camera picture, for screens that show a list below it. */
  compact?: boolean;
  /** How soon the same code counts again: short where every scan is one more unit. */
  repeatAfter?: number;
  manual?: boolean;
}) {
  const t = useT();
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [focused, setFocused] = useState(false);
  // The camera stays off until staff press Start scanning.
  const [scanning, setScanning] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set at once, unlike state: the camera can report again before the next render.
  const working = useRef(false);
  // The camera reports the same code many times a second; handle one at a time.
  const lastScan = useRef<{ value: string; at: number } | null>(null);

  // The camera only runs while the screen is showing, and leaving it stops the camera.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        setScanning(false);
      };
    }, []),
  );

  const handle = async (raw: string) => {
    const value = raw.trim();
    if (!value || working.current) return;
    working.current = true;
    setBusy(true);
    setError(null);
    try {
      await onCode(value);
      buzz(Haptics.NotificationFeedbackType.Success);
      setCode("");
    } catch (e) {
      buzz(Haptics.NotificationFeedbackType.Error);
      setError(errorMessage(e));
    } finally {
      working.current = false;
      setBusy(false);
    }
  };

  const onScanned = ({ data }: { data: string }) => {
    if (working.current) return;
    const now = Date.now();
    if (lastScan.current && lastScan.current.value === data && now - lastScan.current.at < repeatAfter) return;
    lastScan.current = { value: data, at: now };
    void handle(data);
  };

  const cameraAvailable = Platform.OS !== "web";
  const toggleScanning = () => {
    void Haptics.selectionAsync();
    lastScan.current = null;
    setScanning((on) => !on);
  };

  return (
    <View style={{ gap: spacing.lg }}>
      {/* On web a compact scanner is just the field. */}
      {cameraAvailable || !compact ? (
        <View style={{ aspectRatio: compact ? 1.8 : 1, borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden", backgroundColor: colors.surfaceMuted }}>
          {!cameraAvailable ? (
            <CameraPlaceholder icon="barcode-outline" message={t("staff.scanUnavailable")} />
          ) : !permission ? null : !permission.granted ? (
            <CameraPlaceholder icon="camera-outline" title={t("staff.cameraPermissionTitle")} message={t("staff.cameraPermissionMessage")}>
              {permission.canAskAgain ? <Button title={t("staff.allowCamera")} size="sm" onPress={() => void requestPermission()} /> : null}
            </CameraPlaceholder>
          ) : !scanning ? (
            <CameraPlaceholder icon="videocam-off-outline" title={t("staff.cameraOffTitle")} message={t("staff.cameraOffMessage")} />
          ) : focused ? (
            <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }} onBarcodeScanned={onScanned} />
          ) : null}
        </View>
      ) : null}

      {cameraAvailable && permission?.granted ? (
        <Button title={scanning ? t("staff.stopScan") : t("staff.startScan")} icon={scanning ? "stop-circle-outline" : "scan-outline"} variant={scanning ? "secondary" : "primary"} onPress={toggleScanning} />
      ) : null}

      {hint ? (
        <Text variant="subhead" tone="muted" style={{ textAlign: "center" }}>
          {hint}
        </Text>
      ) : null}

      {error ? <InlineNotice message={error} /> : null}

      {manual ? (
        <View style={{ gap: spacing.sm }}>
          <TextField
            label={t("staff.manualLabel")}
            icon="keypad-outline"
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            submitBehavior="submit"
            onSubmitEditing={() => void handle(code)}
          />
          <Button title={t("staff.find")} icon="search" loading={busy} disabled={!code.trim()} onPress={() => void handle(code)} />
        </View>
      ) : null}
    </View>
  );
}

function CameraPlaceholder({ icon, title, message, children }: { icon: "camera-outline" | "barcode-outline" | "videocam-off-outline"; title?: string; message: string; children?: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.lg }}>
      <Ionicons name={icon} size={36} color={colors.textMuted} />
      {title ? (
        <Text variant="headline" style={{ textAlign: "center" }}>
          {title}
        </Text>
      ) : null}
      <Text variant="subhead" tone="muted" style={{ textAlign: "center" }}>
        {message}
      </Text>
      {children}
    </View>
  );
}
