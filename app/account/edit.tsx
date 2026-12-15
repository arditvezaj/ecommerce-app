import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";

import { AvatarCropper, type CroppedImage } from "@/components/AvatarCropper";
import { Button } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api } from "@/lib/api/store";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

export default function EditProfileScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { colors } = useTheme();
  const { customer, setCustomer } = useAuth();
  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");

  const save = useMutation({
    mutationFn: () => api.auth.updateMe({ name: name.trim(), phone: phone.trim() }),
    onSuccess: (updated) => {
      setCustomer(updated);
      router.back();
    },
  });

  // Local URI of the just-picked photo, shown immediately while the upload runs.
  const [preview, setPreview] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  // Photo picked from the library, waiting in the cropper.
  const [cropSource, setCropSource] = useState<{ uri: string; width: number; height: number } | null>(null);

  const upload = useMutation({
    mutationFn: async (image: CroppedImage) => {
      const form = new FormData();
      if (Platform.OS === "web" && image.file) {
        form.append("file", image.file);
      } else {
        // React Native's multipart file part.
        form.append("file", { uri: image.uri, name: image.fileName, type: image.mimeType } as unknown as Blob);
      }
      return api.auth.uploadAvatar(form);
    },
    onSuccess: setCustomer,
    onError: (error) => {
      setPreview(null);
      Alert.alert(t("account.photoUpdateFailed"), errorMessage(error));
    },
  });

  const pickAvatar = async () => {
    if (picking || upload.isPending) return;
    setPicking(true);
    try {
      // Cropping happens in our own cropper, which (unlike the system one) can zoom out.
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
      const asset = !result.canceled ? result.assets[0] : undefined;
      if (asset) setCropSource({ uri: asset.uri, width: asset.width, height: asset.height });
    } finally {
      setPicking(false);
    }
  };

  const onCropped = (image: CroppedImage) => {
    setCropSource(null);
    setPreview(image.uri);
    upload.mutate(image);
  };

  const changed = name.trim() !== customer?.name || phone.trim() !== (customer?.phone ?? "");

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }} keyboardShouldPersistTaps="handled">
        <Pressable accessibilityRole="button" accessibilityLabel={t("account.changePhotoLabel")} onPress={pickAvatar} disabled={picking || upload.isPending} style={({ pressed }) => ({ alignSelf: "center", alignItems: "center", gap: spacing.sm, opacity: pressed ? 0.6 : 1 })}>
          <View>
            <RemoteImage uri={preview ?? customer?.avatarUrl} alt={t("nav.profilePhoto")} style={{ width: 96, height: 96, borderRadius: radius.full }} iconSize={30} />
            <View style={{ position: "absolute", right: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.background }}>
              {picking || upload.isPending ?<ActivityIndicator size="small" color={colors.onPrimary} /> : <Ionicons name="camera" size={15} color={colors.onPrimary} />}
            </View>
          </View>
          <Text variant="footnote" tone="accent" style={{ fontWeight: "600" }}>
            {t("account.changePhoto")}
          </Text>
        </Pressable>

        <TextField label={t("account.fullName")} value={name} onChangeText={setName} autoComplete="name" textContentType="name" maxLength={120} error={!name.trim() ? t("account.enterName") : null} />
        <TextField label={t("common.phone")} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={40} />
        <TextField label={t("common.email")} value={customer?.email ?? ""} editable={false} hint={t("account.emailHint")} style={{ opacity: 0.6 }} />

        {save.error ? <InlineNotice message={errorMessage(save.error)} /> : null}
        <Button title={t("common.saveChanges")} size="lg" fullWidth disabled={!changed || !name.trim()} loading={save.isPending} onPress={() => save.mutate()} />
      </ScrollView>
      <AvatarCropper source={cropSource} onCancel={() => setCropSource(null)} onDone={onCropped} />
    </KeyboardAvoidingView>
  );
}
