import Ionicons from "@expo/vector-icons/Ionicons";
import { CameraView, useCameraPermissions, type BarcodeType } from "expo-camera";
import * as Haptics from "expo-haptics";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Platform, ScrollView, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { staffApi } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";

const BARCODE_TYPES: BarcodeType[] = ["qr", "ean13", "ean8", "upc_a", "upc_e", "code128", "code39", "code93", "itf14", "datamatrix"];

/** Product barcodes hold the SKU; order labels hold the order number. */
export default function StaffScanScreen() {
  const t = useT();
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [focused, setFocused] = useState(false);
  // The camera stays off until staff press Start scanning.
  const [scanning, setScanning] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The camera reports the same code many times a second; handle one at a time.
  const lastScan = useRef<{ value: string; at: number } | null>(null);

  // The camera only runs while this tab is on screen, and leaving the tab stops it.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
        setScanning(false);
      };
    }, []),
  );

  const lookup = async (raw: string) => {
    const value = raw.trim();
    if (!value || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await staffApi.lookup(value);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCode("");
      if (result.kind === "order") router.push({ pathname: "/staff/order/[id]", params: { id: result.order.id } });
      else router.push({ pathname: "/staff/product/[id]", params: { id: result.product.id } });
    } catch (e) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const onScanned = ({ data }: { data: string }) => {
    const now = Date.now();
    if (lastScan.current && lastScan.current.value === data && now - lastScan.current.at < 3000) return;
    lastScan.current = { value: data, at: now };
    void lookup(data);
  };

  const cameraAvailable = Platform.OS !== "web";
  const cameraReady = cameraAvailable && !!permission?.granted;

  const toggleScanning = () => {
    void Haptics.selectionAsync();
    lastScan.current = null;
    setScanning((on) => !on);
  };

  return (
    <KeyboardAvoider>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.lg }} {...keyboardScrollProps}>
        <View style={{ aspectRatio: 1, borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden", backgroundColor: colors.surfaceMuted }}>
          {!cameraAvailable ? (
            <CameraPlaceholder icon="barcode-outline" message={t("staff.scanUnavailable")} />
          ) : !permission ? null : !permission.granted ? (
            <CameraPlaceholder icon="camera-outline" title={t("staff.cameraPermissionTitle")} message={t("staff.cameraPermissionMessage")}>
              {permission.canAskAgain ? <Button title={t("staff.allowCamera")} size="sm" onPress={() => void requestPermission()} /> : null}
            </CameraPlaceholder>
          ) : !scanning ? (
            <CameraPlaceholder icon="videocam-off-outline" title={t("staff.cameraOffTitle")} message={t("staff.cameraOffMessage")} />
          ) : focused ? (
            <CameraView
              style={{ flex: 1 }}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }}
              onBarcodeScanned={busy ? undefined : onScanned}
            />
          ) : null}
        </View>

        {cameraReady ? (
          <Button
            title={scanning ? t("staff.stopScan") : t("staff.startScan")}
            icon={scanning ? "stop-circle-outline" : "scan-outline"}
            variant={scanning ? "secondary" : "primary"}
            onPress={toggleScanning}
          />
        ) : null}

        <Text variant="subhead" tone="muted" style={{ textAlign: "center" }}>
          {t("staff.scanHint")}
        </Text>

        {error ? <InlineNotice message={error} /> : null}

        <View style={{ gap: spacing.sm }}>
          <TextField
            label={t("staff.manualLabel")}
            icon="keypad-outline"
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => void lookup(code)}
          />
          <Button title={t("staff.find")} icon="search" loading={busy} disabled={!code.trim()} onPress={() => void lookup(code)} />
        </View>
      </ScrollView>
    </KeyboardAvoider>
  );
}

function CameraPlaceholder({
  icon,
  title,
  message,
  children,
}: {
  icon: "camera-outline" | "barcode-outline" | "videocam-off-outline";
  title?: string;
  message: string;
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl }}>
      <Ionicons name={icon} size={40} color={colors.textMuted} />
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
