// The names of the rewards, one file per language, each under its permanent code: the names may change, the codes never. They
// are many, and nobody needs them before there is a reward.
import { defineWords } from "@app/core/contracts";

/** The word files of `shell.emblems`. Load them with `useRewardNamesState` first. */
export const emblemsWords = defineWords({
  en: () => import("./names/emblems-en.json"),
  bg: () => import("./names/emblems-bg.json"),
});
