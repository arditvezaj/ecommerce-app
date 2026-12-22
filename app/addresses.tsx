import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import { FlatList, View } from "react-native";

import { Button, IconButton } from "@/components/ui/Button";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useTheme } from "@/hooks/useTheme";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { Address } from "@/lib/api/types";
import { formatAddress } from "@/lib/format";
import { useT } from "@/lib/i18n";

export default function AddressesScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const addresses = useQuery({ queryKey: queryKeys.addresses, queryFn: api.addresses.list });
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
  const refreshControl = useRefreshControl(() => addresses.refetch());

  const setDefault = useMutation({ mutationFn: api.addresses.setDefault, onSuccess: refresh, onError: (e) => showAlert(t("nav.addresses"), errorMessage(e)) });
  const remove = useMutation({ mutationFn: api.addresses.remove, onSuccess: refresh, onError: (e) => showAlert(t("nav.addresses"), errorMessage(e)) });

  const openActions = (address: Address) =>
    showAlert(address.label || address.name, formatAddress(address), [
      { text: t("common.edit"), onPress: () => router.push({ pathname: "/addresses/edit", params: { id: address.id } }) },
      ...(address.isDefault ? [] : [{ text: t("addresses.setDefault"), onPress: () => setDefault.mutate(address.id) }]),
      {
        text: t("common.delete"),
        style: "destructive" as const,
        onPress: () =>
          showAlert(t("addresses.deleteTitle"), undefined, [
            { text: t("common.cancel"), style: "cancel" },
            { text: t("common.delete"), style: "destructive", onPress: () => remove.mutate(address.id) },
          ]),
      },
      { text: t("common.cancel"), style: "cancel" as const },
    ]);

  if (addresses.data === undefined) {
    return addresses.error ? <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} /> : <ListSkeleton variant="address" count={3} />;
  }

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <IconButton icon="add" label={t("addresses.addAddress")} onPress={() => router.push("/addresses/edit")} /> }} />
      <FlatList
        data={addresses.data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: screenPadding, gap: spacing.md, flexGrow: 1, paddingBottom: bottomPadding }}
        refreshControl={refreshControl}
        renderItem={({ item }) => (
          <View style={{ flexDirection: "row", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: item.isDefault ? 1.5 : 0, borderColor: colors.text }}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                <Text variant="headline">{item.label || item.name}</Text>
                {item.isDefault ? (
                  <Text variant="caption" tone="accent" style={{ fontWeight: "700" }}>
                    {t("addresses.defaultBadge")}
                  </Text>
                ) : null}
              </View>
              {item.label ? <Text variant="subhead">{item.name}</Text> : null}
              <Text variant="subhead" tone="muted">
                {formatAddress(item)}
              </Text>
              {item.phone ? (
                <Text variant="subhead" tone="muted">
                  {item.phone}
                </Text>
              ) : null}
            </View>
            <IconButton icon="ellipsis-horizontal" label={t("addresses.optionsFor", { name: item.label || item.name })} onPress={() => openActions(item)} />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="location-outline"
            title={t("addresses.emptyTitle")}
            message={t("addresses.emptyMessage")}
            action={<Button title={t("addresses.addAddress")} icon="add" onPress={() => router.push("/addresses/edit")} />}
          />
        }
      />
    </>
  );
}
