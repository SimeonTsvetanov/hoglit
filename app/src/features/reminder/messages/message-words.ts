// What the reminders and their section in Settings say. Apart from the other text of this module (../words.ts): only a phone that can
// remind ever needs them.
import { defineWords } from "@app/core/contracts";

/** The words of the section, and of the notifications: each of those is a line of the hedgehog, and its name stands above it. */
export const messageWords = defineWords({
  en: () => import("./reminder-lines-en.json"),
  bg: () => import("./reminder-lines-bg.json"),
});
