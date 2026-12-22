import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Switch, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { FormSkeleton } from "@/components/ui/Skeleton";
import { ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { Address, AddressInput } from "@/lib/api/types";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

type Form = Record<"label" | "name" | "phone" | "line1" | "line2" | "city" | "region" | "postalCode" | "country", string>;

const EMPTY: Form = { label: "", name: "", phone: "", line1: "", line2: "", city: "", region: "", postalCode: "", country: "" };

export default function EditAddressScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const addresses = useQuery({ queryKey: queryKeys.addresses, queryFn: api.addresses.list, enabled: Boolean(id) });

  if (id && addresses.data === undefined) {
    return addresses.error ? <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} /> : <FormSkeleton fields={6} />;
  }
  const existing = id ? addresses.data?.find((address) => address.id === id) : undefined;
  return <AddressForm key={existing?.id ?? "new"} existing={existing} />;
}

function AddressForm({ existing }: { existing?: Address }) {
  const t = useT();
  const id = existing?.id;
  const { colors } = useTheme();
  const bottomPadding = useBottomPadding();
  const { customer } = useAuth();
  const queryClient = useQueryClient();

  const [form, setForm] = useState<Form>(() =>
    existing
      ? {
          label: existing.label ?? "",
          name: existing.name,
          phone: existing.phone ?? "",
          line1: existing.line1,
          line2: existing.line2 ?? "",
          city: existing.city,
          region: existing.region ?? "",
          postalCode: existing.postalCode ?? "",
          country: existing.country,
        }
      : { ...EMPTY, name: customer?.name ?? "", phone: customer?.phone ?? "" },
  );
  const [isDefault, setIsDefault] = useState(existing?.isDefault ?? false);
  const [touched, setTouched] = useState(false);

  const save = useMutation({
    mutationFn: () => {
      const body: AddressInput = {
        name: form.name.trim(),
        line1: form.line1.trim(),
        city: form.city.trim(),
        country: form.country.trim(),
        label: form.label.trim() || undefined,
        phone: form.phone.trim() || undefined,
        line2: form.line2.trim() || undefined,
        region: form.region.trim() || undefined,
        postalCode: form.postalCode.trim() || undefined,
        isDefault,
      };
      return id ? api.addresses.update(id, body) : api.addresses.create(body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.addresses });
      router.back();
    },
  });

  const set = (key: keyof Form) => (value: string) => setForm((current) => ({ ...current, [key]: value }));
  const required = (key: keyof Form, min = 1) => (touched && form[key].trim().length < min ? t("common.required") : null);
  const valid = form.name.trim() && form.line1.trim() && form.city.trim() && form.country.trim().length >= 2;

  return (
    <KeyboardAvoider>
      <Stack.Screen options={{ title: id ? t("addresses.editTitle") : t("addresses.newTitle") }} />
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.lg, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        <TextField label={t("addresses.label")} placeholder={t("addresses.labelPlaceholder")} value={form.label} onChangeText={set("label")} maxLength={60} />
        <TextField label={t("addresses.fullName")} value={form.name} onChangeText={set("name")} autoComplete="name" textContentType="name" error={required("name")} maxLength={120} />
        <TextField label={t("addresses.phoneOptional")} value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" maxLength={40} />
        <TextField label={t("addresses.line1")} placeholder={t("addresses.line1Placeholder")} value={form.line1} onChangeText={set("line1")} autoComplete="street-address" textContentType="streetAddressLine1" error={required("line1")} maxLength={200} />
        <TextField label={t("addresses.line2")} value={form.line2} onChangeText={set("line2")} textContentType="streetAddressLine2" maxLength={200} />
        <View style={{ flexDirection: "row", gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <TextField label={t("addresses.postalCode")} value={form.postalCode} onChangeText={set("postalCode")} autoComplete="postal-code" textContentType="postalCode" maxLength={20} />
          </View>
          <View style={{ flex: 1.4 }}>
            <TextField label={t("addresses.city")} value={form.city} onChangeText={set("city")} textContentType="addressCity" error={required("city")} maxLength={120} />
          </View>
        </View>
        <TextField label={t("addresses.region")} value={form.region} onChangeText={set("region")} textContentType="addressState" maxLength={120} />
        <TextField label={t("addresses.country")} value={form.country} onChangeText={set("country")} autoComplete="country" textContentType="countryName" error={required("country", 2)} maxLength={56} />

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.xs }}>
          <Text>{t("addresses.useAsDefault")}</Text>
          <Switch value={isDefault} onValueChange={setIsDefault} trackColor={{ true: colors.accent }} disabled={existing?.isDefault} />
        </View>

        {save.error ? <InlineNotice message={errorMessage(save.error)} /> : null}

        <Button
          title={id ? t("common.saveChanges") : t("addresses.saveAddress")}
          size="lg"
          fullWidth
          loading={save.isPending}
          onPress={() => {
            setTouched(true);
            if (valid) save.mutate();
          }}
        />
      </ScrollView>
    </KeyboardAvoider>
  );
}
