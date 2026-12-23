import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { ScrollView, View } from "react-native";

import { PreferencesSection } from "@/components/settings/PreferencesSection";
import { CountBadge, Row, Section } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { RemoteImage } from "@/components/ui/RemoteImage";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate, useMoney, useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { api, queryKeys } from "@/lib/api/store";
import { useGuestOrders } from "@/lib/guestOrders";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

export default function AccountScreen() {
  const { colors } = useTheme();
  const { status, customer, signOut, setCustomer } = useAuth();
  const config = useStoreConfig();
  const t = useT();
  const formatDate = useFormatDate();
  const money = useMoney();
  const guestOrderList = useGuestOrders();
  const signedIn = status === "signedIn";
  const unread = useQuery({ queryKey: queryKeys.unreadCount, queryFn: api.notifications.unreadCount, enabled: signedIn });
  // Picks up profile changes made elsewhere (web shop, another device) and the latest unread count.
  const refreshControl = useRefreshControl(() =>
    Promise.all([config.refetch(), signedIn ? unread.refetch() : null, signedIn ? api.auth.me().then(setCustomer) : null]),
  );

  const confirmSignOut = () =>
    showAlert(t("nav.signOutTitle"), t("nav.signOutMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("common.signOut"), style: "destructive", onPress: () => void signOut() },
    ]);

  return (
    <ScrollView
      // Explicit, not left to native tabs: iOS insets the list for the header and the floating tab bar.
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: spacing.xxxl }}
      refreshControl={refreshControl}
    >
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

      {/* Only when the server says so: older servers don't send emailVerified. */}
      {signedIn && customer?.emailVerified === false ? (
        <InlineNotice
          tone="warning"
          message={`${t("password.verifyBannerTitle")}. ${t("password.verifyBannerMessage", { email: customer.email })}`}
          actionLabel={t("password.verifyAction")}
          onPress={() => router.push("/verify-email")}
        />
      ) : null}

      {!signedIn && guestOrderList.length > 0 ? (
        <Section title={t("guest.ordersTitle")} footer={t("guest.ordersFooter")}>
          {guestOrderList.map((order, index) => (
            <Row
              key={order.id}
              first={index === 0}
              icon="receipt-outline"
              title={order.orderNumber}
              subtitle={`${formatDate(order.createdAt)} · ${order.email}`}
              value={money(order.total)}
              onPress={() => router.push({ pathname: "/orders/[id]", params: { id: order.id, guest: "1" } })}
            />
          ))}
        </Section>
      ) : null}

      {signedIn ? (
        <>
          <Section title={t("nav.sectionShopping")}>
            <Row first icon="receipt-outline" title={t("nav.myOrders")} onPress={() => router.push("/orders")} />
            <Row icon="return-down-back-outline" title={t("returns.title")} onPress={() => router.push("/returns")} />
            <Row icon="heart-outline" title={t("nav.wishlist")} onPress={() => router.navigate("/wishlist")} />
            <Row
              icon="notifications-outline"
              title={t("nav.notifications")}
              trailing={<CountBadge count={unread.data?.unreadCount ?? 0} />}
              onPress={() => router.push("/notifications")}
            />
            {/* Only while the store runs its points programme. */}
            {config.data?.loyalty ? <Row icon="gift-outline" title={t("loyalty.title")} value={customer?.loyaltyPoints !== undefined ? String(customer.loyaltyPoints) : undefined} onPress={() => router.push("/loyalty")} /> : null}
            <Row icon="pricetag-outline" title={t("alerts.title")} onPress={() => router.push("/alerts")} />
            <Row icon="star-outline" title={t("nav.myReviews")} onPress={() => router.push("/account/reviews")} />
          </Section>

          <Section title={t("nav.sectionAccount")}>
            <Row first icon="person-outline" title={t("nav.editProfile")} onPress={() => router.push("/account/edit")} />
            <Row icon="location-outline" title={t("nav.addresses")} onPress={() => router.push("/addresses")} />
            {/* Google and Apple accounts have no password to change. */}
            {customer?.hasPassword !== false ? <Row icon="lock-closed-outline" title={t("nav.changePassword")} onPress={() => router.push("/account/password")} /> : null}
            <Row icon="shield-checkmark-outline" title={t("privacy.title")} onPress={() => router.push("/account/privacy")} />
          </Section>
        </>
      ) : null}

      <PreferencesSection />

      {/* Managers, workers and interns; administrators use the web panel. A signed-in worker never sees the shop,
          and a signed-in shopper doesn't see the way into staff mode. */}
      {!signedIn ? (
        <Section>
          <Row
            first
            icon="briefcase-outline"
            title={t("staff.staffMode")}
            subtitle={t("staff.staffModeSubtitle")}
            onPress={() => router.push("/staff/sign-in")}
          />
        </Section>
      ) : null}

      <Section title={t("nav.sectionHelp")}>
        <Row
          first
          icon="help-circle-outline"
          title={t("support.faq")}
          onPress={() => router.push("/help")}
        />
        <Row icon="chatbubbles-outline" title={t("nav.contactSupport")} onPress={() => router.push("/support")} />
        <Row icon="card-outline" title={t("loyalty.giftCardTitle")} onPress={() => router.push("/gift-card")} />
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
