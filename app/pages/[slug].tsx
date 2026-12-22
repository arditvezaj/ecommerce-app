import { useQuery } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { ScrollView } from "react-native";

import { Markdown } from "@/components/ui/Markdown";
import { FormSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useFormatDate } from "@/hooks/useStore";
import { api, queryKeys } from "@/lib/api/store";
import { useT } from "@/lib/i18n";

/** One of the store's pages: terms, privacy, returns policy… */
export default function ContentPageScreen() {
  const t = useT();
  const formatDate = useFormatDate();
  const bottomPadding = useBottomPadding();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const page = useQuery({ queryKey: queryKeys.page(slug), queryFn: () => api.help.page(slug) });
  const refreshControl = useRefreshControl(() => page.refetch());

  if (page.data === undefined) return page.error ? <ErrorState error={page.error} onRetry={() => page.refetch()} /> : <FormSkeleton fields={4} />;
  if (page.data === null) return <EmptyState icon="document-text-outline" title={t("ui.notFoundTitle")} message={t("ui.notFoundMessage")} />;
  return (
    <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.lg, paddingBottom: bottomPadding }} refreshControl={refreshControl}>
      <Stack.Screen options={{ title: page.data.title }} />
      <Markdown>{page.data.body}</Markdown>
      <Text variant="caption" tone="subtle">
        {formatDate(page.data.updatedAt)}
      </Text>
    </ScrollView>
  );
}
