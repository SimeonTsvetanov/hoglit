// What the app can count itself: levels, cabins, rewards, free books. The texts of the website have these numbers by name, so
// that none of them is typed twice and none can fall behind the app (fill.ts).
import {
  AGES,
  CABINS,
  CLOTHES,
  FINDS,
  FURNITURE,
  LAST_LEVEL,
  STEP_MINUTES,
  VISITORS,
} from "@app/core/companion";
import type { AppLanguage } from "@app/core/contracts";
import { REWARDS } from "@app/core/rewards";
import { NARRATOR_VOICES } from "@app/engines/narrator";
import listeningBg from "../../app/src/features/catalogues/lists/listening-bg.json" with { type: "json" };
import listeningEn from "../../app/src/features/catalogues/lists/listening-en.json" with { type: "json" };
import readingBg from "../../app/src/features/catalogues/lists/reading-bg.json" with { type: "json" };
import readingEn from "../../app/src/features/catalogues/lists/reading-en.json" with { type: "json" };
import type { AppFacts } from "../../app.config.ts";
import { LANGUAGES } from "./languages.ts";

/** Returns each number by its name in the texts, written as the readers of the language write it. */
export function countAll(
  { formats }: Pick<AppFacts, "formats">,
  language: AppLanguage,
): ReadonlyMap<string, string> {
  const { books, comics, audio } = formats;
  const freeReading = readingBg.length + readingEn.length;
  const freeListening = listeningBg.length + listeningEn.length;
  const numbers = {
    stepMinutes: STEP_MINUTES,
    levels: LAST_LEVEL,
    ages: AGES.length,
    cabins: CABINS.length,
    furniture: FURNITURE.length,
    finds: Object.values(FINDS).flat().length,
    clothes: CLOTHES.length,
    visitors: VISITORS.length,
    rewards: REWARDS.length,
    voices: NARRATOR_VOICES.length,
    freeReading,
    freeListening,
    freeBooks: freeReading + freeListening,
    bookFormats: books.length,
    comicFormats: comics.length,
    audioFormats: audio.length,
    formatCount: books.length + comics.length + audio.length,
  };
  const write = new Intl.NumberFormat(LANGUAGES[language].locale);
  return new Map(Object.entries(numbers).map(([name, count]) => [name, write.format(count)]));
}
