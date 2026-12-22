import { router } from "expo-router";
import { View } from "react-native";

import { LanguageBadge, OptionCard, SettingsSheet } from "@/components/settings/Sheet";
import { spacing } from "@/constants/theme";
import { LANGUAGES, useI18n, type Language } from "@/lib/i18n";

/** Bottom sheet for the app language. Picking one applies it and closes the sheet. */
export default function LanguageSheet() {
  const { t, language, setLanguage } = useI18n();

  const choose = (code: Language) => {
    if (code !== language) setLanguage(code);
    // A short pause so the check visibly moves before the sheet slides away.
    setTimeout(() => router.back(), 220);
  };

  return (
    <SettingsSheet title={t("nav.language")}>
      <View style={{ gap: spacing.sm }}>
        {LANGUAGES.map((item) => (
          <OptionCard
            key={item.code}
            leading={<LanguageBadge language={item.code} />}
            title={item.name}
            selected={item.code === language}
            onPress={() => choose(item.code)}
          />
        ))}
      </View>
    </SettingsSheet>
  );
}
