import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { Alert, Linking, ScrollView, View } from "react-native";

import { CountBadge, Row, Section } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { formatDate, useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import { useAuth } from "@/providers/AuthProvider";

export default function AccountScreen() {
  const { colors } = useTheme();
  const { status, customer, signOut } = useAuth();
  const config = useStoreConfig();
  const signedIn = status === "signedIn";
  const unread = useQuery({ queryKey: queryKeys.unreadCount, queryFn: api.notifications.unreadCount, enabled: signedIn });
  const supportEmail = config.data?.supportEmail;

  const confirmSignOut = () =>
    Alert.alert("Sign out?", "Your cart and wishlist stay saved to your account.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: () => void signOut() },
    ]);

  return (
    <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: spacing.xxxl }}>
      {signedIn && customer ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.lg }}>
          {customer.avatarUrl ? (
            <RemoteImage uri={customer.avatarUrl} alt="Profile photo" style={{ width: 64, height: 64, borderRadius: radius.full }} iconSize={22} />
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
              Member since {formatDate(customer.createdAt)}
            </Text>
          </View>
        </View>
      ) : (
        <View style={{ gap: spacing.md, padding: spacing.xl, borderRadius: radius.xl, borderCurve: "continuous", backgroundColor: colors.surface }}>
          <Text variant="title">Welcome</Text>
          <Text variant="subhead" tone="muted">
            Sign in to track orders, save addresses and keep your wishlist in sync.
          </Text>
          <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs }}>
            <Button title="Sign in" onPress={() => router.push("/auth/sign-in")} style={{ flex: 1 }} />
            <Button title="Create account" variant="outline" onPress={() => router.push("/auth/sign-up")} style={{ flex: 1 }} />
          </View>
        </View>
      )}

      {signedIn ? (
        <>
          <Section title="Shopping">
            <Row first icon="receipt-outline" title="My orders" onPress={() => router.push("/orders")} />
            <Row icon="heart-outline" title="Wishlist" onPress={() => router.navigate("/wishlist")} />
            <Row
              icon="notifications-outline"
              title="Notifications"
              trailing={<CountBadge count={unread.data?.unreadCount ?? 0} />}
              onPress={() => router.push("/notifications")}
            />
            <Row icon="star-outline" title="My reviews" onPress={() => router.push("/account/reviews")} />
          </Section>

          <Section title="Account">
            <Row first icon="person-outline" title="Edit profile" onPress={() => router.push("/account/edit")} />
            <Row icon="location-outline" title="Addresses" onPress={() => router.push("/addresses")} />
            <Row icon="lock-closed-outline" title="Change password" onPress={() => router.push("/account/password")} />
          </Section>
        </>
      ) : null}

      <Section title="Help">
        <Row
          first
          icon="mail-outline"
          title="Contact support"
          subtitle={supportEmail ?? undefined}
          onPress={supportEmail ? () => void Linking.openURL(`mailto:${supportEmail}`) : undefined}
        />
      </Section>

      {signedIn ? (
        <Section>
          <Row first icon="log-out-outline" title="Sign out" destructive onPress={confirmSignOut} />
          <Row icon="trash-outline" title="Delete account" destructive onPress={() => router.push("/account/delete")} />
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
