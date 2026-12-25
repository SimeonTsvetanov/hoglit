// The names of the rewards, one file per language, each under its permanent code: the names may change, the codes never. With
// them the sentences that say what a reward asks for. They are many, and nobody needs them before there is a reward.
import { defineWords } from "@app/core/contracts";
import type emblems from "./names/emblems-en.json";

/** The word files of `shell.emblems`. Load them with `useRewardNamesState` first. */
export const emblemsWords = defineWords({
  en: () => import("./names/emblems-en.json"),
  bg: () => import("./names/emblems-bg.json"),
});

/** The keys of these texts. */
export type EmblemsKey = keyof typeof emblems;
