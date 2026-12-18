import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FlatList, RefreshControl, ScrollView, View } from "react-native";

import { StaffOrderCard } from "@/components/staff/OrderCard";
import { Chip } from "@/components/ui/Bits";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { staffApi, staffKeys, type StaffOrderStatus } from "@/lib/api/staff";
import { useT, type TranslationKey } from "@/lib/i18n";

const FILTERS: { key: string; label: TranslationKey; statuses?: StaffOrderStatus[] }[] = [
  { key: "todo", label: "staff.filterTodo", statuses: ["pending", "processing"] },
  { key: "shipped", label: "staff.filterShipped", statuses: ["shipped"] },
  { key: "done", label: "staff.filterDone", statuses: ["delivered"] },
  { key: "all", label: "staff.filterAll" },
];

/** The fulfilment queue: orders to pack and ship, newest first. */
export default function StaffOrdersScreen() {
  const t = useT();
  const { colors } = useTheme();
  const [filter, setFilter] = useState(FILTERS[0]);
  const [search, setSearch] = useState("");
  const query = { statuses: filter.statuses, search: search.trim() || undefined };
  const orders = useQuery({
    queryKey: staffKeys.orders(query),
    queryFn: () => staffApi.orders.list(query),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });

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
          <LoadingState />
        )
      ) : (
        <FlatList
          data={orders.data.data}
          keyExtractor={(order) => order.id}
          renderItem={({ item }) => <StaffOrderCard order={item} />}
          contentContainerStyle={{ padding: screenPadding, paddingTop: spacing.sm, gap: spacing.md, flexGrow: 1 }}
          keyboardDismissMode="on-drag"
          refreshControl={<RefreshControl refreshing={orders.isRefetching} onRefresh={() => void orders.refetch()} tintColor={colors.textMuted} />}
          ListEmptyComponent={<EmptyState icon="file-tray-outline" title={t("staff.emptyOrdersTitle")} message={t("staff.emptyOrdersMessage")} />}
        />
      )}
    </View>
  );
}
