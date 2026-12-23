// The manifest of this module.
import { defineModule, defineWords } from "@app/core/contracts";

/** Describes `platform.storage`. */
export const platformStorage = defineModule({
  id: "platform.storage",
  wave: 1,
  what: "Records in IndexedDB, book files in OPFS, settings in localStorage",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
  words: defineWords({
    en: () => import("./words/en.json"),
    bg: () => import("./words/bg.json"),
  }),
});
