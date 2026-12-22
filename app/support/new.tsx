import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView } from "react-native";

import { SignInPrompt } from "@/components/SignInPrompt";
import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { PhotoPicker } from "@/components/ui/Photos";
import { InlineNotice } from "@/components/ui/States";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { usePhotos } from "@/hooks/usePhotos";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import { useT } from "@/lib/i18n";
import { useAuth } from "@/providers/AuthProvider";

const MAX_PHOTOS = 5;

/** Starts a conversation with the store, optionally about one order. */
export default function NewTicketScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const queryClient = useQueryClient();
  const signedIn = useAuth().status === "signedIn";
  const { orderId, orderNumber } = useLocalSearchParams<{ orderId?: string; orderNumber?: string }>();
  const [subject, setSubject] = useState(orderNumber ? t("support.aboutOrder", { number: orderNumber }) : "");
  const [message, setMessage] = useState("");
  const photos = usePhotos(MAX_PHOTOS);

  const send = useMutation({
    mutationFn: () => api.support.create({ subject: subject.trim(), message: message.trim(), orderId, images: photos.urls.length ? photos.urls : undefined }),
    onSuccess: (ticket) => {
      queryClient.setQueryData(queryKeys.ticket(ticket.id), ticket);
      void queryClient.invalidateQueries({ queryKey: queryKeys.tickets });
      router.replace({ pathname: "/support/[id]", params: { id: ticket.id } });
    },
  });

  if (!signedIn) return <SignInPrompt icon="chatbubbles-outline" title={t("support.new")} message={t("support.signInMessage")} />;

  return (
    <KeyboardAvoider>
      <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.lg, paddingBottom: bottomPadding }} {...keyboardScrollProps}>
        {orderId && orderNumber ? <InlineNotice tone="accent" message={t("support.aboutOrder", { number: orderNumber })} /> : null}
        <TextField label={t("support.subject")} value={subject} onChangeText={setSubject} placeholder={t("support.subjectPlaceholder")} maxLength={150} />
        <TextField label={t("support.message")} value={message} onChangeText={setMessage} placeholder={t("support.messagePlaceholder")} multiline maxLength={5000} style={{ minHeight: 140, textAlignVertical: "top" }} />
        <PhotoPicker title={t("photos.title")} picker={photos} disabled={send.isPending} />
        {send.error ? <InlineNotice message={errorMessage(send.error)} /> : null}
        <Button title={t("support.send")} size="lg" fullWidth disabled={!subject.trim() || !message.trim() || photos.busy} loading={send.isPending} onPress={() => send.mutate()} />
      </ScrollView>
    </KeyboardAvoider>
  );
}
