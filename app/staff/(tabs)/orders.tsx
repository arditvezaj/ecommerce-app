import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FlatList, ScrollView, View } from "react-native";

import { StaffOrderCard } from "@/components/staff/OrderCard";
import { Chip } from "@/components/ui/Bits";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { staffApi, staffKeys, type StaffOrderStatus } from "@/lib/api/staff";
import { useT, type TranslationKey } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";

const FILTERS: { key: string; label: TranslationKey; statuses?: StaffOrderStatus[]; awaitingApproval?: boolean }[] = [
  { key: "todo", label: "staff.filterTodo", statuses: ["pending", "processing"] },
  { key: "mine", label: "staff.filterMine", statuses: ["pending", "processing", "shipped"] },
  { key: "approval", label: "staff.filterApproval", awaitingApproval: true },
  { key: "shipped", label: "staff.filterShipped", statuses: ["shipped"] },
  { key: "done", label: "staff.filterDone", statuses: ["delivered"] },
  { key: "all", label: "staff.filterAll" },
];

/** The fulfilment queue: orders to pack and ship, newest first. */
export default function StaffOrdersScreen() {
  const t = useT();
  const { user } = useStaff();
  const [filter, setFilter] = useState(FILTERS[0]);
  const [search, setSearch] = useState("");
  const query = { statuses: filter.statuses, awaitingApproval: filter.awaitingApproval, assignedToId: filter.key === "mine" ? user?.id : undefined, search: search.trim() || undefined };
  const orders = useQuery({
    queryKey: staffKeys.orders(query),
    queryFn: () => staffApi.orders.list(query),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
  const refreshControl = useRefreshControl(() => orders.refetch());

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: screenPadding, paddingTop: spacing.sm, gap: spacing.md }}>
        <TextField
          icon="search-outline"
          placeholder={t("staff.searchPlaceholder")}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
          {FILTERS.map((item) => (
            <Chip key={item.key} label={t(item.label)} selected={item.key === filter.key} onPress={() => setFilter(item)} />
          ))}
        </ScrollView>
      </View>

      {orders.data === undefined ? (
        orders.error ? (
          <ErrorState error={orders.error} onRetry={() => orders.refetch()} />
        ) : (
          <ListSkeleton variant="staffOrder" count={5} style={{ paddingTop: spacing.sm }} />
        )
      ) : (
        <FlatList
          data={orders.data.data}
          keyExtractor={(order) => order.id}
          renderItem={({ item }) => <StaffOrderCard order={item} />}
          contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.sm, gap: spacing.md, flexGrow: 1 }}
          keyboardDismissMode="on-drag"
          refreshControl={refreshControl}
          ListEmptyComponent={<EmptyState icon="file-tray-outline" title={t("staff.emptyOrdersTitle")} message={t("staff.emptyOrdersMessage")} />}
        />
      )}
    </View>
  );
}
