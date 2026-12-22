/** Swatch fills for the color names used in the catalog, plus common ones. Keys are lowercase. */
const COLOR_HEX: Record<string, string> = {
  black: "#111111",
  white: "#FFFFFF",
  "off white": "#F5F2E9",
  ivory: "#F6F1DF",
  cream: "#F3EAD3",
  oatmeal: "#DDD2BD",
  natural: "#E3D5B8",
  beige: "#DCC9A6",
  sand: "#D3BC93",
  stone: "#B5AD9F",
  khaki: "#A89B6C",
  tan: "#C69C6D",
  camel: "#B98550",
  brown: "#6F4528",
  grey: "#8B8D90",
  gray: "#8B8D90",
  "heather grey": "#B3B5B8",
  "heather gray": "#B3B5B8",
  silver: "#C3C6CA",
  titanium: "#878681",
  slate: "#5B6976",
  charcoal: "#3B3F44",
  navy: "#1D2B4F",
  blue: "#2460C8",
  sky: "#86C2EA",
  glacier: "#BFDDE8",
  turquoise: "#34BDB5",
  teal: "#10787B",
  mint: "#A5DDC1",
  sage: "#9CAB88",
  green: "#2C8A48",
  forest: "#22492F",
  olive: "#6A6B34",
  lime: "#A5CF38",
  yellow: "#F4CC26",
  mustard: "#CF9A26",
  gold: "#C9A13B",
  orange: "#EC7423",
  coral: "#F97C66",
  rust: "#A6451F",
  red: "#CC2527",
  burgundy: "#6B1B2D",
  pink: "#EF9DB9",
  purple: "#70409D",
  lavender: "#B9A8DC",
};

function hexOf(name: string): string | undefined {
  const value = name.trim().toLowerCase().replace(/[\s_-]+/g, " ");
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(value)) return value;
  // "Dark Olive" isn't listed, but its last word is close enough.
  return COLOR_HEX[value] ?? COLOR_HEX[value.split(" ").pop()!];
}

/**
 * Colors to draw for a color option: one for "Navy", two for "Black/Red".
 * Undefined when a name isn't known, so we show no swatch rather than a wrong one.
 */
export function swatchColors(value: string | undefined): string[] | undefined {
  if (!value) return undefined;
  const fills = value.split("/").map(hexOf);
  return fills.every((fill) => fill !== undefined) ? fills : undefined;
}

/** Option names come from the API as free text; size and color get their own translated wording. */
export function optionKind(key: string): "size" | "color" | "other" {
  const name = key.trim().toLowerCase();
  if (name === "size") return "size";
  return name === "color" || name === "colour" ? "color" : "other";
}
