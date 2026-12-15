import { defineStrings } from "../core";

/** Notifications inbox. Titles and bodies come from the server and are not translated here. */
export default defineStrings({
  en: {
    markAllRead: "Mark all read",
    unread: "Unread",
    deleteTitle: "Delete notification?",
    emptyTitle: "You're all caught up",
    emptyMessage: "Order updates and news will show up here.",
    refresh: "Refresh",
  },
  sq: {
    markAllRead: "Lexoji të gjitha",
    unread: "E palexuar",
    deleteTitle: "Ta fshish njoftimin?",
    emptyTitle: "S'ke njoftime të reja",
    emptyMessage: "Përditësimet e porosive dhe të rejat do të shfaqen këtu.",
    refresh: "Rifresko",
  },
  sr: {
    markAllRead: "Sve pročitano",
    unread: "Nepročitano",
    deleteTitle: "Obrisati obaveštenje?",
    emptyTitle: "Nema novih obaveštenja",
    emptyMessage: "Ovde će se pojaviti ažuriranja porudžbina i novosti.",
    refresh: "Osveži",
  },
});
