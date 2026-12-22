import { defineStrings } from "../core";

/** Home promotion banners (PromoCarousel). Titles, badges and CTA labels come from the server. */
export default defineStrings({
  en: {
    endsToday: "Ends today",
    endsIn_one: "Ends in {count} day",
    endsIn_other: "Ends in {count} days",
    savedForCheckout: "Saved for checkout",
    useCodeLabel: "Use code {code} at checkout",
    codeSavedLabel: "Code {code} saved for checkout",
    minimumOrder: "Minimum order {amount}",
  },
  sq: {
    endsToday: "Përfundon sot",
    endsIn_one: "Përfundon për {count} ditë",
    endsIn_other: "Përfundon për {count} ditë",
    savedForCheckout: "U ruajt për pagesën",
    useCodeLabel: "Përdor kodin {code} te pagesa",
    codeSavedLabel: "Kodi {code} u ruajt për pagesën",
    minimumOrder: "Porosia minimale {amount}",
  },
  sr: {
    endsToday: "Ističe danas",
    endsIn_one: "Ističe za {count} dan",
    endsIn_few: "Ističe za {count} dana",
    endsIn_other: "Ističe za {count} dana",
    savedForCheckout: "Sačuvano za plaćanje",
    useCodeLabel: "Iskoristi kod {code} pri plaćanju",
    codeSavedLabel: "Kod {code} je sačuvan za plaćanje",
    minimumOrder: "Minimalna porudžbina {amount}",
  },
  de: {
    endsToday: "Endet heute",
    endsIn_one: "Endet in {count} Tag",
    endsIn_other: "Endet in {count} Tagen",
    savedForCheckout: "Für die Kasse gespeichert",
    useCodeLabel: "Code {code} an der Kasse verwenden",
    codeSavedLabel: "Code {code} für die Kasse gespeichert",
    minimumOrder: "Mindestbestellwert {amount}",
  },
});
