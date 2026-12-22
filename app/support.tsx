import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { FlatList, Pressable, View } from "react-native";

import { SignInPrompt } from "@/components/SignInPrompt";
import { StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { api, queryKeys } from "@/lib/api/store";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

/** The customer's conversations with the store. */
export default function SupportScreen() {
  const t = useT();
  const { colors } = useTheme();
  const formatDate = useFormatDate();
  const bottomPadding = useBottomPadding();
  const signedIn = useAuth().status === "signedIn";
  const tickets = useQuery({ queryKey: queryKeys.tickets, queryFn: api.support.list, enabled: signedIn });
  const refreshControl = useRefreshControl(() => tickets.refetch());
  const write = <Button title={t("support.new")} icon="create-outline" variant="outline" onPress={() => router.push("/support/new")} />;

  if (!signedIn) return <SignInPrompt icon="chatbubbles-outline" title={t("support.conversations")} message={t("support.signInMessage")} />;
  if (tickets.data === undefined) return tickets.error ? <ErrorState error={tickets.error} onRetry={() => tickets.refetch()} /> : <ListSkeleton variant="notification" count={5} />;

  return (
    <FlatList
      data={tickets.data}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: screenPadding, gap: spacing.md, flexGrow: 1, paddingBottom: bottomPadding }}
      refreshControl={refreshControl}
      ListHeaderComponent={tickets.data.length ? write : undefined}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: "/support/[id]", params: { id: item.id } })}
          style={({ pressed }) => ({ gap: spacing.xs, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface, opacity: pressed ? 0.85 : 1 })}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <Text variant="headline" numberOfLines={1} style={{ flex: 1 }}>
              {item.subject}
            </Text>
            <StatusBadge status={`ticket_${item.status}`} />
          </View>
          <Text variant="footnote" tone="muted">
            {item.number} · {t("support.updated", { date: formatDate(item.updatedAt, true) })}
          </Text>
        </Pressable>
      )}
      ListEmptyComponent={<EmptyState icon="chatbubbles-outline" title={t("support.emptyTitle")} message={t("support.emptyMessage")} action={write} />}
    />
  );
}
