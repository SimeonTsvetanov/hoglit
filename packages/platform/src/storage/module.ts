// The manifest of this module.
import { defineModule, defineWords } from "@app/core/contracts";

/** Describes `platform.storage`. */
export const platformStorage = defineModule({
  id: "platform.storage",
  wave: 1,
  // docs/DECISIONS.md, 2026-12-23, wave 1, answer 1.
  what: "Records and settings in IndexedDB, book files in OPFS",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
  words: defineWords({
    en: () => import("./words/en.json"),
    bg: () => import("./words/bg.json"),
  }),
});
