// The texts of this module, one file per language: the few that the shelf and the menu show, and apart from them those of the
// cabinet. They are many, and nobody needs them before there is a reward.
import { defineWords } from "@app/core/contracts";
import type cabinet from "./cabinet-words/cabinet-en.json";

/** The word files of `feature.rewards`. */
export const rewardsWords = defineWords({
  en: () => import("./words/en.json"),
  bg: () => import("./words/bg.json"),
});

/** The names of the rewards, what each asks for, and the rest of the cabinet. Load them with `useLaterWords` first. */
export const cabinetWords = defineWords({
  en: () => import("./cabinet-words/cabinet-en.json"),
  bg: () => import("./cabinet-words/cabinet-bg.json"),
});

/** The keys of the texts of the cabinet. */
export type CabinetKey = keyof typeof cabinet;
