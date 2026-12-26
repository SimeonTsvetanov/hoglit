// The manifest of this module.
import { defineModule, defineWords } from "@app/core/contracts";

/** Describes `platform.profile`. */
export const platformProfile = defineModule({
  id: "platform.profile",
  wave: 6,
  what: "The app's side of the profile on our server: sends what is new here, brings in what is new there",
  needs: [
    "core.companion",
    "core.contracts",
    "core.sessions",
    "core.sync",
    "platform.identity",
    "platform.net",
    "platform.storage",
  ],
  switchedOff: "never",
  emits: [],
  hears: {},
  words: defineWords({
    en: () => import("./words/en.json"),
    bg: () => import("./words/bg.json"),
  }),
});
