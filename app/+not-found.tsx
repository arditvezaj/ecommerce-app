import { router } from "expo-router";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/States";
import { useT } from "@/lib/i18n";

export default function NotFoundScreen() {
  const t = useT();
  return (
    <EmptyState
      icon="compass-outline"
      title={t("ui.notFoundTitle")}
      message={t("ui.notFoundMessage")}
      action={<Button title={t("ui.goHome")} onPress={() => router.replace("/")} />}
    />
  );
}
