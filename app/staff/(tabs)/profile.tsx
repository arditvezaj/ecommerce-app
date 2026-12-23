import { ScrollView, View } from "react-native";

import { PreferencesSection } from "@/components/settings/PreferencesSection";
import { Row, Section } from "@/components/ui/Bits";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { useT } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";

export default function StaffProfileScreen() {
  const t = useT();
  const { colors } = useTheme();
  const { user, signOut } = useStaff();
  if (!user) return null;

  const confirmSignOut = () =>
    showAlert(t("staff.signOutTitle"), t("staff.signOutMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.signOut"),
        style: "destructive",
        // The staff guard in app/_layout.tsx sends them back to the shop. Navigating here as well would
        // replace the shop tabs while they're still mounting and leave their tab preloads unhandled.
        onPress: () => void signOut(),
      },
    ]);

  return (
    <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}>
        {user.avatarUrl ? (
          <RemoteImage uri={user.avatarUrl} alt={user.name} style={{ width: 64, height: 64, borderRadius: radius.full }} iconSize={22} />
        ) : (
          <View style={{ width: 64, height: 64, borderRadius: radius.full, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" }}>
            <Text variant="title" tone="accent">
              {user.name.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="title" numberOfLines={1}>
            {user.name}
          </Text>
          <Text variant="subhead" tone="muted" numberOfLines={1}>
            {user.email}
          </Text>
        </View>
      </View>

      <Section>
        <Row first icon="id-card-outline" title={t("staff.role")} value={user.roleName} />
      </Section>

      <PreferencesSection />

      {/* No way back to the shop while signed in: signing out is the only exit from staff mode. */}
      <Section>
        <Row first icon="log-out-outline" title={t("common.signOut")} destructive onPress={confirmSignOut} />
      </Section>
    </ScrollView>
  );
}
