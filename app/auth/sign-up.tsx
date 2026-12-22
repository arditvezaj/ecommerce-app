import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { LanguageButton } from "@/components/settings/Sheet";
import { SocialButtons } from "@/components/SocialButtons";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useTerms } from "@/hooks/useTerms";
import { errorMessage } from "@/lib/api/client";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignUpScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { signUp, signInWithProvider } = useAuth();
  // Null when the store has no terms page: then nothing is asked.
  const terms = useTerms();
  const [accepted, setAccepted] = useState(false);
  // Consent must be given, so this starts unticked.
  const [offers, setOffers] = useState(false);
  const [name, setName] = useState("");
  // Prefilled when a guest creates an account from their order.
  const params = useLocalSearchParams<{ email?: string; ref?: string }>();
  const [referralCode, setReferralCode] = useState(params.ref ?? "");
  const [referralOpen, setReferralOpen] = useState(Boolean(params.ref));
  const [email, setEmail] = useState(params.email ?? "");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const errors = {
    name: !name.trim() ? t("auth.enterName") : null,
    email: !EMAIL.test(email.trim()) ? t("auth.enterValidEmail") : null,
    password: password.length < 8 ? t("auth.minLength") : null,
  };
  const termsReady = terms.data !== undefined;
  const termsOk = termsReady && (terms.data === null || accepted);
  const valid = !errors.name && !errors.email && !errors.password && termsOk;
  const consent = {
    termsVersion: terms.data && accepted ? terms.data.version : undefined,
    marketingOptIn: offers,
    referralCode: referralCode.trim().toUpperCase() || undefined,
  };

  const submit = async () => {
    setTouched(true);
    if (!valid || busy) return;
    setBusy(true);
    setError(null);
    try {
      await signUp({ name: name.trim(), email: email.trim(), password, phone: phone.trim() || undefined, ...consent });
      router.back();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoider>
      <Stack.Screen options={{ headerRight: () => <LanguageButton /> }} />
      <ScrollView contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.xl, gap: spacing.xl, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <View style={{ gap: spacing.xs }}>
          <Text variant="display">{t("common.createAccount")}</Text>
          <Text tone="muted">{t("auth.signUpSubtitle")}</Text>
        </View>

        <View style={{ gap: spacing.lg }}>
          <TextField label={t("auth.fullName")} icon="person-outline" value={name} onChangeText={setName} autoComplete="name" textContentType="name" error={touched ? errors.name : null} maxLength={120} />
          <TextField
            label={t("common.email")}
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            error={touched ? errors.email : null}
          />
          <TextField label={t("auth.phoneOptional")} icon="call-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={40} />
          <TextField
            label={t("common.password")}
            icon="lock-closed-outline"
            password
            value={password}
            onChangeText={setPassword}
            autoComplete="new-password"
            textContentType="newPassword"
            hint={t("auth.minLength")}
            error={touched ? errors.password : null}
            onSubmitEditing={submit}
          />
        </View>

        <View style={{ gap: spacing.lg }}>
          {terms.data ? (
            <Checkbox label={t("privacy.acceptTerms")} checked={accepted} onChange={setAccepted} disabled={busy} error={touched && !accepted ? t("privacy.mustAcceptTerms") : null}>
              <Pressable accessibilityRole="link" hitSlop={8} onPress={() => router.push({ pathname: "/pages/[slug]", params: { slug: "terms" } })}>
                <Text variant="footnote" tone="accent" style={{ fontWeight: "600" }}>
                  {t("privacy.readTerms")}
                </Text>
              </Pressable>
            </Checkbox>
          ) : terms.error ? (
            // Without knowing whether there are terms, an account can't be created properly.
            <InlineNotice message={errorMessage(terms.error)} actionLabel={t("common.retry")} onPress={() => void terms.refetch()} />
          ) : null}
          <Checkbox label={t("privacy.offers")} hint={t("privacy.offersHint")} checked={offers} onChange={setOffers} disabled={busy} />
          {referralOpen ? (
            <TextField label={t("privacy.referralCode")} icon="gift-outline" value={referralCode} onChangeText={setReferralCode} autoCapitalize="characters" autoCorrect={false} maxLength={20} />
          ) : (
            <Button title={t("privacy.haveReferral")} variant="ghost" size="sm" icon="gift-outline" onPress={() => setReferralOpen(true)} style={{ alignSelf: "flex-start" }} />
          )}
        </View>

        {error ? <InlineNotice message={error} /> : null}

        <Button title={t("common.createAccount")} size="lg" fullWidth loading={busy} disabled={!termsReady} onPress={submit} />

        <SocialButtons
          divider
          disabled={busy || !termsReady}
          canStart={() => {
            setTouched(true);
            return termsOk;
          }}
          onResult={async (result) => {
            await signInWithProvider({ ...result, ...consent });
            router.back();
          }}
        />

        <View style={{ alignItems: "center", gap: spacing.xs }}>
          <Text variant="subhead" tone="muted">
            {t("auth.haveAccount")}
          </Text>
          <Button title={t("common.signIn")} variant="ghost" onPress={() => router.replace("/auth/sign-in")} />
        </View>
      </ScrollView>
    </KeyboardAvoider>
  );
}
