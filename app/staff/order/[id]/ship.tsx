import { useMutation } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Platform, ScrollView, View } from "react-native";

import { LineQuantities } from "@/components/staff/LineQuantities";
import { Scanner } from "@/components/staff/Scanner";
import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { EmptyState, ErrorState, InlineNotice, LoadingState } from "@/components/ui/States";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useStaffOrder } from "@/hooks/useStaffOrder";
import { errorMessage } from "@/lib/api/client";
import { staffApi, type StaffOrder } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { canShip, leftToShip } from "@/lib/staffOrder";
import { useStaff } from "@/providers/StaffProvider";

/** Sends a parcel, or with `parcel` corrects the tracking of one that is on its way. */
export default function ShipScreen() {
  const t = useT();
  const { can } = useStaff();
  const { id, parcel: parcelId } = useLocalSearchParams<{ id: string; parcel?: string }>();
  const { order } = useStaffOrder(id);
  if (!can("orders", "update")) return <EmptyState icon="lock-closed-outline" title={t("staff.noAccess")} />;
  if (order.data === undefined) return order.error ? <ErrorState error={order.error} onRetry={() => order.refetch()} /> : <LoadingState />;
  return <ParcelForm order={order.data} parcelId={parcelId} />;
}

function ParcelForm({ order, parcelId }: { order: StaffOrder; parcelId?: string }) {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const { order: query, saved } = useStaffOrder(order.id);
  const parcel = order.shipments.find((item) => item.id === parcelId);
  const [carrier, setCarrier] = useState(parcel?.carrier ?? "");
  const [number, setNumber] = useState(parcel?.trackingNumber ?? "");
  const [url, setUrl] = useState(parcel?.trackingUrl ?? "");
  const [scan, setScan] = useState(false);
  // Starts with everything that is left; staff take out what goes later.
  const [quantities, setQuantities] = useState<Record<string, number>>(() => Object.fromEntries(order.items.map((item) => [item.id, leftToShip(item)])));

  const items = order.items.map((item) => ({ orderItemId: item.id, quantity: Math.min(quantities[item.id] ?? 0, leftToShip(item)) })).filter((item) => item.quantity > 0);
  const link = url.trim();
  // The server can change a link but not take it away.
  const linkInvalid = link ? !/^https?:\/\/\S+\.\S+/i.test(link) : Boolean(parcel?.trackingUrl);

  const save = useMutation({
    mutationFn: () => {
      if (parcel) return staffApi.orders.updateShipment(order.id, parcel.id, { carrier: carrier.trim(), trackingNumber: number.trim(), trackingUrl: link || undefined });
      return staffApi.orders.ship(order.id, { items, carrier: carrier.trim() || undefined, trackingNumber: number.trim() || undefined, trackingUrl: link || undefined });
    },
    onSuccess: (updated) => {
      saved(updated);
      router.back();
    },
    // Someone may have sent the same items meanwhile.
    onError: () => void query.refetch(),
  });

  if (!parcel && !canShip(order) && !save.isSuccess) return <EmptyState icon="cube-outline" title={t("staff.nothingToShip")} />;
  return (
    <KeyboardAvoider>
      <Stack.Screen options={{ title: t(parcel ? "staff.editParcel" : "staff.addParcel") }} />
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <View style={{ gap: spacing.lg }}>
          <TextField label={t("staff.carrier")} placeholder={t("staff.carrierPlaceholder")} value={carrier} onChangeText={setCarrier} maxLength={100} editable={!save.isPending} />
          <TextField label={t("staff.trackingNumber")} value={number} onChangeText={setNumber} autoCapitalize="characters" autoCorrect={false} maxLength={100} editable={!save.isPending} />
          {Platform.OS === "web" ? null : scan ? (
            <Scanner
              compact
              manual={false}
              onCode={(code) => {
                setNumber(code.slice(0, 100));
                setScan(false);
              }}
            />
          ) : (
            <Button title={t("staff.scanTracking")} icon="barcode-outline" variant="outline" disabled={save.isPending} onPress={() => setScan(true)} />
          )}
          <TextField
            label={t("staff.trackingUrl")}
            placeholder="https://"
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            maxLength={500}
            editable={!save.isPending}
            error={linkInvalid ? t("staff.trackingUrlInvalid") : null}
          />
        </View>
        {parcel ? null : (
          <LineQuantities
            title={t("staff.inParcel")}
            lines={order.items.map((item) => ({ id: item.id, name: item.productName, sku: item.sku, detail: t("staff.leftToShip", { count: leftToShip(item) }), max: leftToShip(item) }))}
            values={quantities}
            onChange={(itemId, value) => setQuantities((current) => ({ ...current, [itemId]: value }))}
            disabled={save.isPending}
          />
        )}
        {save.error ? <InlineNotice message={errorMessage(save.error)} /> : null}
        <Button title={parcel ? t("common.save") : t("staff.sendParcel")} icon={parcel ? undefined : "paper-plane-outline"} size="lg" fullWidth loading={save.isPending} disabled={linkInvalid || (!parcel && !items.length)} onPress={() => save.mutate()} />
      </ScrollView>
    </KeyboardAvoider>
  );
}
