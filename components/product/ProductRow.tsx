import { FlatList, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { screenPadding, spacing } from "@/constants/theme";
import type { Product } from "@/lib/api/types";
import { ProductCard } from "./ProductCard";

/** A titled row of products that scrolls sideways. Draws nothing when there are none. */
export function ProductRow({ title, products, width = 160, large }: { title: string; products: Product[] | undefined; width?: number; large?: boolean }) {
  if (!products?.length) return null;
  return (
    <View style={{ gap: spacing.md, paddingTop: large ? 0 : spacing.sm }}>
      <Text variant={large ? "title" : "headline"} style={{ paddingHorizontal: screenPadding }}>
        {title}
      </Text>
      <FlatList
        horizontal
        data={products}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: screenPadding, gap: spacing.md }}
        renderItem={({ item }) => <ProductCard product={item} width={width} />}
      />
    </View>
  );
}
