import { useQueryClient } from "@tanstack/react-query";
import { createContext, use, useEffect, useState, type ReactNode } from "react";

import { storage } from "@/lib/storage";
import { DEFAULT_LANGUAGE, interpolate, LANGUAGES, pluralForm, type Language, type Params } from "./core";
import { namespaces } from "./strings";

export { DEFAULT_LANGUAGE, LANGUAGES, type Language } from "./core";

type Namespaces = typeof namespaces;
/** Every translation key, e.g. "cart.empty" or "common.cancel". */
export type TranslationKey = { [N in keyof Namespaces]: `${N & string}.${keyof Namespaces[N]["en"] & string}` }[keyof Namespaces];
/** Base keys that have plural forms (`key_one` / `key_other`), e.g. "shop.productCount". */
export type PluralKey = TranslationKey extends infer K ? (K extends `${infer Base}_other` ? Base : never) : never;

const STORAGE_KEY = "language";

// The active language, readable outside React (API errors, formatters).
let current: Language = DEFAULT_LANGUAGE;

function lookup(language: Language, key: string): string | undefined {
  const dot = key.indexOf(".");
  const namespace = namespaces[key.slice(0, dot) as keyof Namespaces] as Record<Language, Record<string, string>> | undefined;
  const name = key.slice(dot + 1);
  return namespace?.[language][name] ?? namespace?.en[name];
}

function translateIn(language: Language, key: TranslationKey, params?: Params) {
  return interpolate(lookup(language, key) ?? key, params);
}

function pluralIn(language: Language, key: PluralKey, count: number, params?: Params) {
  const form = pluralForm(language, count);
  const template = lookup(language, `${key}_${form}`) ?? lookup(language, `${key}_other`) ?? key;
  return interpolate(template, { count, ...params });
}

/** Translate in the current language. For code outside components; components should use `useI18n`. */
export function translate(key: TranslationKey, params?: Params) {
  return translateIn(current, key, params);
}

export function currentLanguage() {
  return current;
}

/** BCP 47 locale for Intl formatting in the current language. */
export function currentLocale() {
  return LANGUAGES.find((item) => item.code === current)?.locale ?? "sq-AL";
}

type T = ((key: TranslationKey, params?: Params) => string) & {
  plural: (key: PluralKey, count: number, params?: Params) => string;
};

function makeT(language: Language): T {
  const t = ((key: TranslationKey, params?: Params) => translateIn(language, key, params)) as T;
  t.plural = (key, count, params) => pluralIn(language, key, count, params);
  return t;
}

interface I18nValue {
  language: Language;
  locale: string;
  setLanguage: (language: Language) => void;
  t: T;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    let cancelled = false;
    storage
      .get(STORAGE_KEY)
      .catch(() => null)
      .then((stored) => {
        if (cancelled) return;
        const next = LANGUAGES.some((item) => item.code === stored) ? (stored as Language) : DEFAULT_LANGUAGE;
        current = next;
        setLanguageState(next);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Hold rendering until the saved choice is known, so the UI never flashes in the wrong language.
  if (!language) return null;

  const setLanguage = (next: Language) => {
    current = next;
    setLanguageState(next);
    void storage.set(STORAGE_KEY, next);
    // The API writes notifications, cart messages and errors in the language we
    // send; refetch what is cached so it follows the switch.
    void queryClient.invalidateQueries();
  };

  const value: I18nValue = {
    language,
    locale: LANGUAGES.find((item) => item.code === language)?.locale ?? "sq-AL",
    setLanguage,
    t: makeT(language),
  };
  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n() {
  const value = use(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}

/** Shorthand for components that only need `t`. */
export function useT() {
  return useI18n().t;
}
