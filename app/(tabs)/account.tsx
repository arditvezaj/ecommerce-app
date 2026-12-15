import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ActionSheetIOS, Alert, Linking, Platform, ScrollView, View } from "react-native";

import { CountBadge, Row, Section } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useFormatDate, useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import { appearance, useAppearancePreference, type AppearancePreference } from "@/lib/appearance";
import { LANGUAGES, useI18n } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

export default function AccountScreen() {
  const { colors } = useTheme();
  const { status, customer, signOut } = useAuth();
  const config = useStoreConfig();
  const { t, language, setLanguage } = useI18n();
  const formatDate = useFormatDate();
  const appearancePreference = useAppearancePreference();
  const appearanceOptions: { value: AppearancePreference; label: string }[] = [
    { value: "system", label: t("nav.appearanceSystem") },
    { value: "light", label: t("nav.appearanceLight") },
    { value: "dark", label: t("nav.appearanceDark") },
  ];
  const signedIn = status === "signedIn";
  const unread = useQuery({ queryKey: queryKeys.unreadCount, queryFn: api.notifications.unreadCount, enabled: signedIn });
  const supportEmail = config.data?.supportEmail;

  const confirmSignOut = () =>
    Alert.alert(t("nav.signOutTitle"), t("nav.signOutMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.signOut"), style: "destructive", onPress: () => void signOut() },
    ]);

  const chooseAppearance = () => {
    const labels = appearanceOptions.map((option) => option.label);
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...labels, t("common.cancel")], cancelButtonIndex: labels.length, title: t("nav.appearance") },
        (index) => {
          const choice = appearanceOptions[index];
          if (choice) appearance.set(choice.value);
        },
      );
    } else {
      Alert.alert(t("nav.appearance"), undefined, [
        ...appearanceOptions.map((option) => ({ text: option.label, onPress: () => appearance.set(option.value) })),
        { text: t("common.cancel"), style: "cancel" as const },
      ]);
    }
  };

  const chooseLanguage = () => {
    const names = LANGUAGES.map((item) => item.name);
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...names, t("common.cancel")], cancelButtonIndex: names.length, title: t("nav.language") },
        (index) => {
          const choice = LANGUAGES[index];
          if (choice) setLanguage(choice.code);
        },
      );
    } else {
      Alert.alert(t("nav.language"), undefined, [
        ...LANGUAGES.map((item) => ({ text: item.name, onPress: () => setLanguage(item.code) })),
        { text: t("common.cancel"), style: "cancel" as const },
      ]);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: spacing.xxxl }}>
      {signedIn && customer ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}>
          {customer.avatarUrl ? (
            <RemoteImage uri={customer.avatarUrl} alt={t("nav.profilePhoto")} style={{ width: 64, height: 64, borderRadius: radius.full }} iconSize={22} />
          ) : (
            <View style={{ width: 64, height: 64, borderRadius: radius.full, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
              <Text variant="title" tone="accent">
                {initials(customer.name)}
              </Text>
            </View>
          )}
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="title" numberOfLines={1}>
              {customer.name}
            </Text>
            <Text variant="subhead" tone="muted" numberOfLines={1}>
              {customer.email}
            </Text>
            <Text variant="caption" tone="subtle">
              {t("nav.memberSince", { date: formatDate(customer.createdAt) })}
            </Text>
          </View>
        </View>
      ) : (
        <View style={{ gap: spacing.md, padding: spacing.xl, borderRadius: radius.xl, borderCurve: "continuous", backgroundColor: colors.surface }}>
          <Text variant="title">{t("nav.welcome")}</Text>
          <Text variant="subhead" tone="muted">
            {t("nav.welcomeMessage")}
          </Text>
          <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs }}>
            <Button title={t("common.signIn")} onPress={() => router.push("/auth/sign-in")} style={{ flex: 1 }} />
            <Button title={t("common.createAccount")} variant="outline" onPress={() => router.push("/auth/sign-up")} style={{ flex: 1 }} />
          </View>
        </View>
      )}

      {signedIn ? (
        <>
          <Section title={t("nav.sectionShopping")}>
            <Row first icon="receipt-outline" title={t("nav.myOrders")} onPress={() => router.push("/orders")} />
            <Row icon="heart-outline" title={t("nav.wishlist")} onPress={() => router.navigate("/wishlist")} />
            <Row
              icon="notifications-outline"
              title={t("nav.notifications")}
              trailing={<CountBadge count={unread.data?.unreadCount ?? 0} />}
              onPress={() => router.push("/notifications")}
            />
            <Row icon="star-outline" title={t("nav.myReviews")} onPress={() => router.push("/account/reviews")} />
          </Section>

          <Section title={t("nav.sectionAccount")}>
            <Row first icon="person-outline" title={t("nav.editProfile")} onPress={() => router.push("/account/edit")} />
            <Row icon="location-outline" title={t("nav.addresses")} onPress={() => router.push("/addresses")} />
            <Row icon="lock-closed-outline" title={t("nav.changePassword")} onPress={() => router.push("/account/password")} />
          </Section>
        </>
      ) : null}

      <Section title={t("nav.sectionPreferences")}>
        <Row first icon="language-outline" title={t("nav.language")} subtitle={LANGUAGES.find((item) => item.code === language)?.name} onPress={chooseLanguage} />
        <Row
          icon={appearancePreference === "dark" ? "moon-outline" : appearancePreference === "light" ? "sunny-outline" : "contrast-outline"}
          title={t("nav.appearance")}
          subtitle={appearanceOptions.find((option) => option.value === appearancePreference)?.label}
          onPress={chooseAppearance}
        />
      </Section>

      <Section title={t("nav.sectionHelp")}>
        <Row
          first
          icon="mail-outline"
          title={t("nav.contactSupport")}
          subtitle={supportEmail ?? undefined}
          onPress={supportEmail ? () => void Linking.openURL(`mailto:${supportEmail}`) : undefined}
        />
      </Section>

      {signedIn ? (
        <Section>
          <Row first icon="log-out-outline" title={t("common.signOut")} destructive onPress={confirmSignOut} />
          <Row icon="trash-outline" title={t("nav.deleteAccount")} destructive onPress={() => router.push("/account/delete")} />
        </Section>
      ) : null}

      {config.data ? (
        <Text variant="caption" tone="subtle" style={{ textAlign: "center" }}>
          {config.data.storeName}
        </Text>
      ) : null}
    </ScrollView>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
