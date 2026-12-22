import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, ScrollView, View } from "react-native";

import { Row, Section } from "@/components/ui/Bits";
import { Markdown } from "@/components/ui/Markdown";
import { FormSkeleton } from "@/components/ui/Skeleton";
import { InlineNotice } from "@/components/ui/States";
import { Text } from "@/components/ui/Text";
import { screenPadding, spacing } from "@/constants/theme";
import { useBottomPadding } from "@/hooks/useBottomPadding";
import { useRefreshControl } from "@/hooks/useRefreshControl";
import { useStoreConfig } from "@/hooks/useStore";
import { useTheme } from "@/hooks/useTheme";
import { errorMessage } from "@/lib/api/client";
import { api, queryKeys } from "@/lib/api/store";
import type { Faq } from "@/lib/api/types";
import { useT } from "@/lib/i18n";

/** Questions by topic, in the store's order; those without a topic come first. */
function byTopic(faqs: Faq[]) {
  const groups = new Map<string, Faq[]>([["", []]]);
  for (const faq of faqs) groups.set(faq.topic ?? "", [...(groups.get(faq.topic ?? "") ?? []), faq]);
  return [...groups].filter(([, items]) => items.length > 0);
}

/** Common questions, the store's pages, and the ways to reach the store. Open to guests. */
export default function HelpScreen() {
  const t = useT();
  const bottomPadding = useBottomPadding();
  const supportEmail = useStoreConfig().data?.supportEmail;
  const faqs = useQuery({ queryKey: queryKeys.faqs, queryFn: api.help.faqs });
  const pages = useQuery({ queryKey: queryKeys.pages, queryFn: api.help.pages });
  const refreshControl = useRefreshControl(() => Promise.all([faqs.refetch(), pages.refetch()]));

  return (
    <ScrollView contentContainerStyle={{ padding: screenPadding, gap: spacing.xl, paddingBottom: bottomPadding }} refreshControl={refreshControl}>
      <Section title={t("support.contact")}>
        <Row first icon="create-outline" title={t("support.new")} onPress={() => router.push("/support/new")} />
        <Row icon="chatbubbles-outline" title={t("support.conversations")} onPress={() => router.push("/support")} />
        {supportEmail ? <Row icon="mail-outline" title={t("support.byEmail")} subtitle={supportEmail} onPress={() => void Linking.openURL(`mailto:${supportEmail}`)} /> : null}
      </Section>

      {faqs.data === undefined ? (
        faqs.error ? (
          <InlineNotice message={errorMessage(faqs.error)} actionLabel={t("common.retry")} onPress={() => void faqs.refetch()} />
        ) : (
          <FormSkeleton fields={3} />
        )
      ) : faqs.data.length === 0 ? (
        <Section title={t("support.faq")}>
          <Row first title={t("support.noFaq")} subtitle={t("support.noFaqMessage")} />
        </Section>
      ) : (
        byTopic(faqs.data).map(([topic, items]) => (
          <Section key={topic} title={topic || t("support.faq")}>
            {items.map((faq, index) => (
              <Question key={faq.id} faq={faq} first={index === 0} />
            ))}
          </Section>
        ))
      )}

      {pages.error && !pages.data ? <InlineNotice message={errorMessage(pages.error)} actionLabel={t("common.retry")} onPress={() => void pages.refetch()} /> : null}
      {pages.data?.length ? (
        <Section title={t("support.pages")}>
          {pages.data.map((page, index) => (
            <Row key={page.slug} first={index === 0} icon="document-text-outline" title={page.title} onPress={() => router.push({ pathname: "/pages/[slug]", params: { slug: page.slug } })} />
          ))}
        </Section>
      ) : null}
    </ScrollView>
  );
}

function Question({ faq, first }: { faq: Faq; first: boolean }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderTopWidth: first ? 0 : 0.5, borderTopColor: colors.border }}>
      <Pressable
        accessibilityRole="button"
        aria-expanded={open}
        onPress={() => setOpen((value) => !value)}
        style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, backgroundColor: pressed ? colors.overlay : "transparent" })}
      >
        <Text variant="callout" style={{ flex: 1 }}>
          {faq.question}
        </Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.textSubtle} />
      </Pressable>
      {open ? (
        <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }}>
          <Markdown>{faq.answer}</Markdown>
        </View>
      ) : null}
    </View>
  );
}
