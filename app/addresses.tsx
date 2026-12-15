import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import { Alert, FlatList, RefreshControl, View } from "react-native";

import { Button, IconButton } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { radius, screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { Address } from "@/lib/api/types";
import { formatAddress } from "@/lib/format";

export default function AddressesScreen() {
  const bottomPadding = useBottomPadding();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const addresses = useQuery({ queryKey: queryKeys.addresses, queryFn: api.addresses.list });
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.addresses });

  const setDefault = useMutation({ mutationFn: api.addresses.setDefault, onSuccess: refresh, onError: (e) => Alert.alert("Addresses", errorMessage(e)) });
  const remove = useMutation({ mutationFn: api.addresses.remove, onSuccess: refresh, onError: (e) => Alert.alert("Addresses", errorMessage(e)) });

  const openActions = (address: Address) =>
    Alert.alert(address.label || address.name, formatAddress(address), [
      { text: "Edit", onPress: () => router.push({ pathname: "/addresses/edit", params: { id: address.id } }) },
      ...(address.isDefault ? [] : [{ text: "Set as default", onPress: () => setDefault.mutate(address.id) }]),
      {
        text: "Delete",
        style: "destructive" as const,
        onPress: () =>
          Alert.alert("Delete address?", undefined, [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => remove.mutate(address.id) },
          ]),
      },
      { text: "Cancel", style: "cancel" as const },
    ]);

  if (addresses.data === undefined) {
    return addresses.error ? <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} /> : <LoadingState />;
  }

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <IconButton icon="add" label="Add address" onPress={() => router.push("/addresses/edit")} /> }} />
      <FlatList
        data={addresses.data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: screenPadding, gap: spacing.md, flexGrow: 1, paddingBottom: bottomPadding }}
        refreshControl={<RefreshControl refreshing={addresses.isRefetching} onRefresh={() => void addresses.refetch()} tintColor={colors.textMuted} />}
        renderItem={({ item }) => (
          <View style={{ flexDirection: "row", gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: item.isDefault ? 1.5 : 0, borderColor: colors.text }}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                <Text variant="headline">{item.label || item.name}</Text>
                {item.isDefault ? (
                  <Text variant="caption" tone="accent" style={{ fontWeight: "700" }}>
                    DEFAULT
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
            <IconButton icon="ellipsis-horizontal" label={`Options for ${item.label || item.name}`} onPress={() => openActions(item)} />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="location-outline"
            title="No saved addresses"
            message="Save an address to check out faster."
            action={<Button title="Add address" icon="add" onPress={() => router.push("/addresses/edit")} />}
          />
        }
      />
    </>
  );
}
