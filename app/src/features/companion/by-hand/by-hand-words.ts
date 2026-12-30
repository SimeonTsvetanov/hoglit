// The texts of the sheet for time that is written down by hand. Apart from the others (../words.ts), which come with the first screen.
import { defineWords } from "@app/core/contracts";

/** Wait for them with `useLaterWords` first. */
export const byHandWords = defineWords({
  en: () => import("./words/by-hand-en.json"),
  bg: () => import("./words/by-hand-bg.json"),
});
