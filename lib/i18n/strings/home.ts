import { defineStrings } from "../core";

/** Home tab. */
export default defineStrings({
  en: {
    greeting: "Hi, {name}",
    searchHint: "Search products, brands…",
    refreshFailed: "Couldn't refresh. Showing saved results.",
    categories: "Categories",
    newArrivals: "New arrivals",
    noProducts: "No products yet",
    noProductsMessage: "New products will show up here as soon as they're added.",
    storeLogo: "Store logo",
    categoryLabel_one: "{name}, {count} product",
    categoryLabel_other: "{name}, {count} products",
  },
  sq: {
    greeting: "Përshëndetje, {name}",
    searchHint: "Kërko produkte, marka…",
    refreshFailed: "Rifreskimi dështoi. Po shfaqen rezultatet e ruajtura.",
    categories: "Kategoritë",
    newArrivals: "Të rejat",
    noProducts: "Ende pa produkte",
    noProductsMessage: "Produktet e reja do të shfaqen këtu sapo të shtohen.",
    storeLogo: "Logoja e dyqanit",
    categoryLabel_one: "{name}, {count} produkt",
    categoryLabel_other: "{name}, {count} produkte",
  },
  sr: {
    greeting: "Zdravo, {name}",
    searchHint: "Pretraži proizvode, brendove…",
    refreshFailed: "Osvežavanje nije uspelo. Prikazani su sačuvani rezultati.",
    categories: "Kategorije",
    newArrivals: "Novo u ponudi",
    noProducts: "Još nema proizvoda",
    noProductsMessage: "Novi proizvodi će se pojaviti ovde čim budu dodati.",
    storeLogo: "Logo prodavnice",
    categoryLabel_one: "{name}, {count} proizvod",
    categoryLabel_few: "{name}, {count} proizvoda",
    categoryLabel_other: "{name}, {count} proizvoda",
  },
});
