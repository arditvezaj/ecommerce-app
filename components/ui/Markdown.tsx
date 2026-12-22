import type { ReactNode } from "react";
import { Linking, ScrollView, View } from "react-native";

import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { Text } from "./Text";

type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph" | "quote" | "code"; text: string }
  | { type: "list"; items: { marker: string; depth: number; text: string }[] }
  | { type: "table"; rows: string[][] }
  | { type: "rule" };

const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*$/;
const RULE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const cells = (line: string) => line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());

/** Splits Markdown into blocks: headings, paragraphs, lists, quotes, code, tables and rules. */
function parse(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
    } else if (/^\s*```/.test(line)) {
      const start = ++i;
      while (i < lines.length && !/^\s*```/.test(lines[i])) i++;
      blocks.push({ type: "code", text: lines.slice(start, i++).join("\n") });
    } else if (HEADING.test(line)) {
      const [, marks, text] = line.match(HEADING)!;
      blocks.push({ type: "heading", level: marks.length, text });
      i++;
    } else if (RULE.test(line)) {
      blocks.push({ type: "rule" });
      i++;
    } else if (/^\s*>/.test(line)) {
      const quoted: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) quoted.push(lines[i++].replace(/^\s*>\s?/, ""));
      blocks.push({ type: "quote", text: quoted.join("\n") });
    } else if (LIST_ITEM.test(line)) {
      const items: { marker: string; depth: number; text: string }[] = [];
      while (i < lines.length && lines[i].trim()) {
        const item = lines[i].match(LIST_ITEM);
        if (item) items.push({ marker: /\d/.test(item[2]) ? item[2] : "•", depth: Math.min(3, Math.floor(item[1].replace(/\t/g, "  ").length / 2)), text: item[3] });
        else items[items.length - 1].text += ` ${lines[i].trim()}`;
        i++;
      }
      blocks.push({ type: "list", items });
    } else if (line.includes("|") && /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(lines[i + 1] ?? "") && lines[i + 1].includes("|")) {
      const rows = [cells(line)];
      i += 2;
      while (i < lines.length && lines[i].includes("|")) rows.push(cells(lines[i++]));
      blocks.push({ type: "table", rows });
    } else {
      const start = i++;
      while (i < lines.length && lines[i].trim() && ![HEADING, RULE, LIST_ITEM, /^\s*(>|```)/].some((rule) => rule.test(lines[i]))) i++;
      // Two spaces (or a backslash) at the end of a line are a line break; other breaks are spaces.
      const text = lines.slice(start, i).map((part) => part.trimStart()).join("\n").replace(/( {2,}|\\)\n/g, "\u2028").replace(/\n/g, " ").replace(/\u2028/g, "\n");
      blocks.push({ type: "paragraph", text });
    }
  }
  return blocks;
}

const INLINE = /(\*\*|__)(?=\S)([\s\S]*?\S)\1|(\*|_)(?=\S)([\s\S]*?\S)\3(?!\w)|`([^`]+)`|!?\[([^\]]*)\]\(([^)\s]+)[^)]*\)|<(https?:\/\/[^>\s]+)>|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?])/;

/** Bold, italic, code and links inside a block. */
function inline(text: string, linkColor: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let rest = text;
  while (rest) {
    const match = rest.match(INLINE);
    if (!match || match.index === undefined) {
      parts.push(rest);
      break;
    }
    if (match.index) parts.push(rest.slice(0, match.index));
    const key = parts.length;
    const url = match[7] ?? match[8] ?? match[9];
    if (match[2]) {
      parts.push(<Text key={key} style={{ fontWeight: "700" }}>{inline(match[2], linkColor)}</Text>);
    } else if (match[4]) {
      parts.push(<Text key={key} style={{ fontStyle: "italic" }}>{inline(match[4], linkColor)}</Text>);
    } else if (match[5]) {
      parts.push(<Text key={key} style={{ fontFamily: "monospace" }}>{match[5]}</Text>);
    } else if (/^(https?:|mailto:|tel:)/i.test(url)) {
      parts.push(
        <Text key={key} accessibilityRole="link" style={{ color: linkColor, textDecorationLine: "underline" }} onPress={() => void Linking.openURL(url)}>
          {match[6] || url}
        </Text>,
      );
    } else {
      // Relative and unknown links can't be opened from the app; keep their words.
      parts.push(match[6] ?? url);
    }
    rest = rest.slice(match.index + match[0].length);
  }
  return parts;
}

/** Renders the Markdown of the store's pages (terms, privacy, returns…) in the app's own type. */
export function Markdown({ children }: { children: string }) {
  const { colors } = useTheme();
  const rich = (text: string) => inline(text, colors.accent);
  return (
    <View style={{ gap: spacing.md }}>
      {parse(children).map((block, index) => {
        switch (block.type) {
          case "heading":
            return (
              <Text key={index} accessibilityRole="header" selectable variant={block.level === 1 ? "title" : block.level === 2 ? "headline" : "callout"} style={{ fontWeight: "700", marginTop: index ? spacing.sm : 0 }}>
                {rich(block.text)}
              </Text>
            );
          case "paragraph":
            return <Text key={index} selectable>{rich(block.text)}</Text>;
          case "quote":
            return (
              <View key={index} style={{ borderLeftWidth: 3, borderLeftColor: colors.border, paddingLeft: spacing.md }}>
                <Text selectable tone="muted">{rich(block.text)}</Text>
              </View>
            );
          case "code":
            return (
              <View key={index} style={{ padding: spacing.md, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted }}>
                <Text selectable variant="footnote" style={{ fontFamily: "monospace" }}>{block.text}</Text>
              </View>
            );
          case "list":
            return (
              <View key={index} style={{ gap: spacing.xs }}>
                {block.items.map((item, row) => (
                  <View key={row} style={{ flexDirection: "row", gap: spacing.sm, paddingLeft: item.depth * spacing.lg }}>
                    <Text tone="muted">{item.marker}</Text>
                    <Text selectable style={{ flex: 1 }}>{rich(item.text)}</Text>
                  </View>
                ))}
              </View>
            );
          case "table":
            return (
              <ScrollView key={index} horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ borderWidth: 0.5, borderColor: colors.border, borderRadius: radius.sm }}>
                  {block.rows.map((row, r) => (
                    <View key={r} style={{ flexDirection: "row", borderTopWidth: r ? 0.5 : 0, borderTopColor: colors.border }}>
                      {row.map((cell, c) => (
                        <Text key={c} variant="footnote" style={{ width: 150, padding: spacing.sm, fontWeight: r ? "400" : "700" }}>{rich(cell)}</Text>
                      ))}
                    </View>
                  ))}
                </View>
              </ScrollView>
            );
          case "rule":
            return <View key={index} style={{ height: 1, backgroundColor: colors.border }} />;
        }
      })}
    </View>
  );
}
