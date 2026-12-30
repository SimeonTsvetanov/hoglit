// The texts of the sheets around the shelves. Apart from the others (words.ts), which come with the first screen.
import { defineWords } from "@app/core/contracts";

/** Wait for them with `useLaterWords` first. */
export const planksWords = defineWords({
  en: () => import("./words/planks-en.json"),
  bg: () => import("./words/planks-bg.json"),
});
