import { defineStrings } from "../core";

/** My product alerts (back in stock, price drop). */
export default defineStrings({
  en: {
    title: "My alerts",
    backInStock: "When it's back in stock",
    priceDrop: "When the price drops",
    gone: "Product no longer sold",
    removeLabel: "Remove alert for {name}",
    emptyTitle: "No alerts yet",
    emptyMessage: "Open a product and choose \"Tell me when cheaper\", or \"Tell me when back\" if it's sold out.",
    signInMessage: "Sign in to be told when a product is back or cheaper.",
  },
  sq: {
    title: "Njoftimet e mia",
    backInStock: "Kur të vijë në stok",
    priceDrop: "Kur të ulet çmimi",
    gone: "Produkti nuk shitet më",
    removeLabel: "Hiq njoftimin për {name}",
    emptyTitle: "Ende s'ka njoftime",
    emptyMessage: "Hap një produkt dhe zgjidh \"Më lajmëro kur të ulet çmimi\", ose \"Më lajmëro kur të vijë\" nëse është shitur.",
    signInMessage: "Hyr për të marrë njoftim kur një produkt vjen ose bëhet më i lirë.",
  },
  sr: {
    title: "Moja obaveštenja",
    backInStock: "Kad ponovo bude na stanju",
    priceDrop: "Kad cena padne",
    gone: "Proizvod se više ne prodaje",
    removeLabel: "Ukloni obaveštenje za {name}",
    emptyTitle: "Još nema obaveštenja",
    emptyMessage: "Otvori proizvod i izaberi \"Javi mi kad pojeftini\" ili \"Javi mi kad stigne\" ako je rasprodat.",
    signInMessage: "Prijavi se da ti javimo kad proizvod stigne ili pojeftini.",
  },
  de: {
    title: "Meine Benachrichtigungen",
    backInStock: "Wenn wieder auf Lager",
    priceDrop: "Wenn der Preis sinkt",
    gone: "Produkt nicht mehr im Sortiment",
    removeLabel: "Benachrichtigung für {name} entfernen",
    emptyTitle: "Noch keine Benachrichtigungen",
    emptyMessage: "Öffne ein Produkt und wähle „Sag mir, wenn günstiger“ oder, wenn es ausverkauft ist, „Sag mir, wenn verfügbar“.",
    signInMessage: "Melde dich an, damit wir dir Bescheid geben, wenn ein Produkt wieder da oder günstiger ist.",
  },
});
