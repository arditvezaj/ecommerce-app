import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { memo, useState } from "react";
import { FlatList, TextInput, View } from "react-native";

import { Scanner } from "@/components/staff/Scanner";
import { Chip, StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { OrderDetailSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { radius, screenPadding, spacing, typography } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useCounts } from "@/hooks/useCounts";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { staffApi, staffKeys, type Stocktake } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { scanLine } from "@/lib/matchLine";
import { useStaff } from "@/providers/StaffProvider";

const MAX_COUNT = 1_000_000;

/** A stock count: scan or type what is on the shelf, then book the differences. */
export default function StocktakeScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const queryClient = useQueryClient();
  const { can } = useStaff();
  const allowed = can("inventory", "view");
  const canUpdate = can("inventory", "update");
  const { id } = useLocalSearchParams<{ id: string }>();
  // The rows are picked when the filter is pressed, so none disappears while its number is being typed.
  const [filter, setFilter] = useState<{ key: "all" | "todo" | "differences"; ids?: Set<string> }>({ key: "all" });
  const [search, setSearch] = useState("");
  const [last, setLast] = useState<string | null>(null);

  const query = useQuery({ queryKey: staffKeys.stocktake(id), queryFn: () => staffApi.stocktakes.get(id), enabled: allowed });
  const refreshControl = useRefreshControl(() => query.refetch());
  const counts = useCounts(id);

  const close = useMutation({
    mutationFn: async (how: "complete" | "cancel") => {
      if (how === "complete") await counts.flush();
      else counts.clear();
      return staffApi.stocktakes[how](id);
    },
    onSuccess: (updated: Stocktake) => {
      queryClient.setQueryData(staffKeys.stocktake(id), updated);
      void queryClient.invalidateQueries({ queryKey: staffKeys.stocktakes });
      void queryClient.invalidateQueries({ queryKey: ["staff", "product"] });
    },
    onError: (error) => {
      showAlert(t("staff.actionFailed"), errorMessage(error));
      void query.refetch();
    },
  });

  if (!allowed) return <EmptyState icon="lock-closed-outline" title={t("staff.noAccess")} />;
  if (query.data === undefined) return query.error ? <ErrorState error={query.error} onRetry={() => query.refetch()} /> : <OrderDetailSkeleton />;
  const data = query.data;
  const editable = canUpdate && data.status === "open" && !close.isPending;

  const items = data.items.map((item) => {
    const counted = counts.unsaved[item.id] ?? item.counted;
    return { ...item, counted, difference: counted === null ? null : counted - item.expected };
  });
  const countedTotal = items.filter((item) => item.counted !== null).length;
  const wanted = search.trim().toLowerCase();
  const visible = items.filter(
    (item) =>
      (!filter.ids || filter.ids.has(item.id)) && (!wanted || item.name.toLowerCase().includes(wanted) || item.sku.toLowerCase().includes(wanted)),
  );

  const showOnly = (key: "todo" | "differences") =>
    setFilter({ key, ids: new Set(items.filter((item) => (key === "todo" ? item.counted === null : Boolean(item.difference))).map((item) => item.id)) });

  const onCode = async (code: string) => {
    const line = await scanLine(code, items);
    const counted = (line.counted ?? 0) + 1;
    counts.setCount(line.id, counted);
    setLast(t("staff.scanned", { name: line.name, count: counted }));
  };
  const finish = () =>
    showAlert(t("staff.finishCountTitle"), t("staff.finishCountMessage"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("staff.finishCount"), onPress: () => close.mutate("complete") },
    ]);
  const cancel = () =>
    showAlert(t("staff.cancelCountTitle"), t("staff.cancelCountMessage"), [
      { text: t("common.back"), style: "cancel" },
      { text: t("staff.cancelCount"), style: "destructive", onPress: () => close.mutate("cancel") },
    ]);

  const header = (
    <View style={{ gap: spacing.lg }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm }}>
        <Text variant="headline" style={{ flex: 1 }}>
          {t("staff.countProgress", { counted: countedTotal, total: items.length })}
        </Text>
        <StatusBadge status={`count_${data.status}`} />
      </View>
      {editable ? <Scanner compact repeatAfter={1200} hint={last ?? t("staff.scanToCount")} onCode={onCode} /> : null}
      {counts.error ? (
        <InlineNotice message={`${t("staff.notSaved")} ${errorMessage(counts.error)}`} actionLabel={t("common.retry")} onPress={counts.retry} />
      ) : editable && countedTotal ? (
        <Text variant="footnote" tone="subtle">
          {t(counts.dirty || counts.saving ? "staff.saving" : "staff.saved")}
        </Text>
      ) : null}
      {!canUpdate ? <InlineNotice tone="accent" message={t("staff.cannotChange")} /> : null}
      <TextField icon="search-outline" placeholder={t("staff.searchItems")} accessibilityLabel={t("staff.searchItems")} value={search} onChangeText={setSearch} autoCapitalize="none" autoCorrect={false} clearButtonMode="while-editing" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        <Chip label={t("staff.filterAll")} selected={filter.key === "all"} onPress={() => setFilter({ key: "all" })} />
        <Chip label={t("staff.notCounted")} selected={filter.key === "todo"} onPress={() => showOnly("todo")} />
        <Chip label={t("staff.differences")} selected={filter.key === "differences"} onPress={() => showOnly("differences")} />
      </View>
    </View>
  );

  return (
    <KeyboardAvoider>
      <Stack.Screen options={{ title: data.number }} />
      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        renderItem={({ item }) => <CountRow id={item.id} name={item.name} sku={item.sku} expected={item.expected} counted={item.counted} difference={item.difference} editable={editable} onCount={counts.setCount} />}
        contentContainerStyle={{ padding: screenPadding, gap: spacing.md, paddingBottom: bottomPadding }}
        refreshControl={refreshControl}
        {...keyboardScrollProps}
        ListEmptyComponent={
          <Text tone="muted" style={{ textAlign: "center", padding: spacing.lg }}>
            {t("staff.countItems", { count: 0 })}
          </Text>
        }
        ListFooterComponent={
          canUpdate && data.status === "open" ? (
            <View style={{ gap: spacing.md, paddingTop: spacing.md }}>
              <Button title={t("staff.finishCount")} icon="checkmark-done-outline" size="lg" fullWidth loading={close.isPending && close.variables === "complete"} disabled={!countedTotal || close.isPending || counts.saving} onPress={finish} />
              <Button title={t("staff.cancelCount")} variant="danger" fullWidth loading={close.isPending && close.variables === "cancel"} disabled={close.isPending || counts.saving} onPress={cancel} />
            </View>
          ) : undefined
        }
      />
    </KeyboardAvoider>
  );
}

const CountRow = memo(function CountRow({
  id,
  name,
  sku,
  expected,
  counted,
  difference,
  editable,
  onCount,
}: {
  id: string;
  name: string;
  sku: string;
  expected: number;
  counted: number | null;
  difference: number | null;
  editable: boolean;
  onCount: (id: string, counted: number) => void;
}) {
  const t = useT();
  const { colors } = useTheme();
  // Cleared to type a new number; an empty field goes back to the last count.
  const [empty, setEmpty] = useState(false);
  const type = (text: string) => {
    const digits = text.replace(/\D/g, "");
    setEmpty(!digits);
    if (digits) onCount(id, Math.min(Number(digits), MAX_COUNT));
  };
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: colors.surface }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="callout">{name}</Text>
        <Text variant="caption" tone="subtle">
          {sku} · {t("staff.expected", { count: expected })}
        </Text>
      </View>
      {difference ? (
        <Text variant="callout" style={{ color: difference < 0 ? colors.danger : colors.warning, fontVariant: ["tabular-nums"] }}>
          {difference > 0 ? `+${difference}` : difference}
        </Text>
      ) : null}
      {editable ? (
        <TextInput
          accessibilityLabel={t("staff.countedAmount", { name })}
          value={empty || counted === null ? "" : String(counted)}
          onChangeText={type}
          onBlur={() => setEmpty(false)}
          placeholder="–"
          placeholderTextColor={colors.textSubtle}
          keyboardType="number-pad"
          inputMode="numeric"
          returnKeyType="done"
          selectTextOnFocus
          style={[typography.headline, { width: 72, height: 44, padding: 0, textAlign: "center", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, color: colors.text, fontVariant: ["tabular-nums"] }]}
        />
      ) : (
        <Text variant="headline">{counted ?? "–"}</Text>
      )}
    </View>
  );
});
