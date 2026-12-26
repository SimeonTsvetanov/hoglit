// The manifest of this module.
import { defineModule, defineWords } from "@app/core/contracts";

/** Describes `platform.identity`. */
export const platformIdentity = defineModule({
  id: "platform.identity",
  wave: 6,
  what: "Optional Google sign-in; a second login on iPhone",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
  words: defineWords({
    en: () => import("./words/en.json"),
    bg: () => import("./words/bg.json"),
  }),
});
