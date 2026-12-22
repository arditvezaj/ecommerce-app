import type { ProductQuery, ProductSort } from "@/lib/api/types";
import type { TranslationKey } from "@/lib/i18n";

export const SORTS = [
  { labelKey: "shop.sortNewest", sortField: "newest", sortDirection: "desc" },
  { labelKey: "shop.sortPriceAsc", sortField: "price", sortDirection: "asc" },
  { labelKey: "shop.sortPriceDesc", sortField: "price", sortDirection: "desc" },
  { labelKey: "shop.sortName", sortField: "name", sortDirection: "asc" },
] as const satisfies readonly { labelKey: TranslationKey; sortField: ProductSort; sortDirection: "asc" | "desc" }[];

/**
 * Quick price ranges, in the store's currency (shown in the section title), so the
 * chips keep plain numbers: "Under 25", "25 – 50", "250+".
 */
export const PRICE_PRESETS = [
  { labelKey: "shop.priceUnder", min: undefined, max: 25 },
  { labelKey: "shop.priceRange", min: 25, max: 50 },
  { labelKey: "shop.priceRange", min: 50, max: 100 },
  { labelKey: "shop.priceRange", min: 100, max: 250 },
  { labelKey: "shop.priceOver", min: 250, max: undefined },
] as const satisfies readonly { labelKey: TranslationKey; min: number | undefined; max: number | undefined }[];

/** "4 stars and up", highest first. */
export const RATINGS = [4, 3, 2] as const;

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "4XL"];

/** Letter sizes from small to large, then numbers and the rest in natural order. */
export function sortSizes(sizes: string[]) {
  const rank = (size: string) => {
    const index = SIZE_ORDER.indexOf(size.toUpperCase());
    return index < 0 ? SIZE_ORDER.length : index;
  };
  return [...sizes].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, undefined, { numeric: true }));
}

/** Everything the Shop screen can filter on, besides the search text. */
export interface ProductFilters {
  categorySlug?: string;
  brandIds: string[];
  /** Set by brand banner links; replaced by brandIds once edited in the sheet. */
  brandSlug?: string;
  minPrice?: number;
  maxPrice?: number;
  /** Exact values from the server's filter list. */
  size?: string;
  color?: string;
  minRating?: number;
  inStock: boolean;
  onSale: boolean;
  featured: boolean;
  sortIndex: number;
}

export const EMPTY_FILTERS: ProductFilters = { brandIds: [], inStock: false, onSale: false, featured: false, sortIndex: 0 };

export function toQuery(filters: ProductFilters, search?: string): ProductQuery {
  const sort = SORTS[filters.sortIndex] ?? SORTS[0];
  return {
    search: search || undefined,
    categorySlug: filters.categorySlug,
    brandIds: filters.brandIds.length ? filters.brandIds.join(",") : undefined,
    brandSlug: filters.brandSlug,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    size: filters.size,
    color: filters.color,
    minRating: filters.minRating,
    inStock: filters.inStock || undefined,
    onSale: filters.onSale || undefined,
    featured: filters.featured || undefined,
    sortField: sort.sortField,
    sortDirection: sort.sortDirection,
  };
}

/** Number of active filters (sort and search not included), for the Filters button badge. */
export function activeCount(filters: ProductFilters) {
  return (
    (filters.categorySlug ? 1 : 0) +
    (filters.brandIds.length || filters.brandSlug ? 1 : 0) +
    (filters.minPrice !== undefined || filters.maxPrice !== undefined ? 1 : 0) +
    (filters.size ? 1 : 0) +
    (filters.color ? 1 : 0) +
    (filters.minRating ? 1 : 0) +
    (filters.inStock ? 1 : 0) +
    (filters.onSale ? 1 : 0) +
    (filters.featured ? 1 : 0)
  );
}
