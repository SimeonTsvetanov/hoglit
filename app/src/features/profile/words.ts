// The texts of this module, one file per language: the few that the menu and Settings show, and apart from them those of the
// profile itself. They are many, and only who opens the profile needs them.
import { defineWords } from "@app/core/contracts";

/** The word files of `feature.profile`. */
export const profileWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});

/** What the screen of the profile says, its alert and its note. Load them with `useOpenedWords` first. */
export const openedWords = defineWords({
  en: () => import("./profile-words/profile-en.json"),
  bg: () => import("./profile-words/profile-bg.json"),
});
