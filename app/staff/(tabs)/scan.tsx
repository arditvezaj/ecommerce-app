import { router } from "expo-router";
import { ScrollView } from "react-native";

import { Scanner } from "@/components/staff/Scanner";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { screenPadding } from "@/constants/theme";
import { staffApi } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";

/** Finds what is behind a code: a product by barcode or SKU, an order by the number on its label. */
export default function StaffScanScreen() {
  const t = useT();
  const open = async (code: string) => {
    const result = await staffApi.lookup(code);
    if (result.kind === "order") router.push({ pathname: "/staff/order/[id]", params: { id: result.order.id } });
    else router.push({ pathname: "/staff/product/[id]", params: { id: result.product.id } });
  };
  return (
    <KeyboardAvoider>
      <ScrollView contentContainerStyle={{ padding: screenPadding }} {...keyboardScrollProps}>
        <Scanner hint={t("staff.scanHint")} onCode={open} />
      </ScrollView>
    </KeyboardAvoider>
  );
}
