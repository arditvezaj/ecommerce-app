import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Stack, useLocalSearchParams } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { ScrollView, View } from "react-native";

import { SignInPrompt } from "@/components/SignInPrompt";
import { Messages } from "@/components/support/Messages";
import { StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { PhotoPicker } from "@/components/ui/Photos";
import { OrderDetailSkeleton } from "@/components/ui/Skeleton";
import { ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { usePhotos } from "@/hooks/usePhotos";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

const MAX_PHOTOS = 5;

/** One conversation with the store. Checks for answers while it is open. */
export default function TicketScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const queryClient = useQueryClient();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { id } = useLocalSearchParams<{ id: string }>();
  const signedIn = useAuth().status === "signedIn";
  const [message, setMessage] = useState("");
  const photos = usePhotos(MAX_PHOTOS);

  const ticket = useQuery({ queryKey: queryKeys.ticket(id), queryFn: () => api.support.get(id), enabled: signedIn, staleTime: 0, refetchInterval: 20_000 });
  const refreshControl = useRefreshControl(() => ticket.refetch());

  // Start at the newest message, and follow it when one arrives; not on every keystroke that grows the field.
  const shown = useRef(0);
  const followNewest = () => {
    const count = ticket.data?.messages.length ?? 0;
    if (count === shown.current) return;
    scrollRef.current?.scrollToEnd({ animated: shown.current > 0 });
    shown.current = count;
  };

  const send = useMutation({
    mutationFn: () => api.support.reply(id, { message: message.trim(), images: photos.urls.length ? photos.urls : undefined }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.ticket(id), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.tickets });
      setMessage("");
      photos.clear();
    },
  });

  if (!signedIn) return <SignInPrompt icon="chatbubbles-outline" title={t("support.conversation")} message={t("support.signInMessage")} />;
  if (ticket.data === undefined) return ticket.error ? <ErrorState error={ticket.error} onRetry={() => ticket.refetch()} /> : <OrderDetailSkeleton />;
  const data = ticket.data;

  return (
    <KeyboardAvoider>
      <Stack.Screen options={{ title: data.number }} />
      <ScrollView ref={scrollRef} onContentSizeChange={followNewest} contentContainerStyle={{ padding: screenPadding, gap: spacing.lg, paddingBottom: bottomPadding }} refreshControl={refreshControl} {...keyboardScrollProps}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <Text variant="headline" style={{ flex: 1 }}>
            {data.subject}
          </Text>
          <StatusBadge status={`ticket_${data.status}`} />
        </View>

        <Messages
          messages={data.messages.map((item) => ({ ...item, mine: !item.fromStaff, author: item.fromStaff ? (item.staffName ?? t("support.store")) : t("support.you") }))}
        />

        {data.status === "closed" ? <InlineNotice tone="accent" message={t("support.closedNote")} /> : null}
        <TextField accessibilityLabel={t("support.message")} value={message} onChangeText={setMessage} placeholder={t("support.messagePlaceholder")} multiline maxLength={5000} style={{ minHeight: 70, textAlignVertical: "top" }} />
        <PhotoPicker picker={photos} disabled={send.isPending} />
        {send.error ? <InlineNotice message={errorMessage(send.error)} /> : null}
        <Button title={t("support.send")} icon="send-outline" fullWidth disabled={!message.trim() || photos.busy} loading={send.isPending} onPress={() => send.mutate()} />
      </ScrollView>
    </KeyboardAvoider>
  );
}
