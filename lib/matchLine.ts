import { ApiError } from "@/lib/api/client";
import { staffApi, type LookupResult } from "@/lib/api/staff";
import { translate } from "@/lib/i18n";

/** Shown as it is under the scanner, like the server's own refusals. */
export const scanError = (message: string) => new ApiError(message, 400);

/** Where a scanned code belongs in a delivery or stock-count list, by the option's SKU or the product's own. */
function matchLine<T extends { sku: string }>(result: LookupResult, lines: T[]): T {
  if (result.kind === "order") throw scanError(translate("staff.isAnOrder"));
  const { product } = result;
  const bySku = (sku: string | undefined) => (sku ? lines.find((line) => line.sku.toLowerCase() === sku.toLowerCase()) : undefined);
  const option = product.variants.find((variant) => variant.id === product.matchedVariantId);
  const exact = bySku(option ? option.sku : product.sku);
  if (exact) return exact;
  // The product's own code on a list that holds its options: clear only when there is a single one.
  const options = option ? [] : product.variants.flatMap((variant) => bySku(variant.sku) ?? []);
  if (options.length === 1) return options[0];
  throw scanError(translate(options.length ? "staff.pickVariant" : "staff.notInList", { name: option ? `${product.name} (${option.name})` : product.name }));
}

/** Finds the line for a code: straight away when it is a line's SKU, otherwise by asking the server (barcodes). */
export async function scanLine<T extends { sku: string }>(code: string, lines: T[]): Promise<T> {
  const line = lines.find((item) => item.sku.toLowerCase() === code.toLowerCase());
  return line ?? matchLine(await staffApi.lookup(code), lines);
}
