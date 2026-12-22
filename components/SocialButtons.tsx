import { AppleAuthenticationButton, AppleAuthenticationButtonStyle, AppleAuthenticationButtonType } from "expo-apple-authentication";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { spacing } from "@/constants/theme";
import { useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import type { SocialProvider } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { signInWithProvider, supportedProviders, type SocialResult } from "@/lib/social";

/** The providers both the store and this device support. */
export function useSocialProviders() {
  return supportedProviders(useStoreConfig().data?.socialLogin);
}

/**
 * Google and Apple buttons; nothing when neither is available. `onResult` gets a fresh token.
 * `canStart` can stop a tap first, e.g. to ask for the terms.
 */
export function SocialButtons({ onResult, canStart, divider, disabled }: { onResult: (result: SocialResult) => Promise<void>; canStart?: () => boolean; divider?: boolean; disabled?: boolean }) {
  const t = useT();
  const { colors, scheme } = useTheme();
  const providers = useSocialProviders();
  const [busy, setBusy] = useState<SocialProvider | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (providers.length === 0) return null;

  const start = async (provider: SocialProvider) => {
    if (busy || disabled || (canStart && !canStart())) return;
    setBusy(provider);
    setError(null);
    try {
      const result = await signInWithProvider(provider);
      if (result) await onResult(result);
    } catch (e) {
      setError(errorMessage(e, t("privacy.socialFailed")));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      {divider ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
          <Text variant="footnote" tone="subtle">
            {t("privacy.or")}
          </Text>
          <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />
        </View>
      ) : null}
      {providers.map((provider) =>
        provider === "google" ? (
          <Button key={provider} title={t("privacy.continueWithGoogle")} icon="logo-google" variant="outline" size="lg" fullWidth loading={busy === provider} disabled={disabled || busy === "apple"} onPress={() => void start(provider)} />
        ) : (
          // Apple's own button: its look and wording are App Store rules. It has no loading state.
          <View key={provider} pointerEvents={busy || disabled ? "none" : "auto"} style={{ justifyContent: "center", opacity: busy || disabled ? 0.45 : 1 }}>
            <AppleAuthenticationButton
              buttonType={AppleAuthenticationButtonType.CONTINUE}
              buttonStyle={scheme === "dark" ? AppleAuthenticationButtonStyle.WHITE : AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={28}
              style={{ height: 56, width: "100%" }}
              onPress={() => void start(provider)}
            />
            {busy === provider ? <ActivityIndicator style={{ position: "absolute", right: spacing.lg }} color={colors.onPrimary} /> : null}
          </View>
        ),
      )}
      {error ? <InlineNotice message={error} /> : null}
    </View>
  );
}
