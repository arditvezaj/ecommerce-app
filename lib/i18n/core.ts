/**
 * Tiny dependency-free i18n core.
 *
 * Strings live in `lib/i18n/strings/<namespace>.ts`, one file per area of the app,
 * each holding all languages side by side. English is the source of truth for keys;
 * Albanian, German and Serbian must define every English key (TypeScript enforces it).
 *
 * - Interpolation: "Hello {name}" + { name: "Ana" }.
 * - Plurals: define `key_one` / `key_other` (and `key_few` for Serbian) and call
 *   `t.plural("ns.key", count, params?)`; `{count}` is filled in automatically.
 */

export type Language = "sq" | "en" | "de" | "sr";

export const DEFAULT_LANGUAGE: Language = "sq";

/** `flag` is an emoji flag; languages without one (Serbian) show their short code instead. */
export const LANGUAGES: { code: Language; name: string; locale: string; flag?: string; short: string }[] = [
  { code: "sq", name: "Shqip", locale: "sq-AL", flag: "🇦🇱", short: "Sq" },
  { code: "en", name: "English", locale: "en-US", flag: "🇬🇧", short: "En" },
  { code: "de", name: "Deutsch", locale: "de-DE", flag: "🇩🇪", short: "De" },
  { code: "sr", name: "Srpski", locale: "sr-Latn-RS", short: "Sr" },
];

export type Params = Record<string, string | number>;

type Dict = Record<string, string>;

/**
 * Declares one namespace. `sq`, `de` and `sr` must cover every English key; Serbian may add
 * `_few` plural forms the other languages don't need.
 */
export function defineStrings<const T extends Dict>(strings: {
  en: T;
  sq: Record<keyof T, string>;
  de: Record<keyof T, string>;
  sr: Record<keyof T, string> & Dict;
}) {
  return strings as { en: T; sq: Dict; de: Dict; sr: Dict };
}

/** CLDR plural category for the languages we ship. */
export function pluralForm(language: Language, count: number): "one" | "few" | "other" {
  const n = Math.abs(count);
  if (language === "sr") {
    if (!Number.isInteger(n)) return "other";
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return "one";
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "few";
    return "other";
  }
  return n === 1 ? "one" : "other";
}

export function interpolate(template: string, params?: Params) {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}
