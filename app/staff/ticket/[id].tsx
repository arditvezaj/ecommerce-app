import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { Linking, ScrollView, View } from "react-native";

import { Messages } from "@/components/support/Messages";
import { Row, Section, StatusBadge } from "@/components/ui/Bits";
import { Button } from "@/components/ui/Button";
import { KeyboardAvoider, keyboardScrollProps } from "@/components/ui/KeyboardAvoider";
import { OrderDetailSkeleton } from "@/components/ui/Skeleton";
import { EmptyState, ErrorState, InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { showAlert } from "@/lib/alert";
import { errorMessage } from "@/lib/api/client";
import { staffApi, staffKeys, type StaffTicketDetail } from "@/lib/api/staff";
import { useT } from "@/lib/i18n";
import { useStaff } from "@/providers/StaffProvider";

/** A customer's conversation, answered by the store. Checks for new messages while it is open. */
export default function StaffTicketScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const queryClient = useQueryClient();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { can, user } = useStaff();
  const allowed = can("support", "view");
  const canUpdate = can("support", "update");
  const { id } = useLocalSearchParams<{ id: string }>();
  const [message, setMessage] = useState("");

  const ticket = useQuery({ queryKey: staffKeys.ticket(id), queryFn: () => staffApi.support.get(id), enabled: allowed, staleTime: 0, refetchInterval: 20_000 });
  const refreshControl = useRefreshControl(() => ticket.refetch());
  const saved = (updated: StaffTicketDetail) => {
    queryClient.setQueryData(staffKeys.ticket(id), updated);
    void queryClient.invalidateQueries({ queryKey: ["staff", "tickets"] });
  };
  const send = useMutation({
    mutationFn: () => staffApi.support.reply(id, message.trim()),
    onSuccess: (updated) => {
      saved(updated);
      setMessage("");
    },
  });
  const change = useMutation({
    mutationFn: (body: Parameters<typeof staffApi.support.update>[1]) => staffApi.support.update(id, body),
    onSuccess: saved,
    onError: (error) => showAlert(t("staff.actionFailed"), errorMessage(error)),
  });

  // Start at the newest message, and follow it when one arrives.
  const shown = useRef(0);
  const followNewest = () => {
    const count = ticket.data?.messages.length ?? 0;
    if (count === shown.current) return;
    scrollRef.current?.scrollToEnd({ animated: shown.current > 0 });
    shown.current = count;
  };

  if (!allowed) return <EmptyState icon="lock-closed-outline" title={t("staff.noAccess")} />;
  if (ticket.data === undefined) return ticket.error ? <ErrorState error={ticket.error} onRetry={() => ticket.refetch()} /> : <OrderDetailSkeleton />;
  const data = ticket.data;
  const { customer, order } = data;
  const mine = data.assignedToId === user?.id;
  const busy = send.isPending || change.isPending;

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
        <Section>
          <Row first icon="person-outline" title={customer.name} subtitle={customer.email} onPress={customer.email ? () => void Linking.openURL(`mailto:${customer.email}`) : undefined} />
          {order ? <Row icon="receipt-outline" title={order.number} onPress={can("orders", "view") ? () => router.push({ pathname: "/staff/order/[id]", params: { id: order.id } }) : undefined} /> : null}
        </Section>
        {canUpdate && user ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
            <Button size="sm" variant="outline" title={t(mine ? "staff.unassign" : "staff.assignToMe")} disabled={busy} onPress={() => change.mutate({ assignedToId: mine ? null : user.id })} />
            <Button size="sm" variant="outline" title={t(data.status === "closed" ? "staff.reopenTicket" : "staff.closeTicket")} disabled={busy} onPress={() => change.mutate({ status: data.status === "closed" ? "open" : "closed" })} />
          </View>
        ) : null}

        <Messages messages={data.messages.map((item) => ({ ...item, mine: item.staffId !== null, author: item.staffId === null ? customer.name : (item.staffName ?? t("support.store")) }))} />

        {canUpdate ? (
          <>
            <TextField accessibilityLabel={t("staff.replyPlaceholder")} placeholder={t("staff.replyPlaceholder")} value={message} onChangeText={setMessage} multiline maxLength={5000} editable={!send.isPending} style={{ minHeight: 70, textAlignVertical: "top" }} />
            {send.error ? <InlineNotice message={errorMessage(send.error)} /> : null}
            <Button title={t("support.send")} icon="send-outline" fullWidth loading={send.isPending} disabled={!message.trim() || change.isPending} onPress={() => send.mutate()} />
          </>
        ) : (
          <InlineNotice tone="accent" message={t("staff.cannotChange")} />
        )}
      </ScrollView>
    </KeyboardAvoider>
  );
}
