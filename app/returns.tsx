import { useQuery } from "@tanstack/react-query";
import { FlatList } from "react-native";

import { ReturnCard } from "@/components/orders/ReturnCard";
import { SignInPrompt } from "@/components/SignInPrompt";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { api, queryKeys } from "@/lib/api/store";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

export default function ReturnsScreen() {
  const t = useT();
  const signedIn = useAuth().status === "signedIn";
  const bottomPadding = useBottomPadding();
  const returns = useQuery({ queryKey: queryKeys.returns, queryFn: api.returns.list, enabled: signedIn });
  const refreshControl = useRefreshControl(() => returns.refetch());

  if (!signedIn) return <SignInPrompt icon="return-down-back-outline" title={t("returns.title")} message={t("returns.signInMessage")} />;
  if (returns.data === undefined) return returns.error ? <ErrorState error={returns.error} onRetry={() => returns.refetch()} /> : <ListSkeleton variant="order" count={4} />;

  return (
    <FlatList
      data={returns.data}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: screenPadding, gap: spacing.md, flexGrow: 1, paddingBottom: bottomPadding }}
      refreshControl={refreshControl}
      renderItem={({ item }) => <ReturnCard item={item} />}
      ListEmptyComponent={<EmptyState icon="return-down-back-outline" title={t("returns.emptyTitle")} message={t("returns.emptyMessage")} />}
    />
  );
}
