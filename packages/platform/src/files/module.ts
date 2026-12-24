// The manifest of this module.
import { defineModule, defineWords } from "@app/core/contracts";

/** Describes `platform.files`. */
export const platformFiles = defineModule({
  id: "platform.files",
  wave: 1,
  what: "Pick, drop, share-in, open-with; save-out from wave 3",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
  words: defineWords({
    en: () => import("./words/en.json"),
    bg: () => import("./words/bg.json"),
  }),
});
