import { router } from "expo-router";

import { LanguageBadge } from "@/components/settings/Sheet";
import { Row, Section } from "@/components/ui/Bits";
import { useAppearancePreference, type AppearancePreference } from "@/lib/appearance";
import { LANGUAGES, useI18n } from "@/lib/i18n";

/** Language and Light/Dark rows, shared by the shop account and the staff profile. */
export function PreferencesSection() {
  const { t, language } = useI18n();
  const appearancePreference = useAppearancePreference();
  const appearanceLabels: Record<AppearancePreference, string> = {
    system: t("nav.appearanceSystem"),
    light: t("nav.appearanceLight"),
    dark: t("nav.appearanceDark"),
  };

  return (
    <Section title={t("nav.sectionPreferences")}>
      <Row
        first
        icon="language-outline"
        title={t("nav.language")}
        subtitle={LANGUAGES.find((item) => item.code === language)?.name}
        trailing={<LanguageBadge language={language} size={26} />}
        onPress={() => router.push("/settings/language")}
      />
      <Row
        icon={appearancePreference === "dark" ? "moon-outline" : appearancePreference === "light" ? "sunny-outline" : "contrast-outline"}
        title={t("nav.appearance")}
        subtitle={appearanceLabels[appearancePreference]}
        onPress={() => router.push("/settings/appearance")}
      />
    </Section>
  );
}
