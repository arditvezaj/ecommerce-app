import { View } from "react-native";

import { QuantityStepper, Section } from "@/components/ui/Bits";
import { Text } from "@/components/ui/Text";
import { spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";

/** Lines with a stepper each: units to ship, refund or receive. Lines with nothing left have none. */
export function LineQuantities({
  title,
  lines,
  values,
  onChange,
  disabled,
}: {
  title: string;
  lines: { id: string; name: string; sku?: string | null; detail: string; max: number }[];
  values: Record<string, number>;
  onChange: (id: string, value: number) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Section title={title}>
      {lines.map((line, index) => (
        <View key={line.id} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg, borderTopWidth: index === 0 ? 0 : 0.5, borderTopColor: colors.border }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="callout" tone={line.max ? "default" : "subtle"}>
              {line.name}
            </Text>
            <Text variant="footnote" tone="muted">
              {[line.sku, line.detail].filter(Boolean).join(" · ")}
            </Text>
          </View>
          {line.max ? <QuantityStepper min={0} max={line.max} changeOnType disabled={disabled} value={Math.min(values[line.id] ?? 0, line.max)} onChange={(value) => onChange(line.id, value)} /> : null}
        </View>
      ))}
    </Section>
  );
}
