import { View } from "react-native";

import { PhotoGrid } from "@/components/ui/Photos";
import { Text } from "@/components/ui/Text";
import { radius, spacing } from "@/constants/theme";
import { useFormatDate } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";

export interface ChatMessage {
  id: string;
  body: string;
  images: string[];
  author: string;
  createdAt: string;
  /** Written by the side looking at the screen: drawn on the right. */
  mine: boolean;
}

/** A support conversation, oldest message first. */
export function Messages({ messages }: { messages: ChatMessage[] }) {
  const { colors } = useTheme();
  const formatDate = useFormatDate();
  return (
    <View style={{ gap: spacing.md }}>
      {messages.map((message) => (
        <View key={message.id} style={{ alignSelf: message.mine ? "flex-end" : "flex-start", maxWidth: "86%", gap: spacing.xs }}>
          <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, borderCurve: "continuous", backgroundColor: message.mine ? colors.accentSoft : colors.surface }}>
            {message.body ? <Text selectable>{message.body}</Text> : null}
            <PhotoGrid urls={message.images} />
          </View>
          <Text variant="caption" tone="subtle" style={{ textAlign: message.mine ? "right" : "left" }}>
            {message.author} · {formatDate(message.createdAt, true)}
          </Text>
        </View>
      ))}
    </View>
  );
}
