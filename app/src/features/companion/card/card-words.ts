// The texts of the sheet with the picture for sharing, and those on it. Apart from the others (../words.ts), which come with the first screen.
import { defineWords } from "@app/core/contracts";

/** Wait for them with `useLaterWords` first. */
export const cardWords = defineWords({
  en: () => import("./words/card-en.json"),
  bg: () => import("./words/card-bg.json"),
});
