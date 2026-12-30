// The texts that only a car shows. Apart from the others (../words.ts), which come with the first screen.
import { defineWords } from "@app/core/contracts";

/** The headings, and what is said when something does not play. */
export const carWords = defineWords({
  en: () => import("../words/car-en.json"),
  bg: () => import("../words/car-bg.json"),
});
