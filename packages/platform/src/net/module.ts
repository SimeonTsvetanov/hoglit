// The manifest of this module.
import { defineModule, defineWords } from "@app/core/contracts";

/** Describes `platform.net`. */
export const platformNet = defineModule({
  id: "platform.net",
  wave: 3,
  what: "Requests with limits, retries and offline state",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
  words: defineWords({
    en: () => import("./words/en.json"),
    bg: () => import("./words/bg.json"),
  }),
});
